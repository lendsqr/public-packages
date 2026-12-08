from __future__ import annotations

import json
import warnings
from collections.abc import Mapping
from typing import TYPE_CHECKING, Any

from .._transport import Request, RoutePath, SyncTransport, join_path, route, split_options
from .._types import Id, LendsqrResult, RequestOptions
from ..types import (
    AddBankAccountParams,
    ApproveLoanParams,
    BankAccountParams,
    BookLoanParams,
    ConsentCompleteParams,
    ConsentStartParams,
    CreateCustomerParams,
    CreateMandateParams,
    DataPath,
    DeactivateCardParams,
    DebitMandateParams,
    GetStatementParams,
    ListAuditParams,
    ListStatesParams,
    ListWalletTransactionsParams,
    OnboardCustomerParams,
    RepayLoanParams,
    RequestLoanParams,
    RequestStatementParams,
    ReverseRepaymentParams,
    ScoreCustomerParams,
    SelfieParams,
    SubmitStatementParams,
    TerminateLoanParams,
    UpdateCustomerParams,
)

if TYPE_CHECKING:
    from typing_extensions import Unpack


def _deprecated(old: str, new: str) -> None:
    warnings.warn(f"{old}() is deprecated. Use {new}().", DeprecationWarning, stacklevel=3)


class SyncModule:
    def __init__(self, transport: SyncTransport) -> None:
        self._transport = transport

    def _send(
        self,
        method: str,
        target: str | RoutePath,
        body: Mapping[str, Any] | None = None,
        *,
        query: Mapping[str, object] | None = None,
        files: list[tuple[str, tuple[str, Any]]] | None = None,
        data: dict[str, str] | None = None,
        **options: Unpack[RequestOptions],
    ) -> LendsqrResult:
        resolved = RoutePath(route=target, path=target) if isinstance(target, str) else target
        request = Request(method=method, target=resolved, query=query, json=body, files=files, data=data)
        return self._transport.request(request, **options)


class SystemModule(SyncModule):
    """API status."""

    def get_status(self, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Returns whether the Lendsqr API is operational.

        Free. Global.
        """
        return self._send("GET", "/status", **options)


class ReferenceModule(SyncModule):
    """Banks, states and local government areas."""

    def list_banks(self, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Lists the Nigerian banks and their bank codes.

        Free. Nigeria only.
        """
        return self._send("GET", "/banks", **options)

    def list_banks_legacy(self, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Lists the Nigerian banks through the legacy route.

        .. deprecated:: Use :meth:`list_banks`.
        """
        _deprecated("list_banks_legacy", "list_banks")
        return self._send("GET", "/misc/banks", **options)

    def list_states(self, **query: Unpack[ListStatesParams]) -> LendsqrResult:
        """Lists the states of a country.

        Free. Global.

        Args:
            query: ``country`` is the ISO 3166-1 alpha-3 code, for example ``"NGA"``. Nigeria is the default.
        """
        values, options = split_options(query)
        return self._send("GET", "/states", query=values, **options)

    def list_lgas(self, state_id: Id, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Lists the local government areas of a state.

        Free. Global.

        Args:
            state_id: The state ID from :meth:`list_states`.
        """
        return self._send("GET", route("/states/:stateId/lgas", stateId=state_id), **options)


class VerificationModule(SyncModule):
    """Bank accounts, BVN, NIN, selfie match, Karma and ecosystem lookups."""

    def resolve_bank_account(self, **params: Unpack[BankAccountParams]) -> LendsqrResult:
        """Returns the name on a Nigerian bank account.

        Billed. Nigeria only.

        Args:
            params: ``account_number`` (10-digit NUBAN) and ``bank_code``.
        """
        body, options = split_options(params)
        return self._send("POST", "/verification/bankaccount", body, **options)

    def resolve_bank_account_with_bvn(self, **params: Unpack[BankAccountParams]) -> LendsqrResult:
        """Returns the name on a Nigerian bank account and the BVN linked to it.

        Billed. Nigeria only.

        Args:
            params: ``account_number`` (10-digit NUBAN) and ``bank_code``.
        """
        body, options = split_options(params)
        return self._send("POST", "/verification/bankaccount/bvn", body, **options)

    def get_bvn(self, bvn: str, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Returns the identity details of a BVN.

        Billed, also when the provider rejects the BVN. Nigeria only.

        Args:
            bvn: The 11-digit Bank Verification Number.
        """
        return self._send("GET", route("/verification/bvn/:bvn", bvn=bvn), **options)

    def start_bvn_consent(self, bvn: str, /, **params: Unpack[ConsentStartParams]) -> LendsqrResult:
        """Sends an OTP to the phone number or email linked to a BVN, to get the customer's consent.

        Billed. Nigeria only.

        Args:
            bvn: The 11-digit Bank Verification Number.
            params: ``contact`` is the phone number or email linked to the BVN.
        """
        body, options = split_options(params)
        return self._send("POST", route("/verification/bvn/:bvn", bvn=bvn), body, **options)

    def complete_bvn_consent(self, bvn: str, /, **params: Unpack[ConsentCompleteParams]) -> LendsqrResult:
        """Submits the customer's OTP and returns the BVN details.

        Billed. Nigeria only. The limit is 5 attempts in 15 minutes.

        Args:
            bvn: The 11-digit Bank Verification Number.
            params: ``otp`` is the code that the customer received.
        """
        body, options = split_options(params)
        return self._send("PUT", route("/verification/bvn/:bvn", bvn=bvn), body, **options)

    def start_bvn_accounts_consent(self, bvn: str, /, **params: Unpack[ConsentStartParams]) -> LendsqrResult:
        """Sends an OTP to get consent to list the bank accounts linked to a BVN.

        Billed. Nigeria only.

        Args:
            bvn: The 11-digit Bank Verification Number.
            params: ``contact`` is the phone number or email linked to the BVN.
        """
        body, options = split_options(params)
        return self._send("POST", route("/verification/bvn/:bvn/accounts", bvn=bvn), body, **options)

    def complete_bvn_accounts_consent(self, bvn: str, /, **params: Unpack[ConsentCompleteParams]) -> LendsqrResult:
        """Submits the customer's OTP and returns the bank accounts linked to the BVN.

        Billed. Nigeria only.

        Args:
            bvn: The 11-digit Bank Verification Number.
            params: ``otp`` is the code that the customer received.
        """
        body, options = split_options(params)
        return self._send("PUT", route("/verification/bvn/:bvn/accounts", bvn=bvn), body, **options)

    def compare_bvn_selfie(self, bvn: str, /, **params: Unpack[SelfieParams]) -> LendsqrResult:
        """Compares a selfie with the photo on a BVN record.

        Billed. Nigeria only.

        Args:
            bvn: The 11-digit Bank Verification Number.
            params: ``image`` is a public URL of the selfie.
        """
        body, options = split_options(params)
        return self._send("POST", route("/verification/bvn/:bvn/selfies", bvn=bvn), body, **options)

    def get_nin(self, nin: str, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Returns the identity details of a National Identification Number.

        Billed. Nigeria only.

        Args:
            nin: The 11-digit NIN.
        """
        return self._send("GET", route("/verification/nin/:nin", nin=nin), **options)

    def get_ecosystem(self, bvn: str, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Returns the customer's loan history across the Lendsqr ecosystem.

        Billed only when a record is found. A BVN with no record returns HTTP 404. Nigeria only.

        Args:
            bvn: The 11-digit Bank Verification Number.
        """
        return self._send("GET", route("/verification/ecosystem/:bvn", bvn=bvn), **options)

    def get_karma(self, identity: str, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Checks whether an identity is on the Karma blacklist of bad borrowers.

        Billed only when the identity is found. Global.

        An identity that is not on Karma raises :class:`~lendsqr.LendsqrApiError` with status 404, and the body
        still has ``"status": "success"``. Check ``error.status``.

        Args:
            identity: A BVN, phone number, email, or account number.
        """
        return self._send("GET", route("/verification/karma/:identity", identity=identity), **options)


class CreditBureausModule(SyncModule):
    """Credit reports from Nigerian credit bureaus."""

    def get_credit_registry(self, bvn: str, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Returns the Credit Registry report of a BVN.

        Billed. Nigeria only.

        Args:
            bvn: The 11-digit Bank Verification Number.
        """
        return self._send("GET", route("/credit-check/cr/:bvn", bvn=bvn), **options)

    def get_credit_registry_legacy(self, bvn: str, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Returns the Credit Registry report through the legacy route.

        .. deprecated:: Use :meth:`get_credit_registry`.
        """
        _deprecated("get_credit_registry_legacy", "get_credit_registry")
        return self._send("GET", route("/creditbureaus/cr/:bvn", bvn=bvn), **options)

    def get_crc(self, bvn: str, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Returns the CRC Credit Bureau report of a BVN.

        Billed. Nigeria only.

        Args:
            bvn: The 11-digit Bank Verification Number.
        """
        return self._send("GET", route("/credit-check/crc/:bvn", bvn=bvn), **options)

    def get_crc_legacy(self, bvn: str, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Returns the CRC report through the legacy route.

        .. deprecated:: Use :meth:`get_crc`.
        """
        _deprecated("get_crc_legacy", "get_crc")
        return self._send("GET", route("/creditbureaus/crc/:bvn", bvn=bvn), **options)

    def get_first_central(self, bvn: str, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Returns the FirstCentral Credit Bureau report of a BVN.

        Billed. Nigeria only.

        Args:
            bvn: The 11-digit Bank Verification Number.
        """
        return self._send("GET", route("/creditbureaus/firstcentral/:bvn", bvn=bvn), **options)


class DecisioningModule(SyncModule):
    """Decision models and scoring."""

    def list_models(self, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Lists your organization's decision models.

        Free. Global.
        """
        return self._send("GET", "/decisioning/models", **options)

    def get_model_settings(self, model_id: Id, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Returns the settings of a decision model, including the fields that scoring needs.

        Free. Global.

        Args:
            model_id: The decision model ID from :meth:`list_models`.
        """
        return self._send("GET", route("/decisioning/models/:modelId/settings", modelId=model_id), **options)

    def score_with_model(self, model_id: Id, /, **fields: Any) -> LendsqrResult:
        """Scores a customer with a decision model.

        Billed. Global.

        Args:
            model_id: The decision model ID.
            fields: The fields that the model needs. :meth:`get_model_settings` lists them. The SDK sends them
                unchanged.
        """
        body, options = split_options(fields)
        return self._send("POST", route("/decisioning/models/:modelId", modelId=model_id), body, **options)

    def score(self, **fields: Any) -> LendsqrResult:
        """Scores a customer with your organization's default decision model.

        Billed. Global.

        Args:
            fields: The fields that the model needs. The SDK sends them unchanged.
        """
        body, options = split_options(fields)
        return self._send("POST", "/decisioning/scoring", body, **options)


class ProfileModule(SyncModule):
    """Your organization's wallet, pricing and audit log."""

    def get_wallet(self, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Returns the balance of your organization's wallet.

        Free. Global.
        """
        return self._send("GET", "/profile/wallet", **options)

    def list_pricing(self, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Lists the price of each API service for your organization.

        Free. Global.
        """
        return self._send("GET", "/profile/pricing", **options)

    def list_audit(self, **query: Unpack[ListAuditParams]) -> LendsqrResult:
        """Lists your organization's API calls, one page at a time.

        Free. Global.

        Args:
            query: ``page`` and ``limit``.
        """
        values, options = split_options(query)
        return self._send("GET", "/profile/audit", query=values, **options)


class BankStatementsModule(SyncModule):
    """Bank statements through My Bank Statement (MBS)."""

    def list_banks(self, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Lists the banks that support My Bank Statement.

        Free. Nigeria only.
        """
        return self._send("GET", "/bank-statements/mbs/banks", **options)

    def request_statement(self, **params: Unpack[RequestStatementParams]) -> LendsqrResult:
        """Asks the customer's bank for a statement. The bank sends a ticket number and a password to the customer.

        Free. Nigeria only.

        Args:
            params: ``account_number``, ``bank_id``, ``phone``, ``applicant_name`` and optional ``days``.
        """
        body, options = split_options(params)
        return self._send("POST", "/bank-statements/mbs/request", body, **options)

    def get_statement(self, **params: Unpack[GetStatementParams]) -> LendsqrResult:
        """Returns the statement, with the ticket number and password that the customer received.

        Billed once for each ticket number. Nigeria only.

        Args:
            params: ``account_number``, ``ticket_no``, ``password`` and optional ``days``.
        """
        body, options = split_options(params)
        return self._send("POST", "/bank-statements/mbs/statement", body, **options)


class StatementAnalysisModule(SyncModule):
    """Bank statement analysis."""

    def submit(self, **params: Unpack[SubmitStatementParams]) -> LendsqrResult:
        """Submits a bank statement for analysis. The API returns HTTP 202 and an analysis ID.

        Billed. Global. The price depends on your country.

        Send either ``transactions`` as JSON or ``files`` such as PDFs. The SDK sends files as multipart form data.

        Args:
            params: ``transactions`` or ``files``, with optional ``password``, ``reference``, ``source_trust``,
                ``metadata``, ``product`` and ``options``. The SDK sends ``reference`` as ``request_id`` in the body,
                because the ``request_id`` keyword sets the ``X-Request-ID`` header.
        """
        body, options = split_options(params)
        if "reference" in body:
            body["request_id"] = body.pop("reference")
        files = body.get("files")
        if not files:
            return self._send("POST", "/statement-analysis", body, **options)
        fields = {
            key: value if isinstance(value, str) else json.dumps(value, separators=(",", ":"))
            for key, value in body.items()
            if key != "files" and value is not None
        }
        uploads = [("files", (file["filename"], file["data"])) for file in files]
        return self._send("POST", "/statement-analysis", files=uploads, data=fields, **options)

    def get(self, analysis_id: str, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Returns the result of a statement analysis.

        Free. Global.

        Args:
            analysis_id: The ID that :meth:`submit` returned.
        """
        return self._send("GET", route("/statement-analysis/:analysisId", analysisId=analysis_id), **options)


class SmsModule(SyncModule):
    """Accounts and transactions from SMS data."""

    def list_entity_accounts(self, identifier: str, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Lists the bank accounts found in a customer's SMS data.

        Billed, also when no account matches. Nigeria only.

        Args:
            identifier: The customer's BVN.
        """
        return self._send("GET", route("/oraculi/sms/entities/:identifier/accounts", identifier=identifier), **options)

    def list_account_transactions(self, account_uuid: str, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Lists the transactions of an account found in SMS data.

        Billed. Nigeria only.

        Args:
            account_uuid: The account UUID from :meth:`list_entity_accounts`.
        """
        return self._send(
            "GET", route("/oraculi/sms/accounts/:accountUuid/transactions", accountUuid=account_uuid), **options
        )

    def list_session_accounts(self, session_id: str, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Lists the accounts of an SMS session.

        .. deprecated:: Use :meth:`list_entity_accounts`.
        """
        _deprecated("list_session_accounts", "list_entity_accounts")
        return self._send("GET", route("/oraculi/sms/:sessionId/accounts", sessionId=session_id), **options)

    def list_session_transactions(self, session_id: str, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Lists the transactions of an SMS session.

        .. deprecated:: Use :meth:`list_account_transactions`.
        """
        _deprecated("list_session_transactions", "list_account_transactions")
        return self._send("GET", route("/oraculi/sms/:sessionId/transactions", sessionId=session_id), **options)

    def list_session_account_transactions(
        self, session_id: str, sender: str, account_number: str, **options: Unpack[RequestOptions]
    ) -> LendsqrResult:
        """Lists the transactions of one account in an SMS session.

        .. deprecated:: Use :meth:`list_account_transactions`.
        """
        _deprecated("list_session_account_transactions", "list_account_transactions")
        return self._send(
            "GET",
            route(
                "/oraculi/sms/:sessionId/accounts/:sender/:accountNumber/transactions",
                sessionId=session_id,
                sender=sender,
                accountNumber=account_number,
            ),
            **options,
        )


class DataModule(SyncModule):
    """Your organization's lending records as paginated tables."""

    def fetch(self, path: DataPath, /, **query: Any) -> LendsqrResult:
        """Returns one page of a global data path.

        Free. Global. The body has ``success``, ``data`` and ``meta``.
        The ``meta`` object has ``page``, ``limit``, ``total`` and ``total_pages``.
        The API returns only your organization's rows.

        Args:
            path: A global data path, for example ``"/loans"``.
            query: Filter columns of the path, plus ``orderby``, ``orderdir``, ``page`` and ``limit``.
        """
        values, options = split_options(query)
        target = f"/data/{join_path(path)}"
        return self._send("GET", target, query=values, **options)

    def list_options(self, **query: Any) -> LendsqrResult:
        """Lists the data paths that your organization can read, with their descriptions.

        Free. Global.
        """
        values, options = split_options(query)
        return self._send("GET", "/data/options", query=values, **options)

    def fetch_custom(self, path: str, /, **query: Any) -> LendsqrResult:
        """Returns one page of a data path that exists only for your organization, such as
        ``/remita/loan-products``.

        Free. Global.

        Args:
            path: The data path.
            query: Filter columns, plus ``orderby``, ``orderdir``, ``page`` and ``limit``.
        """
        values, options = split_options(query)
        target = f"/data/{join_path(path)}"
        return self._send("GET", target, query=values, **options)


class CustomersModule(SyncModule):
    """Customers, their bank accounts, cards and logs."""

    def list(self, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Lists your organization's customers. Returns the first page only, with no page information.

        Global. Your subscription plan covers it.
        """
        return self._send("GET", "/customers", **options)

    def get(self, customer_id: Id, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Returns a customer, with next of kin, guarantors and virtual accounts.

        Global. Your subscription plan covers it.

        Args:
            customer_id: The customer ID.
        """
        return self._send("GET", route("/customers/:customerId", customerId=customer_id), **options)

    def create(self, **params: Unpack[CreateCustomerParams]) -> LendsqrResult:
        """Creates a customer after it checks the BVN and that the bank account belongs to it.

        Nigeria only, because a BVN is required. Outside Nigeria, use :meth:`onboard`. Sends a webhook.
        Your subscription plan covers it.

        Args:
            params: The customer's details. ``bvn``, ``bvn_phone_number``, ``phone_number``, ``dob``, ``email``,
                ``account_number``, ``bank_code``, ``city`` and ``address`` are required.
        """
        body, options = split_options(params)
        return self._send("POST", "/customers", body, **options)

    def get_or_create(self, **params: Unpack[CreateCustomerParams]) -> LendsqrResult:
        """Returns the customer with this BVN, or creates one.

        Nigeria only. Sends a webhook. Your subscription plan covers it.

        Args:
            params: The same fields as :meth:`create`.
        """
        body, options = split_options(params)
        return self._send("POST", "/customers/get-or-create", body, **options)

    def onboard(self, **params: Unpack[OnboardCustomerParams]) -> LendsqrResult:
        """Creates a customer with your organization's onboarding rules.

        Global. Your subscription plan covers it. Depending on the rules, the API can require ``gender``,
        ``photo_url``, ``pin`` or ``bvn``. It reports one missing field per response.

        Args:
            params: The customer's details. Extra fields are sent unchanged.
        """
        body, options = split_options(params)
        return self._send("POST", "/onboard/customer", body, **options)

    def update(self, customer_id: Id, /, **params: Unpack[UpdateCustomerParams]) -> LendsqrResult:
        """Updates a customer's details.

        Global. Sends a webhook. Your subscription plan covers it.

        Args:
            customer_id: The customer ID.
            params: The fields to change.
        """
        body, options = split_options(params)
        return self._send("PATCH", route("/customers/:customerId", customerId=customer_id), body, **options)

    def activate(self, customer_id: Id, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Activates a customer. ``data`` in the response is ``None``.

        Global. Sends a webhook. Your subscription plan covers it.

        Args:
            customer_id: The customer ID.
        """
        return self._send("PUT", route("/customers/:customerId/activate", customerId=customer_id), **options)

    def list_bank_accounts(self, customer_id: Id, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Lists a customer's bank accounts.

        Global. Your subscription plan covers it.

        Args:
            customer_id: The customer ID.
        """
        return self._send("GET", route("/customers/:customerId/bank-accounts", customerId=customer_id), **options)

    def add_bank_account(self, customer_id: Id, /, **params: Unpack[AddBankAccountParams]) -> LendsqrResult:
        """Adds a bank account to a customer.

        Global. Sends a webhook. Your subscription plan covers it.

        Args:
            customer_id: The customer ID.
            params: ``account_number`` and ``bank_code``, with optional ``account_name``, ``account_type``,
                ``reference`` and ``transit_number``.
        """
        body, options = split_options(params)
        return self._send(
            "POST", route("/customers/:customerId/bank-accounts", customerId=customer_id), body, **options
        )

    def delete_bank_account(
        self, customer_id: Id, bank_account_id: Id, **options: Unpack[RequestOptions]
    ) -> LendsqrResult:
        """Removes a bank account from a customer.

        Global. Sends a webhook. Your subscription plan covers it.

        Args:
            customer_id: The customer ID.
            bank_account_id: The bank account ID from :meth:`list_bank_accounts`.
        """
        return self._send(
            "DELETE",
            route(
                "/customers/:customerId/bank-accounts/:bankAccountId",
                customerId=customer_id,
                bankAccountId=bank_account_id,
            ),
            **options,
        )

    def list_cards(self, customer_id: Id, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Lists a customer's debit cards.

        Global. Your subscription plan covers it.

        Args:
            customer_id: The customer ID.
        """
        return self._send("GET", route("/customers/:customerId/cards", customerId=customer_id), **options)

    def deactivate_card(self, customer_id: Id, card_id: Id, /, **params: Unpack[DeactivateCardParams]) -> LendsqrResult:
        """Deactivates a customer's card.

        Global. Sends a webhook. Your subscription plan covers it.

        Args:
            customer_id: The customer ID.
            card_id: The card ID from :meth:`list_cards`.
            params: Optional ``disabled``.
        """
        body, options = split_options(params)
        return self._send(
            "PATCH",
            route("/customers/:customerId/cards/:cardId", customerId=customer_id, cardId=card_id),
            body,
            **options,
        )

    def delete_card(self, customer_id: Id, card_id: Id, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Removes a card from a customer.

        Global. Sends a webhook. Your subscription plan covers it.

        Args:
            customer_id: The customer ID.
            card_id: The card ID from :meth:`list_cards`.
        """
        return self._send(
            "DELETE", route("/customers/:customerId/cards/:cardId", customerId=customer_id, cardId=card_id), **options
        )

    def list_logs(self, customer_id: Id, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Lists the activity log of a customer.

        Global. Your subscription plan covers it.

        Args:
            customer_id: The customer ID.
        """
        return self._send("GET", route("/customers/:customerId/logs", customerId=customer_id), **options)


class WalletsModule(SyncModule):
    """Customer wallets and wallet transactions."""

    def list_for_customer(self, customer_id: Id, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Lists a customer's wallets.

        Global. Your subscription plan covers it.

        Args:
            customer_id: The customer ID.
        """
        return self._send("GET", route("/customers/:customerId/wallets", customerId=customer_id), **options)

    def list_transactions(
        self, customer_id: Id, wallet_id: Id, /, **query: Unpack[ListWalletTransactionsParams]
    ) -> LendsqrResult:
        """Lists wallet transactions, one page at a time.

        Global. Your subscription plan covers it. The API returns all of the customer's wallet transactions, for any
        wallet ID. Filter on ``wallet_id`` yourself.

        Args:
            customer_id: The customer ID.
            wallet_id: The wallet ID from :meth:`list_for_customer`.
            query: ``page``, ``limit`` and ``since``.
        """
        values, options = split_options(query)
        return self._send(
            "GET",
            route("/customers/:customerId/wallets/:walletId/transactions", customerId=customer_id, walletId=wallet_id),
            query=values,
            **options,
        )


class LoansModule(SyncModule):
    """Loan products, scoring, offers, booking, approval, repayment and termination."""

    def list_products(self, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Lists your organization's loan products.

        Global. Your subscription plan covers it.
        """
        return self._send("GET", "/loan-products", **options)

    def list_products_legacy(self, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Lists loan products through the legacy route.

        .. deprecated:: Use :meth:`list_products`.
        """
        _deprecated("list_products_legacy", "list_products")
        return self._send("GET", "/loans/products", **options)

    def score_customer(self, **params: Unpack[ScoreCustomerParams]) -> LendsqrResult:
        """Scores a customer for a loan product.

        Nigeria only, because a BVN is required. Sends a webhook. Your subscription plan covers it.

        Args:
            params: ``product_id``, ``bvn`` and ``requested_amount``, with optional ``user_id`` and ``location``.
        """
        body, options = split_options(params)
        return self._send("POST", "/customers/loans/score", body, **options)

    def get_offers(self, **fields: Any) -> LendsqrResult:
        """Returns the loan offers for a customer.

        Global. Your subscription plan covers it.

        Args:
            fields: The fields that your loan products need. The SDK sends them unchanged.
        """
        body, options = split_options(fields)
        return self._send("POST", "/customers/loan-offers", body, **options)

    def request(self, **params: Unpack[RequestLoanParams]) -> LendsqrResult:
        """Requests a loan for an existing customer.

        Global. Your subscription plan covers it.

        Args:
            params: ``user_id`` and ``token``, with the loan details.
        """
        body, options = split_options(params)
        return self._send("POST", "/customers/loans-request", body, **options)

    def book(self, **params: Unpack[BookLoanParams]) -> LendsqrResult:
        """Books a loan.

        Global with ``user_id``. With ``bvn``, Nigeria only. Sends a webhook. Your subscription plan covers it.

        Args:
            params: ``requested_amount`` and ``proposed_tenor``, and either ``bvn`` or ``user_id``.
        """
        body, options = split_options(params)
        return self._send("POST", "/customers/loans", body, **options)

    def get_customer_loan(self, loan_id: Id, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Returns a loan.

        Global. Your subscription plan covers it. For a failed or abandoned loan request, the API returns only the
        fields that the request shares with a loan.

        Args:
            loan_id: The loan ID.
        """
        return self._send("GET", route("/customers/loans/:loanId", loanId=loan_id), **options)

    def list_for_customer(self, customer_id: Id, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Lists a customer's loans.

        Global. Your subscription plan covers it.

        Args:
            customer_id: The customer ID.
        """
        return self._send("GET", route("/customers/:customerId/loans", customerId=customer_id), **options)

    def approve(self, loan_id: Id, /, **params: Unpack[ApproveLoanParams]) -> LendsqrResult:
        """Approves a loan for disbursement.

        Global. Sends a webhook. Your subscription plan covers it.

        Args:
            loan_id: The loan ID.
            params: Optional disbursement details, such as the bank account and the provider.
        """
        body, options = split_options(params)
        return self._send("PUT", route("/customers/loans/:loanId", loanId=loan_id), body, **options)

    def repay(self, loan_id: Id, /, **params: Unpack[RepayLoanParams]) -> LendsqrResult:
        """Records or collects a repayment on a loan.

        Global. Sends a webhook. Your subscription plan covers it. After a timeout, look up the loan with
        :meth:`get_customer_loan` before you try again, because the API can still complete the repayment.

        Args:
            loan_id: The loan ID.
            params: ``amount``, with the payment source, such as ``card_id``, ``mandate_id`` or ``use_wallet``.
        """
        body, options = split_options(params)
        return self._send("POST", route("/customers/loans/:loanId/repay", loanId=loan_id), body, **options)

    def reverse_repayment(
        self, loan_id: Id, transaction_id: Id, /, **params: Unpack[ReverseRepaymentParams]
    ) -> LendsqrResult:
        """Reverses a repayment on a loan.

        Global. Your subscription plan covers it.

        Args:
            loan_id: The loan ID.
            transaction_id: The repayment transaction ID.
            params: ``reversal_reference``, ``reason``, ``provider`` and ``provider_reference``.
        """
        body, options = split_options(params)
        return self._send(
            "POST",
            route("/loans/:loanId/repayments/:transactionId/reverse", loanId=loan_id, transactionId=transaction_id),
            body,
            **options,
        )

    def terminate(self, loan_id: Id, /, **params: Unpack[TerminateLoanParams]) -> LendsqrResult:
        """Terminates a loan.

        Global. Your subscription plan covers it.

        Args:
            loan_id: The loan ID.
            params: ``reason``.
        """
        body, options = split_options(params)
        return self._send("POST", route("/loans/:loanId/terminate", loanId=loan_id), body, **options)


class DirectDebitModule(SyncModule):
    """Direct debit mandates on Nigerian bank accounts."""

    def lookup_balance(self, **fields: Any) -> LendsqrResult:
        """Returns the balance of a bank account through a direct debit provider.

        Billed when your price is above zero. Nigeria only.

        Args:
            fields: The fields that the provider needs. The SDK sends them unchanged.
        """
        body, options = split_options(fields)
        return self._send("POST", "/direct-debit/banks/balance-lookup", body, **options)

    def list_mandate_banks(self, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Lists the banks that support direct debit mandates.

        Nigeria only. Your subscription plan covers it.
        """
        return self._send("GET", "/direct-debit-mandates/banks", **options)

    def create_mandate(self, **params: Unpack[CreateMandateParams]) -> LendsqrResult:
        """Creates a direct debit mandate.

        Nigeria only. Sends a webhook. Your subscription plan covers it.

        Args:
            params: One of three shapes. See :class:`~lendsqr.types.CreateMandateParams`.
        """
        body, options = split_options(params)
        return self._send("POST", "/direct-debit-mandates", body, **options)

    def get_mandate(self, mandate_id: Id, **options: Unpack[RequestOptions]) -> LendsqrResult:
        """Returns a direct debit mandate.

        Nigeria only. Your subscription plan covers it.

        Args:
            mandate_id: The mandate ID.
        """
        return self._send("GET", route("/direct-debit-mandates/:mandateId", mandateId=mandate_id), **options)

    def debit_mandate(self, mandate_id: Id, /, **params: Unpack[DebitMandateParams]) -> LendsqrResult:
        """Debits the bank account of a mandate.

        Nigeria only. Sends a webhook. Your subscription plan covers it. After a timeout, look up the mandate before
        you try again, because the API can still complete the debit.

        Args:
            mandate_id: The mandate ID.
            params: ``amount`` and ``comments``, with optional ``schedule_id``.
        """
        body, options = split_options(params)
        return self._send(
            "POST", route("/direct-debit-mandates/:mandateId/debit", mandateId=mandate_id), body, **options
        )

    def activate_mandate(self, mandate_id: Id, /, **fields: Any) -> LendsqrResult:
        """Activates a mandate.

        Nigeria only. Sends a webhook. Your subscription plan covers it.

        Args:
            mandate_id: The mandate ID.
            fields: Fields that the provider needs. The SDK sends them unchanged.
        """
        body, options = split_options(fields)
        return self._send(
            "PATCH", route("/direct-debit-mandates/:mandateId/activate", mandateId=mandate_id), body, **options
        )

    def deactivate_mandate(self, mandate_id: Id, /, **fields: Any) -> LendsqrResult:
        """Pauses a mandate.

        Nigeria only. Sends a webhook. Your subscription plan covers it.

        Args:
            mandate_id: The mandate ID.
            fields: Fields that the provider needs. The SDK sends them unchanged.
        """
        body, options = split_options(fields)
        return self._send(
            "PATCH",
            route("/direct-debit-mandates/:mandateId/deactivate", mandateId=mandate_id),
            body,
            **options,
        )

    def cancel_mandate(self, mandate_id: Id, /, **fields: Any) -> LendsqrResult:
        """Cancels a mandate.

        Nigeria only. Sends a webhook. Your subscription plan covers it.

        Args:
            mandate_id: The mandate ID.
            fields: Fields that the provider needs. The SDK sends them unchanged.
        """
        body, options = split_options(fields)
        return self._send(
            "PATCH", route("/direct-debit-mandates/:mandateId/cancel", mandateId=mandate_id), body, **options
        )
