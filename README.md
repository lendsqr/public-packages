# @lendsqr/adjutor-sdk

The official TypeScript and JavaScript client for the Lendsqr Adjutor API.

The SDK sends the same HTTP requests you would send yourself. It doesn't replace the REST API. It takes care of:

- the bearer API key
- request and trace IDs
- timeouts and cancellation
- error handling

Response bodies come back exactly as Adjutor sent them.

```ts
import { AdjutorClient } from '@lendsqr/adjutor-sdk';

const adjutor = new AdjutorClient({ apiKey: process.env.ADJUTOR_SECRET_KEY! });

const { body } = await adjutor.verification.resolveBankAccount({ account_number: '0123456789', bank_code: '058' });
console.log(body.data);
```

## Installation

```bash
npm install @lendsqr/adjutor-sdk
```

The package is published to GitHub Packages under the `@lendsqr` scope. Add this line to your project's `.npmrc`:

```
@lendsqr:registry=https://npm.pkg.github.com
```

**Requirements**

- Node.js 20 or later, or any runtime with global `fetch`, `FormData` and `crypto.randomUUID`.
- TypeScript 5.0 or later, if you use TypeScript.
- Both `import` (ESM) and `require` (CommonJS) work, and type declarations are included for each.

The SDK has no runtime dependencies.

> Your API secret key authorizes billable calls against your organisation's wallet. Use the SDK on a server only. Never use it in browser or mobile code.

## Configuration

```ts
const adjutor = new AdjutorClient({
  apiKey: process.env.ADJUTOR_SECRET_KEY!, // required
  baseUrl: 'https://adjutor.lendsqr.com/v2', // default
  timeoutMs: 30_000,                         // default; covers the whole request
  headers: { 'X-App-Version': '1.4.0' },     // sent on every call
  requestIdProvider: () => myTraceId(),      // default: crypto.randomUUID()
  fetch: customFetch,                        // e.g. to route through a proxy
  onDiagnostic: event => logger.debug(event) // opt-in, redacted; see Diagnostics
});
```

The constructor throws `AdjutorConfigError` in these cases:

- The key is missing, or contains characters that aren't allowed in an HTTP header.
- `baseUrl` isn't an http(s) URL, or includes a query, hash or credentials.
- `timeoutMs` isn't between 1 and 2,147,483,647 ms.

The API key is kept in a true private field, so logging or serialising the client never reveals it.

An ID or data path that is empty, `.` or `..` throws `AdjutorError` before anything is sent. Every other value is URL-encoded, so a caller-supplied ID can't redirect a call to a different endpoint.

If your Adjutor app isn't live yet, Adjutor answers most calls with stored mock responses instead of calling providers. Don't build against mock responses:

- They don't follow the SDK's response types. If no mock exists for a route, the response is `{}` with HTTP 200.
- They skip the upstream request validation, so a body that succeeds in test mode can still fail with 400 once you're live.
- `data.*` calls aren't mocked. They always return real data.

## Making calls

Methods are grouped by product area:

| Module | Covers |
| --- | --- |
| `system` | API health |
| `reference` | Banks, states, LGAs |
| `verification` | Bank accounts, BVN (including consent and OTP flows), NIN, selfie match, Karma, ecosystem |
| `creditBureaus` | Credit Registry, CRC, FirstCentral |
| `decisioning` | Decision models and scoring |
| `profile` | Your Adjutor wallet, pricing, audit log |
| `bankStatements` | My Bank Statement (MBS) request and retrieval |
| `statementAnalysis` | Statement upload and analysis results |
| `sms` | SMS-derived accounts and transactions |
| `data` | Notitia data definitions (`/data/*`) |
| `customers` | Customers, their bank accounts, cards and logs |
| `wallets` | Customer wallets and wallet transactions |
| `loans` | Products, scoring, offers, booking, approval, repayment, termination |
| `directDebit` | Mandates, debits, mandate banks, balance lookup |

[docs/support-matrix.md](docs/support-matrix.md) lists every method next to the REST route it calls.

Every method resolves to the full response:

```ts
const res = await adjutor.verification.getBvn('22212345678');

res.body;      // the unchanged JSON body: { status, message, data, meta? }
res.status;    // 200
res.headers;   // all response headers, lower-cased
res.requestId; // X-Request-ID
res.traceId;   // X-Trace-ID
res.rateLimit; // { limit, remaining, reset, retryAfter } when Adjutor sends them
```

Most operations return the standard Adjutor envelope, typed as `AdjutorEnvelope<TData>`. Billable static routes (verification, bureaus and so on) also carry `meta.cost` and `meta.currency` for live apps.

Where Adjutor applies a configured response schema, `data` is typed field by field. Every field is optional, because Adjutor omits any field the upstream didn't return. That covers customers, bank accounts, cards, wallets, wallet transactions and a single customer loan. Everywhere else, `data` is typed `unknown`. Provider payloads vary by provider and by your organisation's configuration, and the SDK won't promise fields that Adjutor doesn't guarantee. Narrow `data` yourself, or validate it with your own schema.

`data.fetch` is the exception, because Notitia uses a different envelope: `{ success, data: rows[], meta: { page, limit, total, total_pages } }`.

Request bodies are typed from Adjutor's own validation, using the same snake_case field names as the REST API. Adjutor rejects unknown fields on most endpoints, so the types reject them too.

## Errors

Every error the SDK throws extends `AdjutorError`. `instanceof` also works across the ESM and CommonJS builds, for example when a CommonJS dependency throws and your ESM code catches.

| Error | When | Key fields |
| --- | --- | --- |
| `AdjutorApiError` | Adjutor answered with a non-2xx status | `status`, `body` (unchanged), `headers`, `requestId`, `traceId`, `rateLimit`, `method`, `path` |
| `AdjutorRateLimitError` | HTTP 429 (a subclass of `AdjutorApiError`) | `rateLimit.retryAfter` (seconds) |
| `AdjutorTransportError` | No response was received | `reason` (`'network'`, `'timeout'` or `'aborted'`), `requestId`, `cause` |
| `AdjutorConfigError` | Invalid client options or per-call `timeoutMs` | |

```ts
import { AdjutorApiError, AdjutorRateLimitError, AdjutorTransportError } from '@lendsqr/adjutor-sdk';

try {
  await adjutor.loans.repay(loanId, { amount: 5000 });
} catch (error) {
  if (error instanceof AdjutorRateLimitError) {
    scheduleLater(error.rateLimit.retryAfter);
  } else if (error instanceof AdjutorApiError) {
    // Adjutor's own message and body: validation (400), auth (401/403),
    // insufficient wallet balance, not found (404), provider failures...
    console.error(error.status, error.message, error.body, error.requestId);
  } else if (error instanceof AdjutorTransportError && error.reason === 'timeout') {
    // The repayment may have gone through. Check before trying again.
  }
}
```

`error.message` is Adjutor's `message` when the body has one. The SDK doesn't map statuses to business meanings. Read `error.status` and `error.body` the way you would for a raw HTTP call.

Note that a "not found" result from `verification.getKarma` is HTTP 404, so it throws `AdjutorApiError` with `status === 404`.

## Retries, timeouts and request IDs

**The SDK never retries automatically.** Many Adjutor calls are billed or move money, including verifications, bureau reports, debits, repayments and loan bookings. Repeating one can charge you twice or act twice.

When a call fails:

- **4xx responses, including 402 and 429.** Fix the cause, or wait for `retryAfter`, then make a new call.
- **Timeouts and network errors on reads.** It's generally safe to call again.
- **Timeouts and network errors on writes.** The operation may have completed. Look up its state (for example, `loans.getCustomerLoan`) before calling again.

**Timeouts.** Set a default with `timeoutMs`, override it per call with `{ timeoutMs }`, and cancel a call with `{ signal }`:

```ts
const controller = new AbortController();
const pending = adjutor.creditBureaus.getCrc(bvn, { signal: controller.signal, timeoutMs: 60_000 });
```

**Request IDs.** Every call sends `X-Request-ID`. Pass `{ requestId }` to use your own trace ID; otherwise the SDK generates one. Adjutor echoes it back as `X-Request-ID` and `X-Trace-ID`, and the SDK exposes both on responses and errors. Quote them to Lendsqr support.

A request ID is for tracing only. **It is not an idempotency key**: reusing one does not make a repeated write safe.

## Diagnostics

The SDK logs nothing on its own. Pass `onDiagnostic` to receive these events:

- `request`: method, URL, request ID, headers
- `response`: status and duration
- `error`: transport failure reason and duration

Header names are lower-cased. Any header whose name contains `authorization`, `cookie`, `token`, `secret`, `api-key` or `password` is redacted. Events never include request or response bodies. If your hook throws, the SDK ignores the error, so a failing logger can't make a successful payment look like a failure. If you log bodies yourself, remember that they contain BVNs, phone numbers, account numbers and other personal data.

## Examples

### Consent-based BVN verification (OTP)

```ts
// Step 1: Adjutor sends an OTP to the BVN holder's phone number or email.
await adjutor.verification.startBvnConsent(bvn, { contact: '08012345678' });

// Step 2: submit the OTP the customer gives you. Limited to 5 attempts per 15 minutes.
const { body } = await adjutor.verification.completeBvnConsent(bvn, { otp });
```

The flow for accounts linked to a BVN works the same way, using `startBvnAccountsConsent` and then `completeBvnAccountsConsent`.

### Credit check and decisioning

```ts
const report = await adjutor.creditBureaus.getCreditRegistry(bvn);

const { body: models } = await adjutor.decisioning.listModels();
const { body: settings } = await adjutor.decisioning.getModelSettings(modelId); // the inputs this model expects
const { body: decision } = await adjutor.decisioning.scoreWithModel(modelId, { bvn, amount: 50000 });
```

### Customer management

```ts
const { body: created } = await adjutor.customers.create({
  bvn, bvn_phone_number: '08012345678', phone_number: '+2348012345678',
  dob: '1990-01-31', email: 'ada@example.com',
  account_number: '0123456789', bank_code: '058',
  city: 'Yaba', address: '1 Herbert Macaulay Way'
});

await adjutor.customers.addBankAccount(customerId, { account_number: '9876543210', bank_code: '044' });
const { body: loans } = await adjutor.loans.listForCustomer(customerId);
```

### Direct debit

```ts
const { body: mandate } = await adjutor.directDebit.createMandate({
  user_id: customerId, account_number: '0123456789', bank_code: '058',
  amount: 25000, start_date: '2026-12-01', provider: 'lendsqr'
});

await adjutor.directDebit.debitMandate(mandateId, { amount: 25000, comments: 'December repayment' });
```

### Notitia data

`data.fetch` knows the global data paths and which filter and sort columns each one accepts. TypeScript flags a path or column that isn't in the catalogue.

```ts
const { body } = await adjutor.data.fetch<'/loans', { id: number; amount: number }>('/loans', {
  status: 'active',
  orderby: 'created_on',
  orderdir: 'desc',
  page: 1,
  limit: 100
});
body.meta.total_pages;

// Definitions published only to your organisation:
await adjutor.data.fetchCustom('/remita/loan-products');
```

## Migrating from raw HTTP

| Before | After |
| --- | --- |
| `fetch(BASE + '/verification/bvn/' + bvn, { headers: { Authorization: 'Bearer ' + key } })` | `adjutor.verification.getBvn(bvn)` |
| `await res.json()` | `res.body` (identical content) |
| `res.status`, `res.headers.get('x-request-id')` | `res.status`, `res.requestId` |
| `if (!res.ok) …` | `catch (e) { if (e instanceof AdjutorApiError) … }` |
| Your own timeout or `AbortController` | `timeoutMs` and `signal` options |

Paths, request bodies, response bodies and status codes don't change, so you can migrate one call at a time.

Legacy aliases such as `/misc/banks`, `/creditbureaus/cr/:bvn` and `/loans/products` are still available as `*Legacy` methods. These are marked `@deprecated` in favour of the canonical route.

## Known limitations

- **Wallet transfer is not available.** `POST /customers/:id/wallets/:walletId/transactions` isn't exposed while its upstream contract is unverified.
- **Removed endpoints.** `POST /loans/initialize` and `POST /payments/initialize` return HTTP 410, so they have no methods.
- **No filtering or pagination on most dynamic lists.** Adjutor doesn't forward query parameters on the customer, loan, card, bank-account and mandate lists, so the SDK doesn't offer options that would be silently ignored. `wallets.listTransactions`, `profile.listAudit` and `data.fetch` do take paging options.
- **Untyped response data.** Provider-backed payloads (verification, bureaus, decisioning, statements, mandates and loan writes) are typed `unknown` until their response contracts are published.
- **Customer list.** `customers.list()` returns the first page only, with no page info.
- **Wallet transactions.** `wallets.listTransactions()` returns all of the customer's wallet transactions, whichever wallet ID you pass. Filter on `wallet_id` yourself.
- **Notitia catalogue.** `data.fetch` covers the global definitions listed in the support matrix. Definitions published only to your organisation go through `data.fetchCustom`. A path with no definition returns HTTP 404. A Notitia database or configuration failure also returns 404, so a 404 on a path that normally works is worth retrying later.
- **Webhooks.** Some writes, such as creating a customer, booking or repaying a loan, or debiting a mandate, trigger webhooks if your app has a webhook URL. Adjutor sends the webhook whether or not the write succeeded, so check the event's status rather than treating every webhook as a completed write. The SDK has no webhook helpers, and makes no promises about webhook signing or delivery retries.

## Development

```bash
npm install
npm run check          # type-check, tests, build, publint, packed-consumer checks
npm run pack:local     # writes the installable tarball to .pack/
npm run smoke          # live calls against a running Adjutor gateway; see TESTING.md
```

See [CHANGELOG.md](CHANGELOG.md) for release notes. The SDK follows [semantic versioning](https://semver.org): removing or renaming a method, or narrowing a type, is a major change.
