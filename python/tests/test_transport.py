from __future__ import annotations

import asyncio
import json
import pickle
import time
from collections.abc import Iterator
from typing import Any

import httpx
import pytest

from lendsqr import (
    DEFAULT_BASE_URL,
    AsyncLendsqr,
    Lendsqr,
    LendsqrApiError,
    LendsqrConfigError,
    LendsqrRateLimitError,
    LendsqrTransportError,
    RateLimitInfo,
    __version__,
)
from lendsqr.types import DiagnosticEvent

from .conftest import Recorder, async_client, json_response, sync_client


class TestConfiguration:
    def test_requires_a_secret_key(self) -> None:
        for api_key in (None, "", "   "):
            with pytest.raises(LendsqrConfigError):
                Lendsqr(api_key=api_key)
            with pytest.raises(LendsqrConfigError):
                AsyncLendsqr(api_key=api_key)

    def test_reads_key_and_base_url_from_the_environment(self, monkeypatch: pytest.MonkeyPatch) -> None:
        monkeypatch.setenv("LENDSQR_SECRET_KEY", "sk_test_from_env")
        monkeypatch.setenv("LENDSQR_BASE_URL", "https://env.test/v2")
        recorder = Recorder()
        Lendsqr(http_client=httpx.Client(transport=httpx.MockTransport(recorder.handle))).reference.list_banks()
        assert str(recorder.requests[0].url) == "https://env.test/v2/banks"
        assert recorder.requests[0].headers["authorization"] == "Bearer sk_test_from_env"

    def test_prefers_explicit_options_over_the_environment(self, monkeypatch: pytest.MonkeyPatch) -> None:
        monkeypatch.setenv("LENDSQR_SECRET_KEY", "sk_test_from_env")
        recorder = Recorder()
        sync_client(recorder).reference.list_banks()
        assert recorder.requests[0].headers["authorization"] == "Bearer sk_test_secret"

    @pytest.mark.parametrize(
        "base_url",
        ["not a url", "ftp://h.test/v2", "https://h.test/v2?x=1", "https://h.test/v2#f", "https://u:p@h.test/v2"],
    )
    def test_rejects_an_invalid_base_url(self, base_url: str) -> None:
        with pytest.raises(LendsqrConfigError):
            Lendsqr(api_key="k", base_url=base_url)

    @pytest.mark.parametrize("timeout", [0, -5, float("inf"), float("nan")])
    def test_rejects_an_invalid_timeout(self, timeout: float) -> None:
        with pytest.raises(LendsqrConfigError):
            Lendsqr(api_key="k", timeout=timeout)

    def test_rejects_a_key_that_is_not_a_header_value_without_echoing_it(self) -> None:
        with pytest.raises(LendsqrConfigError) as info:
            Lendsqr(api_key="sk_live_SECRET\nX")
        assert "SECRET" not in str(info.value)

    def test_keeps_the_key_out_of_repr_vars_and_pickle(self) -> None:
        client = Lendsqr(api_key="sk_live_SECRET")
        assert "SECRET" not in repr(client)
        assert "SECRET" not in repr(vars(client))
        assert "SECRET" not in repr(vars(client._transport))
        with pytest.raises((TypeError, pickle.PicklingError)):
            pickle.dumps(client)

    def test_uses_the_production_base_url_by_default(self) -> None:
        recorder = Recorder()
        Lendsqr(
            api_key="k", http_client=httpx.Client(transport=httpx.MockTransport(recorder.handle))
        ).reference.list_banks()
        assert str(recorder.requests[0].url) == f"{DEFAULT_BASE_URL}/banks"

    def test_joins_base_urls_with_a_trailing_slash(self) -> None:
        recorder = Recorder()
        sync_client(recorder, base_url="https://host.test/pecunia/adjutor/v2/").reference.list_banks()
        assert str(recorder.requests[0].url) == "https://host.test/pecunia/adjutor/v2/banks"

    def test_does_not_close_a_caller_http_client(self) -> None:
        http_client = httpx.Client(transport=httpx.MockTransport(Recorder().handle))
        with Lendsqr(api_key="k", http_client=http_client):
            pass
        assert not http_client.is_closed


class TestHeaders:
    def test_sends_bearer_auth_json_and_a_request_id(self) -> None:
        recorder = Recorder()
        sync_client(recorder).verification.resolve_bank_account({"account_number": "0123456789", "bank_code": "058"})
        headers = recorder.requests[0].headers
        assert headers["authorization"] == "Bearer sk_test_secret"
        assert headers["content-type"] == "application/json"
        assert headers["accept"] == "application/json"
        assert headers["x-request-id"] == "req-generated"
        assert headers["user-agent"] == f"lendsqr-python/{__version__}"

    def test_forwards_a_caller_request_id_and_per_call_headers(self) -> None:
        recorder = Recorder()
        sync_client(recorder).reference.list_banks(request_id="my-trace-1", headers={"X-Custom": "yes"})
        assert recorder.requests[0].headers["x-request-id"] == "my-trace-1"
        assert recorder.requests[0].headers["x-custom"] == "yes"

    def test_headers_cannot_override_authorization_or_request_id(self) -> None:
        recorder = Recorder()
        client = sync_client(recorder, headers={"Authorization": "Bearer other"})
        client.reference.list_banks(headers={"AUTHORIZATION": "x", "x-REQUEST-id": "dup"})
        assert recorder.requests[0].headers.get_list("authorization") == ["Bearer sk_test_secret"]
        assert recorder.requests[0].headers.get_list("x-request-id") == ["req-generated"]

    def test_per_call_content_type_replaces_the_default(self) -> None:
        recorder = Recorder()
        sync_client(recorder).customers.update(
            1, {"city": "Lekki"}, headers={"content-type": "application/json; charset=utf-8"}
        )
        assert recorder.requests[0].headers.get_list("content-type") == ["application/json; charset=utf-8"]

    def test_generates_a_uuid_request_id_by_default(self) -> None:
        recorder = Recorder()
        client = Lendsqr(api_key="k", http_client=httpx.Client(transport=httpx.MockTransport(recorder.handle)))
        assert len(client.reference.list_banks().request_id) == 36

    def test_omits_content_type_on_get(self) -> None:
        recorder = Recorder()
        sync_client(recorder).customers.list()
        assert "content-type" not in recorder.requests[0].headers


class TestResponses:
    def test_returns_the_unchanged_body_with_metadata(self) -> None:
        body = {
            "status": "success",
            "message": "Successful",
            "data": {"name": "ADO"},
            "meta": {"cost": 10, "currency": "NGN"},
        }
        recorder = Recorder(
            respond=lambda _r: json_response(
                200, body, {"x-request-id": "ADJ-server", "x-trace-id": "ADJ-trace", "x-ratelimit-remaining": "59"}
            )
        )
        response = sync_client(recorder).verification.get_bvn("22212345678")
        assert response.body == body
        assert response.status == 200
        assert response.request_id == "ADJ-server"
        assert response.trace_id == "ADJ-trace"
        assert response.headers["x-ratelimit-remaining"] == "59"
        assert response.rate_limit == RateLimitInfo(remaining=59)

    def test_detects_json_content_types_case_insensitively(self) -> None:
        body = json.dumps({"status": "error", "message": "Invalid"})
        responses: Iterator[httpx.Response] = iter(
            [
                httpx.Response(200, content=body, headers={"content-type": "APPLICATION/JSON; charset=UTF-8"}),
                httpx.Response(200, content=body, headers={"content-type": "application/problem+json"}),
                httpx.Response(200, content='{"a":1}\n{"a":2}', headers={"content-type": "application/jsonl"}),
            ]
        )
        client = sync_client(Recorder(respond=lambda _r: next(responses)))
        assert client.reference.list_banks().body == {"status": "error", "message": "Invalid"}
        assert client.reference.list_banks().body == {"status": "error", "message": "Invalid"}
        assert isinstance(client.reference.list_banks().body, str)

    def test_keeps_non_json_and_malformed_json_as_text_and_empty_as_none(self) -> None:
        responses: Iterator[httpx.Response] = iter(
            [
                httpx.Response(200, content="plain", headers={"content-type": "text/plain"}),
                httpx.Response(200, content="{oops", headers={"content-type": "application/json"}),
                httpx.Response(204),
            ]
        )
        client = sync_client(Recorder(respond=lambda _r: next(responses)))
        assert client.reference.list_banks().body == "plain"
        assert client.reference.list_banks().body == "{oops"
        assert client.reference.list_banks().body is None


class TestErrors:
    def test_raises_an_api_error_with_the_raw_body(self) -> None:
        body = {"status": "error", "message": "Invalid BVN"}
        recorder = Recorder(
            respond=lambda _r: json_response(400, body, {"x-request-id": "ADJ-1", "x-trace-id": "ADJ-1"})
        )
        with pytest.raises(LendsqrApiError) as info:
            sync_client(recorder).verification.get_bvn("22212345678")
        error = info.value
        assert (error.status, error.body, str(error), error.request_id, error.trace_id) == (
            400,
            body,
            "Invalid BVN",
            "ADJ-1",
            "ADJ-1",
        )
        assert (error.method, error.route) == ("GET", "/verification/bvn/:bvn")

    @pytest.mark.parametrize("status", [401, 402, 403])
    def test_keeps_401_402_and_403_as_api_errors(self, status: int) -> None:
        recorder = Recorder(respond=lambda _r: json_response(status, {"status": "error", "message": f"HTTP {status}"}))
        with pytest.raises(LendsqrApiError) as info:
            sync_client(recorder).profile.get_wallet()
        assert not isinstance(info.value, LendsqrRateLimitError)
        assert info.value.status == status

    def test_uses_a_generic_message_when_the_body_has_none(self) -> None:
        recorder = Recorder(respond=lambda _r: httpx.Response(502, content="Bad gateway"))
        with pytest.raises(LendsqrApiError) as info:
            sync_client(recorder).reference.list_banks()
        assert str(info.value) == "Lendsqr API responded with HTTP 502"
        assert info.value.body == "Bad gateway"

    def test_raises_a_rate_limit_error_on_429(self) -> None:
        recorder = Recorder(
            respond=lambda _r: json_response(
                429,
                {"status": "error", "message": "Too many requests"},
                {
                    "retry-after": "42",
                    "x-ratelimit-limit": "60",
                    "x-ratelimit-remaining": "0",
                    "x-ratelimit-reset": "1700000000",
                },
            )
        )
        with pytest.raises(LendsqrRateLimitError) as info:
            sync_client(recorder).reference.list_banks()
        assert isinstance(info.value, LendsqrApiError)
        assert info.value.rate_limit == RateLimitInfo(limit=60, remaining=0, reset=1700000000, retry_after=42)

    def test_raises_a_network_transport_error_with_the_cause(self) -> None:
        def fail(request: httpx.Request) -> httpx.Response:
            raise httpx.ConnectError("connection refused", request=request)

        with pytest.raises(LendsqrTransportError) as info:
            sync_client(Recorder(respond=fail)).reference.list_banks(request_id="r1")
        error = info.value
        assert (error.reason, error.request_id, error.method, error.route) == ("network", "r1", "GET", "/banks")
        assert isinstance(error.__cause__, httpx.ConnectError)

    def test_keeps_ids_out_of_transport_error_messages(self) -> None:
        def fail(request: httpx.Request) -> httpx.Response:
            raise httpx.ConnectError("down", request=request)

        with pytest.raises(LendsqrTransportError) as info:
            sync_client(Recorder(respond=fail)).verification.get_nin("12345678901")
        assert str(info.value) == (
            "Lendsqr API request failed before a response was received: GET /verification/nin/:nin"
        )
        assert "12345678901" not in repr(vars(info.value))


class _SlowStream(httpx.SyncByteStream):
    def __iter__(self) -> Iterator[bytes]:
        while True:
            time.sleep(0.01)
            yield b" "


class TestTimeouts:
    def test_times_out_with_the_client_timeout(self) -> None:
        def slow(request: httpx.Request) -> httpx.Response:
            raise httpx.ReadTimeout("timed out", request=request)

        with pytest.raises(LendsqrTransportError) as info:
            sync_client(Recorder(respond=slow), timeout=0.02).loans.book(
                {"bvn": "22212345678", "requested_amount": 1000, "proposed_tenor": 1}
            )
        assert info.value.reason == "timeout"

    @pytest.mark.parametrize("timeout", [0, float("inf"), -1])
    def test_rejects_an_invalid_per_call_timeout_before_sending(self, timeout: float) -> None:
        recorder = Recorder()
        with pytest.raises(LendsqrConfigError):
            sync_client(recorder).reference.list_banks(timeout=timeout)
        assert recorder.requests == []

    def test_times_out_while_reading_a_body_that_never_ends(self) -> None:
        recorder = Recorder(
            respond=lambda _r: httpx.Response(200, stream=_SlowStream(), headers={"content-type": "application/json"})
        )
        started = time.monotonic()
        with pytest.raises(LendsqrTransportError) as info:
            sync_client(recorder, timeout=0.05).reference.list_banks()
        assert info.value.reason == "timeout"
        assert time.monotonic() - started < 1

    def test_uses_a_per_call_timeout(self) -> None:
        seen: list[Any] = []

        def capture(request: httpx.Request) -> httpx.Response:
            seen.append(request.extensions["timeout"])
            return json_response(200, {"status": "success", "message": "ok"})

        sync_client(Recorder(respond=capture), timeout=60).reference.list_banks(timeout=5)
        assert seen[0]["read"] == 5

    @pytest.mark.anyio
    async def test_reports_task_cancellation_as_aborted_and_re_raises(self) -> None:
        events: list[DiagnosticEvent] = []

        async def hang(_request: httpx.Request) -> httpx.Response:
            await asyncio.sleep(10)
            raise AssertionError("not reached")

        client = AsyncLendsqr(
            api_key="k",
            http_client=httpx.AsyncClient(transport=httpx.MockTransport(hang)),
            on_diagnostic=events.append,
        )
        task = asyncio.create_task(client.reference.list_banks())
        await asyncio.sleep(0.01)
        task.cancel()
        with pytest.raises(asyncio.CancelledError):
            await task
        assert events[-1]["type"] == "error"
        assert events[-1]["reason"] == "aborted"


class TestRetries:
    @pytest.mark.parametrize("status", [500, 503, 429])
    def test_never_retries_an_error_status(self, status: int) -> None:
        recorder = Recorder(
            respond=lambda _r: json_response(status, {"status": "error", "message": "x"}, {"retry-after": "1"})
        )
        client = sync_client(recorder)
        with pytest.raises(LendsqrApiError):
            client.reference.list_banks()
        with pytest.raises(LendsqrApiError):
            client.direct_debit.debit_mandate(1, {"amount": 100, "comments": "x"})
        assert len(recorder.requests) == 2

    def test_never_retries_a_network_error(self) -> None:
        calls: list[httpx.Request] = []

        def fail(request: httpx.Request) -> httpx.Response:
            calls.append(request)
            raise httpx.ConnectError("down", request=request)

        with pytest.raises(LendsqrTransportError):
            sync_client(Recorder(respond=fail)).loans.repay(1, {"amount": 100})
        assert len(calls) == 1


class TestDiagnostics:
    def test_redacts_credentials_and_never_includes_bodies(self) -> None:
        events: list[DiagnosticEvent] = []
        recorder = Recorder(
            respond=lambda _r: json_response(200, {"status": "success", "message": "ok", "data": {"bvn": "222"}})
        )
        sync_client(recorder, on_diagnostic=events.append).verification.resolve_bank_account(
            {"account_number": "0123456789", "bank_code": "058"},
            headers={"Cookie": "session=1", "Proxy-Authorization": "Basic p", "X-Auth-Token": "t"},
        )
        serialized = json.dumps(events)
        assert [event["type"] for event in events] == ["request", "response"]
        for secret in ("sk_test_secret", "session=1", "Basic p", '"t"', "0123456789", '"bvn"'):
            assert secret not in serialized
        request_event = events[0]
        assert request_event["type"] == "request"
        assert request_event["headers"]["authorization"] == "[REDACTED]"
        assert request_event["headers"]["cookie"] == "[REDACTED]"

    def test_reports_the_route_template_never_the_ids(self) -> None:
        events: list[DiagnosticEvent] = []
        client = sync_client(Recorder(), on_diagnostic=events.append)
        client.verification.get_bvn("22212345678")
        client.data.fetch("/users", {"phone_number": "+2348012345678"})
        assert [event["route"] for event in events] == [
            "/verification/bvn/:bvn",
            "/verification/bvn/:bvn",
            "/data/users",
            "/data/users",
        ]
        assert "22212345678" not in json.dumps(events)
        assert "2348012345678" not in json.dumps(events)

    def test_ignores_a_failing_hook(self) -> None:
        def broken(_event: DiagnosticEvent) -> None:
            raise RuntimeError("logger down")

        response = sync_client(Recorder(), on_diagnostic=broken).loans.repay(1, {"amount": 100})
        assert response.status == 200

    def test_emits_an_error_event_on_transport_failure(self) -> None:
        events: list[DiagnosticEvent] = []

        def fail(request: httpx.Request) -> httpx.Response:
            raise httpx.ConnectError("down", request=request)

        with pytest.raises(LendsqrTransportError):
            sync_client(Recorder(respond=fail), on_diagnostic=events.append).reference.list_banks()
        assert events[1]["type"] == "error"
        assert events[1]["reason"] == "network"


@pytest.mark.anyio
async def test_async_client_returns_the_same_response() -> None:
    recorder = Recorder(
        respond=lambda _r: json_response(200, {"status": "success", "message": "ok"}, {"x-request-id": "ADJ-9"})
    )
    async with async_client(recorder) as client:
        response = await client.loans.list_for_customer(1024)
    assert response.request_id == "ADJ-9"
    assert recorder.requests[0].url.path == "/v2/customers/1024/loans"


def test_version_matches_pyproject() -> None:
    import tomllib
    from pathlib import Path

    pyproject = tomllib.loads((Path(__file__).resolve().parent.parent / "pyproject.toml").read_text())
    assert pyproject["project"]["version"] == __version__
