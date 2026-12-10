from __future__ import annotations

import inspect
import json
import warnings
from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

import pytest

from lendsqr import AsyncLendsqr, Lendsqr, LendsqrError

from .conftest import Recorder, async_client, sync_client

BVN = "22212345678"
BANK_ACCOUNT = {"account_number": "0123456789", "bank_code": "058"}
CUSTOMER = {
    "phone_number": "+2348012345678",
    "bvn_phone_number": "+2348012345678",
    "bvn": BVN,
    "dob": "1990-01-31",
    "email": "ado.sule@example.com",
    "account_number": "0123456789",
    "bank_code": "058",
    "city": "Lekki",
    "address": "12 Admiralty Way, Lekki, Lagos",
}
ONBOARD = {
    "phone_number": "+2348012345678",
    "email": "ado.sule@example.com",
    "first_name": "Ado",
    "last_name": "Sule",
    "dob": "1990-01-31",
    "address": "12 Admiralty Way, Lekki, Lagos",
    "referral": "x",
}


@dataclass(frozen=True)
class Op:
    name: str
    call: Callable[[Any], Any]
    method: str
    path: str
    query: dict[str, str] | None = None
    body: Any = None


OPERATIONS = [
    Op("system.get_status", lambda c: c.system.get_status(), "GET", "/status"),
    Op("reference.list_banks", lambda c: c.reference.list_banks(), "GET", "/banks"),
    Op("reference.list_banks_legacy", lambda c: c.reference.list_banks_legacy(), "GET", "/misc/banks"),
    Op(
        "reference.list_states",
        lambda c: c.reference.list_states(country="NGA"),
        "GET",
        "/states",
        {"country": "NGA"},
    ),
    Op("reference.list_lgas", lambda c: c.reference.list_lgas(25), "GET", "/states/25/lgas"),
    Op(
        "verification.resolve_bank_account",
        lambda c: c.verification.resolve_bank_account(**BANK_ACCOUNT),
        "POST",
        "/verification/bankaccount",
        body=BANK_ACCOUNT,
    ),
    Op(
        "verification.resolve_bank_account_with_bvn",
        lambda c: c.verification.resolve_bank_account_with_bvn(**BANK_ACCOUNT),
        "POST",
        "/verification/bankaccount/bvn",
        body=BANK_ACCOUNT,
    ),
    Op("verification.get_bvn", lambda c: c.verification.get_bvn(BVN), "GET", f"/verification/bvn/{BVN}"),
    Op(
        "verification.start_bvn_consent",
        lambda c: c.verification.start_bvn_consent(BVN, contact="+2348012345678"),
        "POST",
        f"/verification/bvn/{BVN}",
        body={"contact": "+2348012345678"},
    ),
    Op(
        "verification.complete_bvn_consent",
        lambda c: c.verification.complete_bvn_consent(BVN, otp="123456"),
        "PUT",
        f"/verification/bvn/{BVN}",
        body={"otp": "123456"},
    ),
    Op(
        "verification.start_bvn_accounts_consent",
        lambda c: c.verification.start_bvn_accounts_consent(BVN, contact="a@example.com"),
        "POST",
        f"/verification/bvn/{BVN}/accounts",
        body={"contact": "a@example.com"},
    ),
    Op(
        "verification.complete_bvn_accounts_consent",
        lambda c: c.verification.complete_bvn_accounts_consent(BVN, otp="1"),
        "PUT",
        f"/verification/bvn/{BVN}/accounts",
        body={"otp": "1"},
    ),
    Op(
        "verification.compare_bvn_selfie",
        lambda c: c.verification.compare_bvn_selfie(BVN, image="https://img.test/a.jpg"),
        "POST",
        f"/verification/bvn/{BVN}/selfies",
        body={"image": "https://img.test/a.jpg"},
    ),
    Op("verification.get_nin", lambda c: c.verification.get_nin("12345678901"), "GET", "/verification/nin/12345678901"),
    Op(
        "verification.get_ecosystem",
        lambda c: c.verification.get_ecosystem(BVN),
        "GET",
        f"/verification/ecosystem/{BVN}",
    ),
    Op(
        "verification.get_karma",
        lambda c: c.verification.get_karma("ado.sule@example.com"),
        "GET",
        "/verification/karma/ado.sule%40example.com",
    ),
    Op(
        "credit_bureaus.get_credit_registry",
        lambda c: c.credit_bureaus.get_credit_registry(BVN),
        "GET",
        f"/credit-check/cr/{BVN}",
    ),
    Op(
        "credit_bureaus.get_credit_registry_legacy",
        lambda c: c.credit_bureaus.get_credit_registry_legacy(BVN),
        "GET",
        f"/creditbureaus/cr/{BVN}",
    ),
    Op("credit_bureaus.get_crc", lambda c: c.credit_bureaus.get_crc(BVN), "GET", f"/credit-check/crc/{BVN}"),
    Op(
        "credit_bureaus.get_crc_legacy",
        lambda c: c.credit_bureaus.get_crc_legacy(BVN),
        "GET",
        f"/creditbureaus/crc/{BVN}",
    ),
    Op(
        "credit_bureaus.get_first_central",
        lambda c: c.credit_bureaus.get_first_central(BVN),
        "GET",
        f"/creditbureaus/firstcentral/{BVN}",
    ),
    Op("decisioning.list_models", lambda c: c.decisioning.list_models(), "GET", "/decisioning/models"),
    Op(
        "decisioning.get_model_settings",
        lambda c: c.decisioning.get_model_settings(7),
        "GET",
        "/decisioning/models/7/settings",
    ),
    Op(
        "decisioning.score_with_model",
        lambda c: c.decisioning.score_with_model(7, bvn=BVN, amount=5000),
        "POST",
        "/decisioning/models/7",
        body={"bvn": BVN, "amount": 5000},
    ),
    Op(
        "decisioning.score",
        lambda c: c.decisioning.score(bvn=BVN),
        "POST",
        "/decisioning/scoring",
        body={"bvn": BVN},
    ),
    Op("profile.get_wallet", lambda c: c.profile.get_wallet(), "GET", "/profile/wallet"),
    Op("profile.list_pricing", lambda c: c.profile.list_pricing(), "GET", "/profile/pricing"),
    Op(
        "profile.list_audit",
        lambda c: c.profile.list_audit(page=2, limit=50),
        "GET",
        "/profile/audit",
        {"page": "2", "limit": "50"},
    ),
    Op("bank_statements.list_banks", lambda c: c.bank_statements.list_banks(), "GET", "/bank-statements/mbs/banks"),
    Op(
        "bank_statements.request_statement",
        lambda c: c.bank_statements.request_statement(
            account_number="0123456789", bank_id=3, phone="+2348012345678", applicant_name="Ado John Sule", days=90
        ),
        "POST",
        "/bank-statements/mbs/request",
        body={
            "account_number": "0123456789",
            "bank_id": 3,
            "phone": "+2348012345678",
            "applicant_name": "Ado John Sule",
            "days": 90,
        },
    ),
    Op(
        "bank_statements.get_statement",
        lambda c: c.bank_statements.get_statement(account_number="0123456789", ticket_no="T-1", password="1234"),
        "POST",
        "/bank-statements/mbs/statement",
        body={"account_number": "0123456789", "ticket_no": "T-1", "password": "1234"},
    ),
    Op(
        "statement_analysis.submit",
        lambda c: c.statement_analysis.submit(transactions=[{"amount": 1}], source_trust="caller_system"),
        "POST",
        "/statement-analysis",
        body={"transactions": [{"amount": 1}], "source_trust": "caller_system"},
    ),
    Op("statement_analysis.get", lambda c: c.statement_analysis.get("an_123"), "GET", "/statement-analysis/an_123"),
    Op(
        "sms.list_entity_accounts",
        lambda c: c.sms.list_entity_accounts("ent-1"),
        "GET",
        "/oraculi/sms/entities/ent-1/accounts",
    ),
    Op(
        "sms.list_account_transactions",
        lambda c: c.sms.list_account_transactions("acc-uuid"),
        "GET",
        "/oraculi/sms/accounts/acc-uuid/transactions",
    ),
    Op("sms.list_session_accounts", lambda c: c.sms.list_session_accounts("s1"), "GET", "/oraculi/sms/s1/accounts"),
    Op(
        "sms.list_session_transactions",
        lambda c: c.sms.list_session_transactions("s1"),
        "GET",
        "/oraculi/sms/s1/transactions",
    ),
    Op(
        "sms.list_session_account_transactions",
        lambda c: c.sms.list_session_account_transactions("s1", "GTBank", "0123456789"),
        "GET",
        "/oraculi/sms/s1/accounts/GTBank/0123456789/transactions",
    ),
    Op(
        "data.fetch",
        lambda c: c.data.fetch("/loans", page=2, limit=10, status="active", orderby="created_on"),
        "GET",
        "/data/loans",
        {"page": "2", "limit": "10", "status": "active", "orderby": "created_on"},
    ),
    Op("data.list_options", lambda c: c.data.list_options(), "GET", "/data/options"),
    Op(
        "data.fetch_custom",
        lambda c: c.data.fetch_custom("/remita/loan-products", page=1),
        "GET",
        "/data/remita/loan-products",
        {"page": "1"},
    ),
    Op("customers.list", lambda c: c.customers.list(), "GET", "/customers"),
    Op("customers.get", lambda c: c.customers.get(10), "GET", "/customers/10"),
    Op("customers.create", lambda c: c.customers.create(**CUSTOMER), "POST", "/customers", body=CUSTOMER),
    Op(
        "customers.get_or_create",
        lambda c: c.customers.get_or_create(**CUSTOMER),
        "POST",
        "/customers/get-or-create",
        body=CUSTOMER,
    ),
    Op("customers.onboard", lambda c: c.customers.onboard(**ONBOARD), "POST", "/onboard/customer", body=ONBOARD),
    Op(
        "customers.update",
        lambda c: c.customers.update(10, city="Ikeja"),
        "PATCH",
        "/customers/10",
        body={"city": "Ikeja"},
    ),
    Op("customers.activate", lambda c: c.customers.activate(10), "PUT", "/customers/10/activate"),
    Op(
        "customers.list_bank_accounts",
        lambda c: c.customers.list_bank_accounts(10),
        "GET",
        "/customers/10/bank-accounts",
    ),
    Op(
        "customers.add_bank_account",
        lambda c: c.customers.add_bank_account(10, **BANK_ACCOUNT),
        "POST",
        "/customers/10/bank-accounts",
        body=BANK_ACCOUNT,
    ),
    Op(
        "customers.delete_bank_account",
        lambda c: c.customers.delete_bank_account(10, 4),
        "DELETE",
        "/customers/10/bank-accounts/4",
    ),
    Op("customers.list_cards", lambda c: c.customers.list_cards(10), "GET", "/customers/10/cards"),
    Op(
        "customers.deactivate_card",
        lambda c: c.customers.deactivate_card(10, 3),
        "PATCH",
        "/customers/10/cards/3",
        body={},
    ),
    Op("customers.delete_card", lambda c: c.customers.delete_card(10, 3), "DELETE", "/customers/10/cards/3"),
    Op("customers.list_logs", lambda c: c.customers.list_logs(10), "GET", "/customers/10/logs"),
    Op("wallets.list_for_customer", lambda c: c.wallets.list_for_customer(10), "GET", "/customers/10/wallets"),
    Op(
        "wallets.list_transactions",
        lambda c: c.wallets.list_transactions(10, "w-1", page=2, limit=20, since="2026-11-01"),
        "GET",
        "/customers/10/wallets/w-1/transactions",
        {"page": "2", "limit": "20", "since": "2026-11-01"},
    ),
    Op("loans.list_products", lambda c: c.loans.list_products(), "GET", "/loan-products"),
    Op("loans.list_products_legacy", lambda c: c.loans.list_products_legacy(), "GET", "/loans/products"),
    Op(
        "loans.score_customer",
        lambda c: c.loans.score_customer(product_id=1, bvn=BVN, requested_amount=50000),
        "POST",
        "/customers/loans/score",
        body={"product_id": 1, "bvn": BVN, "requested_amount": 50000},
    ),
    Op(
        "loans.get_offers",
        lambda c: c.loans.get_offers(user_id=10),
        "POST",
        "/customers/loan-offers",
        body={"user_id": 10},
    ),
    Op(
        "loans.request",
        lambda c: c.loans.request(user_id=10, token="a.b.c"),
        "POST",
        "/customers/loans-request",
        body={"user_id": 10, "token": "a.b.c"},
    ),
    Op(
        "loans.book",
        lambda c: c.loans.book(user_id=10, requested_amount=50000, proposed_tenor=30, proposed_tenor_period="days"),
        "POST",
        "/customers/loans",
        body={"user_id": 10, "requested_amount": 50000, "proposed_tenor": 30, "proposed_tenor_period": "days"},
    ),
    Op("loans.get_customer_loan", lambda c: c.loans.get_customer_loan(77), "GET", "/customers/loans/77"),
    Op("loans.list_for_customer", lambda c: c.loans.list_for_customer(10), "GET", "/customers/10/loans"),
    Op(
        "loans.approve",
        lambda c: c.loans.approve(77, bank_account_id=4),
        "PUT",
        "/customers/loans/77",
        body={"bank_account_id": 4},
    ),
    Op(
        "loans.repay",
        lambda c: c.loans.repay(77, amount=1000),
        "POST",
        "/customers/loans/77/repay",
        body={"amount": 1000},
    ),
    Op(
        "loans.reverse_repayment",
        lambda c: c.loans.reverse_repayment(
            77,
            901,
            reversal_reference="REV-1",
            reason="Duplicate",
            provider="paystack",
            provider_reference="PSK-9",
        ),
        "POST",
        "/loans/77/repayments/901/reverse",
        body={
            "reversal_reference": "REV-1",
            "reason": "Duplicate",
            "provider": "paystack",
            "provider_reference": "PSK-9",
        },
    ),
    Op(
        "loans.terminate",
        lambda c: c.loans.terminate(77, reason="Duplicate booking"),
        "POST",
        "/loans/77/terminate",
        body={"reason": "Duplicate booking"},
    ),
    Op(
        "direct_debit.lookup_balance",
        lambda c: c.direct_debit.lookup_balance(mandate_id=5),
        "POST",
        "/direct-debit/banks/balance-lookup",
        body={"mandate_id": 5},
    ),
    Op(
        "direct_debit.list_mandate_banks",
        lambda c: c.direct_debit.list_mandate_banks(),
        "GET",
        "/direct-debit-mandates/banks",
    ),
    Op(
        "direct_debit.create_mandate",
        lambda c: c.direct_debit.create_mandate(
            user_id=10,
            account_number="0123456789",
            bank_code="058",
            amount=5000,
            start_date="2026-12-01",
            provider="lendsqr",
        ),
        "POST",
        "/direct-debit-mandates",
        body={
            "user_id": 10,
            "account_number": "0123456789",
            "bank_code": "058",
            "amount": 5000,
            "start_date": "2026-12-01",
            "provider": "lendsqr",
        },
    ),
    Op("direct_debit.get_mandate", lambda c: c.direct_debit.get_mandate(5), "GET", "/direct-debit-mandates/5"),
    Op(
        "direct_debit.debit_mandate",
        lambda c: c.direct_debit.debit_mandate(5, amount=500, comments="Nov"),
        "POST",
        "/direct-debit-mandates/5/debit",
        body={"amount": 500, "comments": "Nov"},
    ),
    Op(
        "direct_debit.activate_mandate",
        lambda c: c.direct_debit.activate_mandate(5),
        "PATCH",
        "/direct-debit-mandates/5/activate",
        body={},
    ),
    Op(
        "direct_debit.deactivate_mandate",
        lambda c: c.direct_debit.deactivate_mandate(5),
        "PATCH",
        "/direct-debit-mandates/5/deactivate",
        body={},
    ),
    Op(
        "direct_debit.cancel_mandate",
        lambda c: c.direct_debit.cancel_mandate(5, mandate_id=5),
        "PATCH",
        "/direct-debit-mandates/5/cancel",
        body={"mandate_id": 5},
    ),
]


def assert_request(recorder: Recorder, op: Op) -> None:
    assert len(recorder.requests) == 1
    request = recorder.requests[0]
    assert request.method == op.method
    assert request.url.raw_path.decode().split("?")[0] == f"/v2{op.path}"
    assert dict(request.url.params) == (op.query or {})
    if op.body is None:
        assert request.content == b""
    else:
        assert json.loads(request.content) == op.body


@pytest.mark.parametrize("op", OPERATIONS, ids=lambda op: op.name)
def test_sync_operation(op: Op) -> None:
    recorder = Recorder()
    with warnings.catch_warnings():
        warnings.simplefilter("ignore", DeprecationWarning)
        op.call(sync_client(recorder))
    assert_request(recorder, op)


@pytest.mark.anyio
@pytest.mark.parametrize("op", OPERATIONS, ids=lambda op: op.name)
async def test_async_operation(op: Op) -> None:
    recorder = Recorder()
    with warnings.catch_warnings():
        warnings.simplefilter("ignore", DeprecationWarning)
        await op.call(async_client(recorder))
    assert_request(recorder, op)


def public_methods(client: Lendsqr | AsyncLendsqr) -> list[str]:
    names = []
    for module_name, module in vars(client).items():
        if module_name.startswith("_"):
            continue
        for name, _member in inspect.getmembers(type(module), inspect.isfunction):
            if not name.startswith("_"):
                names.append(f"{module_name}.{name}")
    return sorted(names)


def test_every_public_method_is_covered() -> None:
    covered = sorted(op.name for op in OPERATIONS)
    assert public_methods(sync_client(Recorder())) == covered
    assert public_methods(async_client(Recorder())) == covered


def test_async_methods_are_coroutines() -> None:
    client = async_client(Recorder())
    for name in public_methods(client):
        module_name, method_name = name.split(".")
        assert inspect.iscoroutinefunction(getattr(getattr(client, module_name), method_name)), name


def test_legacy_methods_warn() -> None:
    client = sync_client(Recorder())
    with pytest.warns(DeprecationWarning, match="list_banks"):
        client.reference.list_banks_legacy()


@pytest.mark.parametrize("segment", ["..", ".", ""])
def test_rejects_unsafe_path_segments(segment: str) -> None:
    recorder = Recorder()
    client = sync_client(recorder)
    with pytest.raises(LendsqrError):
        client.customers.update(
            segment,
        )
    with pytest.raises(LendsqrError):
        client.data.fetch_custom(f"../../credit-check/cr/{segment or 'x'}")
    assert recorder.requests == []


def test_encodes_caller_supplied_path_segments() -> None:
    recorder = Recorder()
    sync_client(recorder).verification.get_karma("../profile/wallet")
    assert recorder.requests[0].url.raw_path.decode() == "/v2/verification/karma/..%2Fprofile%2Fwallet"


def test_encodes_each_data_path_segment() -> None:
    recorder = Recorder()
    sync_client(recorder).data.fetch_custom("//loans/a b/")
    assert recorder.requests[0].url.raw_path.decode() == "/v2/data/loans/a%20b"


def test_drops_none_query_values_and_formats_booleans() -> None:
    recorder = Recorder()
    client = sync_client(recorder)
    client.data.fetch_custom("/loans", page=1, status=None, active=True)
    client.wallets.list_transactions(1, 2)
    assert dict(recorder.requests[0].url.params) == {"page": "1", "active": "true"}
    assert recorder.requests[1].url.query == b""


def test_statement_files_are_sent_as_multipart() -> None:
    recorder = Recorder()
    sync_client(recorder).statement_analysis.submit(
        files=[{"data": b"%PDF-1.4", "filename": "statement.pdf"}], password="secret", metadata={"channel": "web"}
    )
    request = recorder.requests[0]
    assert request.headers["content-type"].startswith("multipart/form-data; boundary=")
    body = request.content.decode()
    assert 'filename="statement.pdf"' in body
    assert 'name="password"\r\n\r\nsecret' in body
    assert 'name="metadata"\r\n\r\n{"channel":"web"}' in body


def test_call_options_go_to_headers_not_to_the_body() -> None:
    recorder = Recorder()
    sync_client(recorder).verification.resolve_bank_account(
        account_number="0123456789", bank_code="058", request_id="order-1234", headers={"X-Tenant": "lagos"}
    )
    request = recorder.requests[0]
    assert json.loads(request.content) == {"account_number": "0123456789", "bank_code": "058"}
    assert request.headers["x-request-id"] == "order-1234"
    assert request.headers["x-tenant"] == "lagos"


def test_call_options_do_not_reach_the_query() -> None:
    recorder = Recorder()
    sync_client(recorder).data.fetch("/loans", status="active", limit=20, request_id="order-1234")
    request = recorder.requests[0]
    assert dict(request.url.params) == {"status": "active", "limit": "20"}
    assert request.headers["x-request-id"] == "order-1234"


def test_statement_reference_is_sent_as_request_id() -> None:
    recorder = Recorder()
    sync_client(recorder).statement_analysis.submit(transactions=[{"amount": 1}], reference="john-doe-2026-11")
    assert json.loads(recorder.requests[0].content) == {
        "transactions": [{"amount": 1}],
        "request_id": "john-doe-2026-11",
    }
    assert recorder.requests[0].headers["x-request-id"] != "john-doe-2026-11"
