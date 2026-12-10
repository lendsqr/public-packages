from __future__ import annotations

from typing import Any

from ._types import RateLimitInfo, TransportFailureReason


class LendsqrError(Exception):
    """The base class of every error that the SDK raises."""


class LendsqrConfigError(LendsqrError):
    """A client option or a per-call option is not valid. Raised before any request is sent."""


class LendsqrApiError(LendsqrError):
    """The API returned a status outside 2xx.

    ``str(error)`` is the ``message`` from the response body when it has one. The SDK does not interpret status
    codes, so check ``status`` and ``body`` yourself.
    """

    method: str
    """The HTTP method of the request."""
    route: str
    """The route template, for example ``/verification/bvn/:bvn``. It never holds the IDs of the request."""
    status: int
    """The HTTP status code."""
    body: Any
    """The parsed response body, unchanged."""
    headers: dict[str, str]
    """The response headers, with lower-case names."""
    request_id: str
    """The ``X-Request-ID`` that the API used."""
    trace_id: str | None
    """The ``X-Trace-ID`` of the response, when the API sends one."""
    rate_limit: RateLimitInfo
    """The rate-limit headers of the response."""

    def __init__(
        self,
        *,
        method: str,
        route: str,
        status: int,
        body: Any,
        headers: dict[str, str],
        request_id: str,
        trace_id: str | None,
        rate_limit: RateLimitInfo,
    ) -> None:
        api_message = body.get("message") if isinstance(body, dict) else None
        super().__init__(api_message if isinstance(api_message, str) else f"Lendsqr API responded with HTTP {status}")
        self.method = method
        self.route = route
        self.status = status
        self.body = body
        self.headers = headers
        self.request_id = request_id
        self.trace_id = trace_id
        self.rate_limit = rate_limit


class LendsqrRateLimitError(LendsqrApiError):
    """The API returned HTTP 429. Wait ``rate_limit.retry_after`` seconds before you call again."""


class LendsqrTransportError(LendsqrError):
    """No response arrived, because of a network error or the timeout.

    After a timeout on a write, the API can still complete the write. Look up its state before you call again.
    The original exception is ``__cause__``.
    """

    reason: TransportFailureReason
    """``"network"`` or ``"timeout"``."""
    method: str
    """The HTTP method of the request."""
    route: str
    """The route template. It never holds the IDs of the request."""
    request_id: str
    """The ``X-Request-ID`` that the SDK sent."""

    def __init__(self, *, reason: TransportFailureReason, method: str, route: str, request_id: str) -> None:
        if reason == "timeout":
            message = f"Lendsqr API request timed out: {method} {route}"
        elif reason == "aborted":
            message = f"Lendsqr API request was aborted: {method} {route}"
        else:
            message = f"Lendsqr API request failed before a response was received: {method} {route}"
        super().__init__(message)
        self.reason = reason
        self.method = method
        self.route = route
        self.request_id = request_id
