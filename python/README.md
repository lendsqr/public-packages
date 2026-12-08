# lendsqr

The official Python library for the Lendsqr API.

The SDK sends the same HTTP requests as the REST API. It adds the API key, request IDs, timeouts and typed errors. It returns response bodies unchanged.

```python
from lendsqr import Lendsqr

# Reads the key from LENDSQR_SECRET_KEY.
with Lendsqr() as lendsqr:
    res = lendsqr.loans.list_products()
    print(res.body["data"])
```

## Installation

```bash
pip install lendsqr
```

The package needs Python 3.11 or later. Its only dependency is `httpx`. It ships type information (`py.typed`), so mypy and Pyright check your calls.

Use the SDK on a server only. Your secret key authorizes billed calls against your organization's wallet, so do not put it in client code.

## Configuration

```python
lendsqr = Lendsqr(
    api_key=os.environ["LENDSQR_SECRET_KEY"],  # default: LENDSQR_SECRET_KEY
    base_url=os.environ["LENDSQR_BASE_URL"],  # default: LENDSQR_BASE_URL, then the production URL
    timeout=30.0,  # default, in seconds, for the whole request
    headers={"X-App-Version": "1.4.0"},  # sent on every call
    request_id_provider=my_trace_id,  # default: a random UUID
    http_client=httpx.Client(proxy=PROXY_URL),  # your own client, which the SDK does not close
    on_diagnostic=logger.debug,  # optional, see Diagnostics
)
```

The constructor raises `LendsqrConfigError` in these cases:

- The key is missing from the arguments and from `LENDSQR_SECRET_KEY`, or it has characters that are not valid in an HTTP header.
- `base_url` is not an http or https URL, or it has a query, a fragment or credentials.
- `timeout` is not a positive number.

The client keeps the key in a private object. `repr()` of the client does not show it, and the client cannot be pickled.

The client keeps one connection pool. Create it once and share it. Close it with `close()`, or use it as a context manager.

The SDK URL-encodes every ID that goes into a path. If an ID is empty, `.` or `..`, the call raises `LendsqrError` before the SDK sends anything.

## Async

`AsyncLendsqr` has the same modules and methods. Each method is a coroutine.

```python
from lendsqr import AsyncLendsqr

async with AsyncLendsqr() as lendsqr:
    res = await lendsqr.loans.list_products()
```

If you cancel the task, the SDK cancels the request and raises `asyncio.CancelledError` unchanged.

## Modules

| Module | Covers | Countries |
| --- | --- | --- |
| `customers` | Customers, bank accounts, cards, logs | All. `create` and `get_or_create` need a BVN, so they work in Nigeria only. |
| `loans` | Products, offers, booking, approval, repayment, termination | All. `score_customer` works in Nigeria only. |
| `decisioning` | Decision models and scoring | All |
| `statement_analysis` | Statement upload and analysis | All |
| `data` | Your lending records (`/data/*`) | All |
| `wallets` | Customer wallets and wallet transactions | All |
| `profile` | Wallet, pricing, audit log | All |
| `system` | API status | All |
| `reference` | Banks, states, LGAs | All. `list_banks` lists Nigerian banks. |
| `verification` | Bank accounts, BVN (with consent and OTP), NIN, selfie match, Karma, ecosystem | Nigeria. `get_karma` works in all countries. |
| `credit_bureaus` | Credit Registry, CRC, FirstCentral | Nigeria |
| `bank_statements` | Statements requested from the customer's bank | Nigeria |
| `sms` | Accounts and transactions from SMS alerts | Nigeria |
| `direct_debit` | Mandates, debits, mandate banks, balance lookup | Nigeria |

The method names are the Node names in snake_case. For example, `verification.getBvn` in Node is `verification.get_bvn` in Python. [docs/support-matrix.md](../docs/support-matrix.md) lists each method with the route it calls.

Methods take the request fields as keyword arguments, with the same snake_case names as the REST API:

```python
lendsqr.verification.resolve_bank_account(account_number="0123456789", bank_code="058")
```

`lendsqr.types` has a `TypedDict` for the fields of each method, so your editor and type checker know them. The keywords `request_id`, `timeout` and `headers` are call options, not request fields. See [Retries, timeouts and request IDs](#retries-timeouts-and-request-ids). `statement_analysis.submit` takes `reference` for the `request_id` field of its body.

## Responses

Each method returns a `LendsqrResponse`:

```python
res = lendsqr.verification.get_bvn(bvn)

res.body  # the JSON body: {"status", "message", "data", "meta"}
res.status  # 200
res.headers  # response headers, with lower-case names
res.request_id  # X-Request-ID
res.trace_id  # X-Trace-ID, or None
res.rate_limit  # RateLimitInfo(limit, remaining, reset, retry_after)
```

Billed calls on static routes also have `meta.cost` and `meta.currency` in the body.

## Errors

All errors extend `LendsqrError`.

| Error | Raised when | Fields |
| --- | --- | --- |
| `LendsqrApiError` | The API returns a status outside 2xx | `status`, `body`, `headers`, `request_id`, `trace_id`, `rate_limit`, `method`, `route` |
| `LendsqrRateLimitError` | The API returns 429. Extends `LendsqrApiError`. | `rate_limit.retry_after`, in seconds |
| `LendsqrTransportError` | No response arrives | `reason` (`"network"` or `"timeout"`), `request_id`, `__cause__` |
| `LendsqrConfigError` | A client option or a per-call `timeout` is not valid | |

```python
from lendsqr import LendsqrApiError, LendsqrRateLimitError, LendsqrTransportError

try:
    lendsqr.loans.repay(loan_id, amount=50000)
except LendsqrRateLimitError as error:
    schedule_later(error.rate_limit.retry_after)
except LendsqrApiError as error:
    print(error.status, error, error.body, error.request_id)
except LendsqrTransportError as error:
    if error.reason == "timeout":
        ...  # The API can still complete the repayment. Look it up before you try again.
```

If the response body has a `message`, `str(error)` is that value. The SDK does not interpret status codes.

## Retries, timeouts and request IDs

The SDK does not retry. Many API calls are billed or move money, so a repeated call can charge twice or act twice.

- After a 4xx response, fix the cause, or wait for `retry_after` on a 429.
- After a timeout or network error on a read, you can call again.
- After a timeout or network error on a write, the API can still complete the write. Look up its state first, for example with `loans.get_customer_loan`.

Every method takes these keyword arguments:

```python
lendsqr.credit_bureaus.get_crc(bvn, timeout=60.0, request_id="order-1234", headers={"X-Tenant": "lagos"})
```

The timeout covers the whole request, including the time to read the body. The API keeps only request IDs that match `^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$` and replaces other IDs. `res.request_id` is always the ID that the API used. If you report a problem to Lendsqr support, include this ID.

A request ID is not an idempotency key. Sending the same ID again does not make a repeated write safe.

## Diagnostics

The SDK does not log. To receive events, pass `on_diagnostic`. Each event is a dictionary:

- `request`: method, route template, request ID, headers
- `response`: status, duration
- `error`: transport failure reason, duration

Events carry the route template, for example `/verification/bvn/:bvn`, and not the URL. IDs in the path, such as a BVN, and query values never reach the hook. The SDK redacts each header whose name contains `authorization`, `cookie`, `token`, `secret`, `api-key` or `password`. Events do not include request or response bodies. If the hook raises, the SDK ignores the error.

Response bodies contain BVNs, phone numbers and account numbers. If you log bodies, treat the logs as personal data.

## Examples

The examples use invented people. John Doe is the customer for calls that work in every country. Ado John Sule, in Nigeria, is the customer for calls that work only in Nigeria. Never put a real identity number, phone number or account number in code, tests or docs.

### Customers and loans

```python
onboarded = lendsqr.customers.onboard(
    first_name="John",
    last_name="Doe",
    phone_number="+12025550123",
    email="john.doe@example.com",
    dob="1990-01-31",
    address="1 Main Street, Springfield",
)

products = lendsqr.loans.list_products()

booked = lendsqr.loans.book(
    user_id=customer_id,
    product_id=product_id,
    requested_amount=50000,
    proposed_tenor=3,
    proposed_tenor_period="months",
)

lendsqr.loans.approve(loan_id)
lendsqr.loans.repay(loan_id, amount=50000)
```

### Statement analysis

```python
with open("statement.pdf", "rb") as statement:
    res = lendsqr.statement_analysis.submit(files=[{"data": statement, "filename": "statement.pdf"}])
```

### Nigeria only

These calls use a BVN or a Nigerian bank account. See the [Nigeria guide](../docs/countries/nigeria.md).

```python
# The API sends an OTP to the phone number or email linked to the BVN.
lendsqr.verification.start_bvn_consent(bvn, contact="+2348012345678")

# Submit the OTP from the customer. The limit is 5 attempts in 15 minutes.
res = lendsqr.verification.complete_bvn_consent(bvn, otp=otp)

report = lendsqr.credit_bureaus.get_credit_registry(bvn)
```

### Lending data

```python
res = lendsqr.data.fetch("/loans", status="active", orderby="created_on", orderdir="desc", limit=100)
res.body["meta"]["total_pages"]

# Definitions that exist only for your organization:
lendsqr.data.fetch_custom("/remita/loan-products")
```

## Known limitations

The Python SDK has the same limitations as the Node SDK. See [Known limitations](../node/README.md#known-limitations).

## Development

See [CONTRIBUTING.md](../CONTRIBUTING.md). The package follows [semantic versioning](https://semver.org).
