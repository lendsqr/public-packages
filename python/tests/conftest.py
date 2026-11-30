from __future__ import annotations

import json
from collections.abc import Callable
from dataclasses import dataclass, field
from typing import Any

import httpx
import pytest

from lendsqr import AsyncLendsqr, Lendsqr


@dataclass
class Recorder:
    requests: list[httpx.Request] = field(default_factory=list)
    respond: Callable[[httpx.Request], httpx.Response] = lambda _request: json_response(
        200, {"status": "success", "message": "Successful", "data": {}}
    )

    def handle(self, request: httpx.Request) -> httpx.Response:
        request.read()
        self.requests.append(request)
        return self.respond(request)


def json_response(status: int, body: Any, headers: dict[str, str] | None = None) -> httpx.Response:
    return httpx.Response(
        status, content=json.dumps(body), headers={"content-type": "application/json", **(headers or {})}
    )


def sync_client(recorder: Recorder, **options: Any) -> Lendsqr:
    return Lendsqr(
        **{
            "api_key": "sk_test_secret",
            "base_url": "https://adjutor.test/v2",
            "request_id_provider": lambda: "req-generated",
            "http_client": httpx.Client(transport=httpx.MockTransport(recorder.handle)),
            **options,
        }
    )


def async_client(recorder: Recorder, **options: Any) -> AsyncLendsqr:
    async def handle(request: httpx.Request) -> httpx.Response:
        return recorder.handle(request)

    return AsyncLendsqr(
        **{
            "api_key": "sk_test_secret",
            "base_url": "https://adjutor.test/v2",
            "request_id_provider": lambda: "req-generated",
            "http_client": httpx.AsyncClient(transport=httpx.MockTransport(handle)),
            **options,
        }
    )


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


@pytest.fixture(autouse=True)
def _clear_env(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("LENDSQR_SECRET_KEY", raising=False)
    monkeypatch.delenv("LENDSQR_BASE_URL", raising=False)
