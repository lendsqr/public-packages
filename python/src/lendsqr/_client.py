from __future__ import annotations

from collections.abc import Callable, Mapping
from types import TracebackType

import httpx

from ._resources import async_ as aio
from ._resources import sync
from ._transport import DEFAULT_TIMEOUT, AsyncTransport, SyncTransport
from ._types import DiagnosticEvent


class Lendsqr:
    """The Lendsqr API client.

    The client reuses one HTTP connection pool, so create it once and share it. Close it with :meth:`close`, or use
    it as a context manager.

    Args:
        api_key: Your secret key. The default is the ``LENDSQR_SECRET_KEY`` environment variable. Use the client
            on a server only, because the key authorizes billed calls against your wallet.
        base_url: The API base URL. The default is ``LENDSQR_BASE_URL``, then ``https://adjutor.lendsqr.com/v2``.
        timeout: The timeout in seconds for the whole request. The default is 30.
        headers: Headers to send on every call.
        request_id_provider: Returns the ``X-Request-ID`` for each call. The default is a random UUID.
        http_client: Your own ``httpx.Client``, for example to use a proxy. The SDK does not close it.
        on_diagnostic: Receives an event for each request, response and transport failure. See
            :data:`~lendsqr.types.DiagnosticEvent`.

    Raises:
        LendsqrConfigError: The key is missing or not a valid header value, the base URL is not valid, or the
            timeout is not a positive number.
    """

    system: sync.SystemModule
    reference: sync.ReferenceModule
    verification: sync.VerificationModule
    credit_bureaus: sync.CreditBureausModule
    decisioning: sync.DecisioningModule
    profile: sync.ProfileModule
    bank_statements: sync.BankStatementsModule
    statement_analysis: sync.StatementAnalysisModule
    sms: sync.SmsModule
    data: sync.DataModule
    customers: sync.CustomersModule
    wallets: sync.WalletsModule
    loans: sync.LoansModule
    direct_debit: sync.DirectDebitModule

    def __init__(
        self,
        *,
        api_key: str | None = None,
        base_url: str | None = None,
        timeout: float = DEFAULT_TIMEOUT,
        headers: Mapping[str, str] | None = None,
        request_id_provider: Callable[[], str] | None = None,
        http_client: httpx.Client | None = None,
        on_diagnostic: Callable[[DiagnosticEvent], None] | None = None,
    ) -> None:
        self._transport = SyncTransport(
            api_key=api_key,
            base_url=base_url,
            timeout=timeout,
            headers=headers,
            request_id_provider=request_id_provider,
            http_client=http_client,
            on_diagnostic=on_diagnostic,
        )
        transport = self._transport
        self.system = sync.SystemModule(transport)
        self.reference = sync.ReferenceModule(transport)
        self.verification = sync.VerificationModule(transport)
        self.credit_bureaus = sync.CreditBureausModule(transport)
        self.decisioning = sync.DecisioningModule(transport)
        self.profile = sync.ProfileModule(transport)
        self.bank_statements = sync.BankStatementsModule(transport)
        self.statement_analysis = sync.StatementAnalysisModule(transport)
        self.sms = sync.SmsModule(transport)
        self.data = sync.DataModule(transport)
        self.customers = sync.CustomersModule(transport)
        self.wallets = sync.WalletsModule(transport)
        self.loans = sync.LoansModule(transport)
        self.direct_debit = sync.DirectDebitModule(transport)

    def close(self) -> None:
        """Closes the HTTP connection pool, unless you passed your own ``http_client``."""
        self._transport.close()

    def __enter__(self) -> Lendsqr:
        return self

    def __exit__(
        self, exc_type: type[BaseException] | None, exc: BaseException | None, traceback: TracebackType | None
    ) -> None:
        self.close()

    def __repr__(self) -> str:
        return f"Lendsqr(base_url={self._transport.base_url!r})"


class AsyncLendsqr:
    """The async Lendsqr API client. It has the same modules and methods as :class:`Lendsqr`, and each method is a
    coroutine.

    Cancelling the task cancels the request. The SDK then raises ``asyncio.CancelledError`` unchanged, and the
    diagnostics hook receives an ``error`` event with reason ``"aborted"``.

    Args:
        api_key: Your secret key. The default is the ``LENDSQR_SECRET_KEY`` environment variable.
        base_url: The API base URL. The default is ``LENDSQR_BASE_URL``, then ``https://adjutor.lendsqr.com/v2``.
        timeout: The timeout in seconds for the whole request. The default is 30.
        headers: Headers to send on every call.
        request_id_provider: Returns the ``X-Request-ID`` for each call. The default is a random UUID.
        http_client: Your own ``httpx.AsyncClient``. The SDK does not close it.
        on_diagnostic: Receives an event for each request, response and transport failure.

    Raises:
        LendsqrConfigError: The key is missing or not a valid header value, the base URL is not valid, or the
            timeout is not a positive number.
    """

    system: aio.AsyncSystemModule
    reference: aio.AsyncReferenceModule
    verification: aio.AsyncVerificationModule
    credit_bureaus: aio.AsyncCreditBureausModule
    decisioning: aio.AsyncDecisioningModule
    profile: aio.AsyncProfileModule
    bank_statements: aio.AsyncBankStatementsModule
    statement_analysis: aio.AsyncStatementAnalysisModule
    sms: aio.AsyncSmsModule
    data: aio.AsyncDataModule
    customers: aio.AsyncCustomersModule
    wallets: aio.AsyncWalletsModule
    loans: aio.AsyncLoansModule
    direct_debit: aio.AsyncDirectDebitModule

    def __init__(
        self,
        *,
        api_key: str | None = None,
        base_url: str | None = None,
        timeout: float = DEFAULT_TIMEOUT,
        headers: Mapping[str, str] | None = None,
        request_id_provider: Callable[[], str] | None = None,
        http_client: httpx.AsyncClient | None = None,
        on_diagnostic: Callable[[DiagnosticEvent], None] | None = None,
    ) -> None:
        self._transport = AsyncTransport(
            api_key=api_key,
            base_url=base_url,
            timeout=timeout,
            headers=headers,
            request_id_provider=request_id_provider,
            http_client=http_client,
            on_diagnostic=on_diagnostic,
        )
        transport = self._transport
        self.system = aio.AsyncSystemModule(transport)
        self.reference = aio.AsyncReferenceModule(transport)
        self.verification = aio.AsyncVerificationModule(transport)
        self.credit_bureaus = aio.AsyncCreditBureausModule(transport)
        self.decisioning = aio.AsyncDecisioningModule(transport)
        self.profile = aio.AsyncProfileModule(transport)
        self.bank_statements = aio.AsyncBankStatementsModule(transport)
        self.statement_analysis = aio.AsyncStatementAnalysisModule(transport)
        self.sms = aio.AsyncSmsModule(transport)
        self.data = aio.AsyncDataModule(transport)
        self.customers = aio.AsyncCustomersModule(transport)
        self.wallets = aio.AsyncWalletsModule(transport)
        self.loans = aio.AsyncLoansModule(transport)
        self.direct_debit = aio.AsyncDirectDebitModule(transport)

    async def close(self) -> None:
        """Closes the HTTP connection pool, unless you passed your own ``http_client``."""
        await self._transport.close()

    async def __aenter__(self) -> AsyncLendsqr:
        return self

    async def __aexit__(
        self, exc_type: type[BaseException] | None, exc: BaseException | None, traceback: TracebackType | None
    ) -> None:
        await self.close()

    def __repr__(self) -> str:
        return f"AsyncLendsqr(base_url={self._transport.base_url!r})"
