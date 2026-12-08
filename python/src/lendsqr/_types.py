from __future__ import annotations

from collections.abc import Mapping
from dataclasses import dataclass
from typing import Any, Generic, Literal, TypedDict, TypeVar

BodyT = TypeVar("BodyT")

Id = str | int
"""A record ID. The API accepts numeric IDs as numbers or strings."""

QueryValue = str | int | float | bool | None
Query = Mapping[str, QueryValue]

TransportFailureReason = Literal["network", "timeout", "aborted"]
"""Why no response arrived: a network error, the timeout, or a cancelled task."""


@dataclass(frozen=True)
class RateLimitInfo:
    """The rate-limit headers of a response. Each field is ``None`` when the API did not send the header."""

    limit: int | float | None = None
    """Requests allowed in the current window (``X-RateLimit-Limit``)."""
    remaining: int | float | None = None
    """Requests left in the current window (``X-RateLimit-Remaining``)."""
    reset: int | float | None = None
    """When the window resets, as the API sends it (``X-RateLimit-Reset``)."""
    retry_after: int | float | None = None
    """Seconds to wait before the next request, sent with HTTP 429 (``Retry-After``)."""


@dataclass(frozen=True)
class LendsqrResponse(Generic[BodyT]):
    """A successful (2xx) response. The body is the JSON that the API returned, unchanged."""

    body: BodyT
    """The parsed JSON body. A body that is not JSON is a ``str``, and an empty body is ``None``."""
    status: int
    """The HTTP status code."""
    headers: dict[str, str]
    """The response headers, with lower-case names."""
    request_id: str
    """The ``X-Request-ID`` that the API used. Include it when you report a problem to Lendsqr support."""
    trace_id: str | None
    """The ``X-Trace-ID`` of the response, when the API sends one."""
    rate_limit: RateLimitInfo
    """The rate-limit headers of the response."""


Envelope = dict[str, Any]
"""The standard Lendsqr API body: ``{"status", "message", "data", "meta"?}``. Billed calls add ``meta.cost`` and
``meta.currency``."""

LendsqrResult = LendsqrResponse[Any]
"""The return type of SDK methods. ``body`` is usually an :data:`Envelope`."""


class RequestEvent(TypedDict):
    """Sent before each request."""

    type: Literal["request"]
    method: str
    route: str
    request_id: str
    headers: dict[str, str]


class ResponseEvent(TypedDict):
    """Sent when a response arrives, whatever its status."""

    type: Literal["response"]
    method: str
    route: str
    request_id: str
    status: int
    duration_ms: int


class ErrorEvent(TypedDict):
    """Sent when no response arrives."""

    type: Literal["error"]
    method: str
    route: str
    request_id: str
    reason: TransportFailureReason
    duration_ms: int


DiagnosticEvent = RequestEvent | ResponseEvent | ErrorEvent
"""An event for the ``on_diagnostic`` hook. ``route`` is the route template, for example
``/verification/bvn/:bvn``, so IDs in the path never reach the hook. Credential headers are redacted, and events
never include bodies or query values."""


class RequestOptions(TypedDict, total=False):
    """Options for one call. Pass them as keyword arguments to any SDK method."""

    request_id: str
    """The ``X-Request-ID`` to send. The API keeps IDs that match ``^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$`` and
    replaces other IDs. A request ID is not an idempotency key."""
    timeout: float
    """The timeout for this call in seconds, for the whole request. It replaces the client timeout."""
    headers: Mapping[str, str]
    """Extra headers for this call. They cannot replace ``Authorization`` or ``X-Request-ID``."""
