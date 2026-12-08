"""Request parameter types. Field names match the Lendsqr REST API, so they are snake_case.

SDK methods take these fields as keyword arguments. Each type also accepts the call options of
:class:`RequestOptions`: ``request_id``, ``timeout`` and ``headers``.
"""

from __future__ import annotations

from typing import IO, Any, Literal, NotRequired, Required, TypedDict

from ._types import (
    DiagnosticEvent,
    Envelope,
    ErrorEvent,
    Id,
    LendsqrResponse,
    LendsqrResult,
    Query,
    QueryValue,
    RateLimitInfo,
    RequestEvent,
    RequestOptions,
    ResponseEvent,
    TransportFailureReason,
)

__all__ = [
    "AddBankAccountParams",
    "ApproveLoanParams",
    "BankAccountParams",
    "BookLoanParams",
    "ConsentCompleteParams",
    "ConsentStartParams",
    "CreateCustomerParams",
    "CreateMandateParams",
    "CustomerDocument",
    "DataPath",
    "DeactivateCardParams",
    "DebitMandateParams",
    "DiagnosticEvent",
    "Envelope",
    "ErrorEvent",
    "GetStatementParams",
    "Id",
    "LendsqrResponse",
    "LendsqrResult",
    "ListAuditParams",
    "ListStatesParams",
    "ListWalletTransactionsParams",
    "LoanScheduleParams",
    "MandateAccount",
    "MandateScheduleParams",
    "OnboardCustomerParams",
    "Query",
    "QueryValue",
    "RateLimitInfo",
    "RepayLoanParams",
    "RequestEvent",
    "RequestLoanParams",
    "RequestStatementParams",
    "ResponseEvent",
    "ReverseRepaymentParams",
    "ScoreCustomerParams",
    "SelfieParams",
    "StatementFile",
    "SubmitStatementParams",
    "TenorPeriod",
    "TerminateLoanParams",
    "TransportFailureReason",
    "UpdateCustomerParams",
]

TenorPeriod = Literal["days", "weeks", "months", "quarters", "years"]


class BankAccountParams(RequestOptions):
    """A Nigerian bank account."""

    account_number: str
    """The 10-digit NUBAN account number."""
    bank_code: str
    """The bank code from ``reference.list_banks()``, for example ``"058"``."""


class ConsentStartParams(RequestOptions):
    contact: str
    """The phone number or email linked to the BVN. The API sends the OTP there."""


class ConsentCompleteParams(RequestOptions):
    otp: str
    """The OTP that the customer received. The limit is 5 attempts in 15 minutes."""


class SelfieParams(RequestOptions):
    image: str
    """A public URL of the customer's selfie."""


class ListStatesParams(RequestOptions, total=False):
    country: str
    """The ISO 3166-1 alpha-3 country code, for example ``"NGA"``. Nigeria is the default."""


class ListAuditParams(RequestOptions, total=False):
    page: int
    limit: int


class RequestStatementParams(RequestOptions):
    account_number: str
    bank_id: Id
    """The bank ID from ``bank_statements.list_banks()``."""
    phone: str
    applicant_name: str
    days: NotRequired[int]
    """How many days of transactions to request."""


class GetStatementParams(RequestOptions):
    account_number: str
    ticket_no: str
    """The ticket number that the bank sent to the customer."""
    password: str
    """The password that the bank sent to the customer."""
    days: NotRequired[int]


class StatementFile(TypedDict):
    data: bytes | IO[bytes]
    """The file content, for example a PDF."""
    filename: str


class SubmitStatementParams(RequestOptions, total=False):
    """Send either ``transactions`` or ``files``."""

    transactions: dict[str, Any] | list[Any]
    files: list[StatementFile]
    password: str
    """The password of an encrypted PDF."""
    reference: str
    """Your own reference for the analysis. The SDK sends it as ``request_id`` in the body."""
    source_trust: Literal["open_banking", "caller_system", "borrower_supplied"]
    metadata: dict[str, Any]
    product: dict[str, Any]
    options: dict[str, Any]


class CustomerDocument(TypedDict):
    type_id: int
    url: str
    sub_type_id: NotRequired[int]


class CreateCustomerParams(RequestOptions, total=False):
    phone_number: Required[str]
    """The customer's phone number, in the ``+234`` form."""
    bvn_phone_number: Required[str]
    """The phone number linked to the BVN."""
    bvn: Required[str]
    dob: Required[str]
    """The date of birth, as ``YYYY-MM-DD``."""
    email: Required[str]
    account_number: Required[str]
    bank_code: Required[str]
    city: Required[str]
    address: Required[str]
    photo_url: str
    state_id: int
    state: str
    lga_id: int
    lga: str
    documents: list[CustomerDocument]
    office_id: int | None
    manager_id: int | None
    gender_id: int
    pin: str
    password: str


class UpdateCustomerParams(RequestOptions, total=False):
    first_name: str
    last_name: str
    middle_name: str | None
    email: str
    dob: str
    manager_id: int
    office_id: int
    address: str
    city: str
    phone_number: str
    twofa_token: str


class OnboardCustomerParams(RequestOptions, total=False):
    """The fields that your organization's onboarding rules require. Extra fields are sent unchanged."""

    phone_number: Required[str]
    email: Required[str]
    first_name: Required[str]
    last_name: Required[str]
    dob: Required[str]
    address: Required[str]
    middle_name: str | None
    gender: str
    pin: str
    bvn: str
    id_number: str
    bvn_phone_number: str
    account_number: str
    bank_code: str
    photo_url: str
    state_id: str
    lga_id: str
    city: str


class AddBankAccountParams(RequestOptions, total=False):
    account_number: Required[str]
    bank_code: Required[str]
    account_name: str | None
    account_type: str
    reference: str | None
    transit_number: str | None


class DeactivateCardParams(RequestOptions, total=False):
    disabled: bool


class ListWalletTransactionsParams(RequestOptions, total=False):
    page: int
    limit: int
    since: str
    """Only transactions after this date."""


class ScoreCustomerParams(RequestOptions, total=False):
    product_id: Required[int]
    bvn: Required[str]
    requested_amount: Required[float]
    user_id: int
    location: str | None


class LoanScheduleParams(TypedDict, total=False):
    due_date: Required[str]
    principal: Required[float]
    interest: Required[float]
    fees: float
    penalty: float
    principal_paid: float
    interest_paid: float
    fees_paid: float
    penalty_paid: float
    paid_date: str | None
    status: Literal["pending"]


class BookLoanParams(RequestOptions, total=False):
    """Pass either ``bvn`` or ``user_id``, not both."""

    requested_amount: Required[float]
    proposed_tenor: Required[int]
    bvn: str
    user_id: int
    proposed_tenor_period: TenorPeriod
    product_id: int
    nin: str
    address: str
    purpose: str | None
    marital_status: str | None
    no_of_dependent: str | None
    type_of_residence: str | None
    educational_attainment: str | None
    sector_of_employment: str | None
    monthly_net_income: str | None
    employment_status: str | None
    proposed_payday: str
    work_start_date: str | None
    work_email: str | None
    current_employer: Any
    employment_category: Any
    meta: Any
    equity_contribution: float
    disburse_to: str
    attributes: dict[str, Any]
    location: str | None
    card_id: int | None
    mandate_id: int | None
    bank_account_id: int | None
    schedules: list[LoanScheduleParams]
    group_id: int | None
    office_id: int | None
    manager_id: int | None


class ApproveLoanParams(RequestOptions, total=False):
    bank_account_id: int | None
    beneficiary_id: int | str | None
    account_number: str | None
    bank_code: str | None
    account_name: str | None
    bank_name: str | None
    disbursement_provider: str | None
    approval_id: str | None
    beneficiary_email: str | None
    beneficiary_phone_number: str | None
    attributes: dict[str, Any]
    meta: Any
    principal: float
    tenor: int
    interest: float
    nin_override: str | None


class RepayLoanParams(RequestOptions, total=False):
    amount: Required[float]
    card_id: int
    user_id: int
    bank_account_id: int | None
    mandate_id: int | None
    use_wallet: bool
    external: bool
    external_channel: str | None
    external_reference: str | None
    external_transaction_date: str | None
    external_reference_file: str | None
    batch_id: str
    comments: str
    token: str
    collection_provider: str | None


class RequestLoanParams(RequestOptions, total=False):
    user_id: Required[int]
    token: Required[str]
    card_id: int
    guarantor_id: int
    mandate_id: int
    bank_account_id: int
    group_id: int
    statement_id: Any
    customer_type: Literal["Individual", "Non-Individual"]
    channel: Literal["App", "web", "ussd", "external"]
    deposit_amount: float
    wallet_id: int
    requested_amount: float
    proposed_tenor: int
    proposed_tenor_period: str


class TerminateLoanParams(RequestOptions):
    reason: str


class ReverseRepaymentParams(RequestOptions):
    reversal_reference: str
    reason: str
    provider: str
    provider_reference: str
    token: NotRequired[str]


class DebitMandateParams(RequestOptions):
    amount: float
    comments: str
    schedule_id: NotRequired[int]


class MandateScheduleParams(TypedDict):
    due_date: str
    amount: float
    minimum_amount: NotRequired[float]


class MandateAccount(TypedDict):
    account_number: str
    bank_code: str


class CreateMandateParams(RequestOptions, total=False):
    """One of three shapes.

    - For an existing customer: ``user_id``, ``account_number``, ``bank_code``, ``provider``.
    - Direct: ``account_number``, ``bank_code``, ``address``, ``end_date``, ``email``, ``phone_number``,
      ``narration``.
    - Across accounts: ``bvn``, ``bvn_phone_number``, ``end_date``, ``email``, ``phone_number``, ``narration``,
      and either ``accounts`` or ``mandate_count``.

    Every shape needs ``amount`` and ``start_date``.
    """

    amount: Required[float]
    start_date: Required[str]
    schedule: bool
    provider: str
    user_id: int
    account_number: str
    bank_code: str
    suppress_notification: bool
    end_date: str
    email: str
    phone_number: str
    narration: str
    schedules: list[MandateScheduleParams]
    payment_start_date: str
    number_of_payments: int
    minimum_amount: float
    frequency: str
    debit_type: str
    activation_type: str
    invite: bool
    address: str
    mandate_file_url: str
    bvn: str
    bvn_phone_number: str
    accounts: list[MandateAccount]
    mandate_count: int


DataPath = Literal[
    "/analytics/loans",
    "/bank-accounts",
    "/cards",
    "/direct-debit-mandates",
    "/disbursements/accounts",
    "/disbursements/transactions",
    "/documents",
    "/loan-requests",
    "/loans",
    "/loans/schedules",
    "/loans/transactions",
    "/options",
    "/transactions",
    "/users",
    "/wallets",
]
"""The global data paths that ``data.fetch`` accepts."""
