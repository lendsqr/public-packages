from __future__ import annotations

import asyncio
import contextlib
import json
import math
import os
import re
import time
import uuid
from collections.abc import Callable, Mapping
from dataclasses import dataclass
from typing import Any, TypedDict
from urllib.parse import quote

import httpx

from ._errors import LendsqrApiError, LendsqrConfigError, LendsqrError, LendsqrRateLimitError, LendsqrTransportError
from ._types import DiagnosticEvent, LendsqrResponse, RateLimitInfo, TransportFailureReason
from ._version import __version__

DEFAULT_BASE_URL = "https://adjutor.lendsqr.com/v2"
"""The production Lendsqr API v2 base URL."""
DEFAULT_TIMEOUT = 30.0
"""The default timeout in seconds, for the whole request."""


class RequestOptions(TypedDict, total=False):
    """Options for one call. Pass them as keyword arguments to any SDK method."""

    request_id: str
    """The ``X-Request-ID`` to send. The API keeps IDs that match ``^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$`` and
    replaces other IDs. A request ID is not an idempotency key."""
    timeout: float
    """The timeout for this call in seconds, for the whole request. It replaces the client timeout."""
    headers: Mapping[str, str]
    """Extra headers for this call. They cannot replace ``Authorization`` or ``X-Request-ID``."""


@dataclass(frozen=True)
class RoutePath:
    route: str
    path: str


def route(template: str, **params: str | int) -> RoutePath:
    """Fills each ``:name`` in the template with the URL-encoded parameter.

    The template, not the path, goes into diagnostics events and error messages, so IDs such as BVNs never reach
    logs.
    """
    path = re.sub(r":(\w+)", lambda match: quote(str(params[match.group(1)]), safe=""), template)
    return RoutePath(route=template, path=path)


def join_path(slash_path: str) -> str:
    return "/".join(quote(segment, safe="") for segment in slash_path.split("/") if segment)


@dataclass(frozen=True)
class Request:
    method: str
    target: RoutePath
    query: Mapping[str, object] | None = None
    json: Any = None
    files: list[tuple[str, tuple[str, Any]]] | None = None
    data: dict[str, str] | None = None


class _Secret:
    """Holds the API key so that ``repr()`` and ``vars()`` of the client never show it."""

    __slots__ = ("_value",)

    def __init__(self, value: str) -> None:
        self._value = value

    def __repr__(self) -> str:
        return "<redacted>"

    def __reduce__(self) -> str:
        raise TypeError("The Lendsqr API key cannot be pickled.")

    def reveal(self) -> str:
        return self._value


_JSON_CONTENT_TYPE = re.compile(r"^(application/([\w.-]+\+)?json|text/json)\s*(;|$)")
_SENSITIVE_HEADER = re.compile(r"authorization|cookie|token|secret|api-key|apikey|password", re.IGNORECASE)
_HEADER_VALUE = re.compile(r"^[\x21-\x7e]+$")


def _assert_timeout(timeout: float, name: str) -> None:
    if not isinstance(timeout, int | float) or not math.isfinite(timeout) or timeout <= 0:
        raise LendsqrConfigError(f"{name} must be a positive number of seconds.")


def _assert_safe_path(path: str) -> None:
    """``quote`` leaves dots alone, so a ``.`` or ``..`` segment would reach a different endpoint."""
    if any(segment in ("", ".", "..") for segment in path.split("/")[1:]):
        raise LendsqrError('Path parameters and data paths must not be empty, "." or "..".')


def _parse_base_url(base_url: str) -> str:
    url = httpx.URL(base_url) if isinstance(base_url, str) else None
    if url is None or url.scheme not in ("http", "https") or not url.host or url.query or url.fragment or url.userinfo:
        raise LendsqrConfigError("base_url must be an http(s) URL without query, fragment or credentials.")
    return str(url).rstrip("/")


def _query_params(query: Mapping[str, object] | None) -> dict[str, str]:
    params: dict[str, str] = {}
    for key, value in (query or {}).items():
        if value is None:
            continue
        params[key] = ("true" if value else "false") if isinstance(value, bool) else str(value)
    return params


def _parse_body(content: bytes, content_type: str) -> Any:
    if not content:
        return None
    text = content.decode("utf-8", errors="replace")
    if not _JSON_CONTENT_TYPE.match(content_type.lower()):
        return text
    try:
        return json.loads(text)
    except ValueError:
        return text


def _number_header(headers: httpx.Headers, name: str) -> int | float | None:
    raw = headers.get(name, "").strip()
    try:
        value = float(raw)
    except ValueError:
        return None
    if not math.isfinite(value):
        return None
    return int(value) if value.is_integer() else value


def _rate_limit(headers: httpx.Headers) -> RateLimitInfo:
    return RateLimitInfo(
        limit=_number_header(headers, "x-ratelimit-limit"),
        remaining=_number_header(headers, "x-ratelimit-remaining"),
        reset=_number_header(headers, "x-ratelimit-reset"),
        retry_after=_number_header(headers, "retry-after"),
    )


def _env(name: str) -> str | None:
    return os.environ.get(name) or None


class BaseTransport:
    def __init__(
        self,
        *,
        api_key: str | None,
        base_url: str | None,
        timeout: float,
        headers: Mapping[str, str] | None,
        request_id_provider: Callable[[], str] | None,
        on_diagnostic: Callable[[DiagnosticEvent], None] | None,
    ) -> None:
        key = (api_key if api_key is not None else _env("LENDSQR_SECRET_KEY") or "").strip()
        if not key:
            raise LendsqrConfigError("A Lendsqr secret key is required. Pass api_key or set LENDSQR_SECRET_KEY.")
        if not _HEADER_VALUE.match(key):
            raise LendsqrConfigError("api_key contains characters that are not allowed in an HTTP header.")
        _assert_timeout(timeout, "timeout")

        self._api_key = _Secret(key)
        self.base_url = _parse_base_url(base_url or _env("LENDSQR_BASE_URL") or DEFAULT_BASE_URL)
        self.timeout = timeout
        self._headers = dict(headers or {})
        self._request_id_provider = request_id_provider or (lambda: str(uuid.uuid4()))
        self._on_diagnostic = on_diagnostic

    def _build(
        self,
        client: httpx.Client | httpx.AsyncClient,
        request: Request,
        request_id: str | None,
        timeout: float | None,
        headers: Mapping[str, str] | None,
    ) -> tuple[httpx.Request, str, float]:
        _assert_safe_path(request.target.path)
        call_timeout = self.timeout if timeout is None else timeout
        _assert_timeout(call_timeout, "timeout")
        rid = request_id if request_id is not None else self._request_id_provider()

        merged = httpx.Headers({"Accept": "application/json", "User-Agent": f"lendsqr-python/{__version__}"})
        merged.update(self._headers)
        merged.update(headers or {})
        merged["X-Request-ID"] = rid
        merged["Authorization"] = f"Bearer {self._api_key.reveal()}"

        built = client.build_request(
            request.method,
            self.base_url + request.target.path,
            params=_query_params(request.query),
            json=request.json,
            files=request.files,
            data=request.data,
            headers=merged,
            timeout=httpx.Timeout(call_timeout),
        )
        redacted = {
            name.lower(): "[REDACTED]" if _SENSITIVE_HEADER.search(name) else value
            for name, value in built.headers.items()
        }
        self._emit(
            {
                "type": "request",
                "method": request.method,
                "route": request.target.route,
                "request_id": rid,
                "headers": redacted,
            }
        )
        return built, rid, call_timeout

    def _emit(self, event: DiagnosticEvent) -> None:
        if self._on_diagnostic is None:
            return
        with contextlib.suppress(Exception):  # A failing hook must not change the result of the request.
            self._on_diagnostic(event)

    def _failure(
        self, request: Request, request_id: str, reason: TransportFailureReason, started: float
    ) -> LendsqrTransportError:
        self._emit(
            {
                "type": "error",
                "method": request.method,
                "route": request.target.route,
                "request_id": request_id,
                "reason": reason,
                "duration_ms": round((time.monotonic() - started) * 1000),
            }
        )
        return LendsqrTransportError(
            reason=reason, method=request.method, route=request.target.route, request_id=request_id
        )

    def _result(
        self, request: Request, request_id: str, response: httpx.Response, content: bytes, started: float
    ) -> LendsqrResponse[Any]:
        self._emit(
            {
                "type": "response",
                "method": request.method,
                "route": request.target.route,
                "request_id": request_id,
                "status": response.status_code,
                "duration_ms": round((time.monotonic() - started) * 1000),
            }
        )
        headers = {name.lower(): value for name, value in response.headers.items()}
        body = _parse_body(content, response.headers.get("content-type", ""))
        result_request_id = response.headers.get("x-request-id") or request_id
        trace_id = response.headers.get("x-trace-id")
        rate_limit = _rate_limit(response.headers)
        if response.is_success:
            return LendsqrResponse(
                body=body,
                status=response.status_code,
                headers=headers,
                request_id=result_request_id,
                trace_id=trace_id,
                rate_limit=rate_limit,
            )
        error_class = LendsqrRateLimitError if response.status_code == 429 else LendsqrApiError
        raise error_class(
            method=request.method,
            route=request.target.route,
            status=response.status_code,
            body=body,
            headers=headers,
            request_id=result_request_id,
            trace_id=trace_id,
            rate_limit=rate_limit,
        )


class _DeadlineExceeded(Exception):
    pass


def _check_deadline(deadline: float) -> None:
    if time.monotonic() > deadline:
        raise _DeadlineExceeded


class SyncTransport(BaseTransport):
    def __init__(self, *, http_client: httpx.Client | None, **kwargs: Any) -> None:
        super().__init__(**kwargs)
        self._owns_client = http_client is None
        self._client = http_client or httpx.Client(follow_redirects=False)

    def request(
        self,
        request: Request,
        *,
        request_id: str | None = None,
        timeout: float | None = None,
        headers: Mapping[str, str] | None = None,
    ) -> LendsqrResponse[Any]:
        built, rid, call_timeout = self._build(self._client, request, request_id, timeout, headers)
        started = time.monotonic()
        deadline = started + call_timeout
        try:
            response = self._client.send(built, stream=True)
            try:
                chunks = []
                for chunk in response.iter_bytes():
                    _check_deadline(deadline)
                    chunks.append(chunk)
                _check_deadline(deadline)
            finally:
                response.close()
        except (httpx.TimeoutException, _DeadlineExceeded) as cause:
            raise self._failure(request, rid, "timeout", started) from cause
        except httpx.HTTPError as cause:
            raise self._failure(request, rid, "network", started) from cause
        return self._result(request, rid, response, b"".join(chunks), started)

    def close(self) -> None:
        if self._owns_client:
            self._client.close()


class AsyncTransport(BaseTransport):
    def __init__(self, *, http_client: httpx.AsyncClient | None, **kwargs: Any) -> None:
        super().__init__(**kwargs)
        self._owns_client = http_client is None
        self._client = http_client or httpx.AsyncClient(follow_redirects=False)

    async def request(
        self,
        request: Request,
        *,
        request_id: str | None = None,
        timeout: float | None = None,
        headers: Mapping[str, str] | None = None,
    ) -> LendsqrResponse[Any]:
        built, rid, call_timeout = self._build(self._client, request, request_id, timeout, headers)
        started = time.monotonic()
        deadline = started + call_timeout
        try:
            response = await self._client.send(built, stream=True)
            try:
                chunks = []
                async for chunk in response.aiter_bytes():
                    _check_deadline(deadline)
                    chunks.append(chunk)
                _check_deadline(deadline)
            finally:
                await response.aclose()
        except asyncio.CancelledError:
            self._failure(request, rid, "aborted", started)
            raise
        except (httpx.TimeoutException, _DeadlineExceeded) as cause:
            raise self._failure(request, rid, "timeout", started) from cause
        except httpx.HTTPError as cause:
            raise self._failure(request, rid, "network", started) from cause
        return self._result(request, rid, response, b"".join(chunks), started)

    async def close(self) -> None:
        if self._owns_client:
            await self._client.aclose()
