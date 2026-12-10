# lendsqr

The official Node.js and TypeScript library for the Lendsqr API.

The SDK sends the same HTTP requests as the REST API. It adds the API key, request IDs, timeouts and typed errors. It returns response bodies unchanged.

```ts
import { Lendsqr } from 'lendsqr';

// Reads the key from LENDSQR_SECRET_KEY.
const lendsqr = new Lendsqr();

const { body } = await lendsqr.loans.listProducts();
console.log(body.data);
```

## Installation

```bash
npm install lendsqr
```

Requirements:

- Node.js 20 or later, or another runtime with global `fetch`, `FormData` and `crypto.randomUUID`
- For TypeScript projects, TypeScript 5.0 or later

The package has ESM and CommonJS builds, each with type declarations. It has no runtime dependencies.

Use the SDK on a server only. Your secret key authorizes billed calls against your organization's wallet, so do not put it in browser or mobile code.

## Configuration

```ts
const lendsqr = new Lendsqr({
  apiKey: process.env.LENDSQR_SECRET_KEY,   // default: LENDSQR_SECRET_KEY
  baseUrl: process.env.LENDSQR_BASE_URL, // default: LENDSQR_BASE_URL, then the production URL
  timeoutMs: 30_000,                         // default, for the whole request
  headers: { 'X-App-Version': '1.4.0' },     // sent on every call
  requestIdProvider: () => myTraceId(),      // default: crypto.randomUUID()
  fetch: customFetch,                        // for example, to use a proxy
  onDiagnostic: event => logger.debug(event) // optional, see Diagnostics
});
```

The constructor throws `LendsqrConfigError` in these cases:

- The key is missing from the options and from `LENDSQR_SECRET_KEY`, or it has characters that are not valid in an HTTP header.
- `baseUrl` is not an http or https URL, or it has a query, a hash or credentials.
- `timeoutMs` is not between 1 and 2,147,483,647.

The client keeps the key in a private field. Logging or serializing the client does not show it.

The SDK URL-encodes every ID that goes into a path. If an ID is empty, `.` or `..`, the call fails with `LendsqrError` before the SDK sends anything.

## Modules

| Module | Covers | Countries |
| --- | --- | --- |
| `customers` | Customers, bank accounts, cards, logs | All. `create` and `getOrCreate` need a BVN, so they work in Nigeria only. |
| `loans` | Products, offers, booking, approval, repayment, termination | All. `scoreCustomer` works in Nigeria only. |
| `decisioning` | Decision models and scoring | All |
| `statementAnalysis` | Statement upload and analysis | All |
| `data` | Your lending records (`/data/*`) | All |
| `wallets` | Customer wallets and wallet transactions | All |
| `profile` | Wallet, pricing, audit log | All |
| `system` | API status | All |
| `reference` | Banks, states, LGAs | All. `listBanks` lists Nigerian banks. |
| `verification` | Bank accounts, BVN (with consent and OTP), NIN, selfie match, Karma, ecosystem | Nigeria. `getKarma` works in all countries. |
| `creditBureaus` | Credit Registry, CRC, FirstCentral | Nigeria |
| `bankStatements` | Statements requested from the customer's bank | Nigeria |
| `sms` | Accounts and transactions from SMS alerts | Nigeria |
| `directDebit` | Mandates, debits, mandate banks, balance lookup | Nigeria |

[docs/support-matrix.md](../docs/support-matrix.md) lists each method with the route it calls.

## Responses

Each method returns the full response:

```ts
const res = await lendsqr.verification.getBvn(bvn);

res.body;      // the JSON body: { status, message, data, meta? }
res.status;    // 200
res.headers;   // response headers, with lower-case names
res.requestId; // X-Request-ID
res.traceId;   // X-Trace-ID
res.rateLimit; // { limit, remaining, reset, retryAfter }, when the API sends them
```

Most bodies use the standard Lendsqr API envelope, `LendsqrEnvelope<TData>`. Billed calls on static routes also have `meta.cost` and `meta.currency`.

`data` has field types for customers, bank accounts, cards, wallets, wallet transactions and a single loan. These are the routes where the API applies a response schema. All fields are optional, because the API leaves out fields that the upstream did not return. On other routes, `data` is `unknown`, because the shape depends on the provider and on your organization's configuration.

`data.fetch` uses the data envelope: `{ success, data, meta: { page, limit, total, total_pages } }`.

Request bodies use the same snake_case field names as the REST API. The types come from the API's request validation.

## Errors

All errors extend `LendsqrError`. `instanceof` works across the ESM and CommonJS builds.

| Error | Thrown when | Fields |
| --- | --- | --- |
| `LendsqrApiError` | The API returns a status outside 2xx | `status`, `body`, `headers`, `requestId`, `traceId`, `rateLimit`, `method`, `route` |
| `LendsqrRateLimitError` | The API returns 429. Extends `LendsqrApiError`. | `rateLimit.retryAfter`, in seconds |
| `LendsqrTransportError` | No response arrives | `reason` (`network`, `timeout` or `aborted`), `requestId`, `cause` |
| `LendsqrConfigError` | A client option or a per-call `timeoutMs` is not valid | |

```ts
import { LendsqrApiError, LendsqrRateLimitError, LendsqrTransportError } from 'lendsqr';

try {
  await lendsqr.loans.repay(loanId, { amount: 50000 });
} catch (error) {
  if (error instanceof LendsqrRateLimitError) {
    scheduleLater(error.rateLimit.retryAfter);
  } else if (error instanceof LendsqrApiError) {
    console.error(error.status, error.message, error.body, error.requestId);
  } else if (error instanceof LendsqrTransportError && error.reason === 'timeout') {
    // The API can still complete the repayment. Look it up before you try again.
  }
}
```

If the response body has a `message`, `error.message` is that value. The SDK does not interpret status codes.

## Retries, timeouts and request IDs

The SDK does not retry. Many API calls are billed or move money, so a repeated call can charge twice or act twice.

- After a 4xx response, fix the cause, or wait for `retryAfter` on a 429.
- After a timeout or network error on a read, you can call again.
- After a timeout or network error on a write, the API can still complete the write. Look up its state first, for example with `loans.getCustomerLoan`.

Set a default timeout with `timeoutMs`. To change it for one call, pass `{ timeoutMs }`. To cancel a call, pass `{ signal }`:

```ts
const controller = new AbortController();
const pending = lendsqr.creditBureaus.getCrc(bvn, { signal: controller.signal, timeoutMs: 60_000 });
```

Each call sends `X-Request-ID`. To use your own ID, pass `{ requestId }`. The API keeps only IDs that match `^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$` and replaces other IDs. `res.requestId` is always the ID that the API used. If you report a problem to Lendsqr support, include this ID.

A request ID is not an idempotency key. Sending the same ID again does not make a repeated write safe.

## Diagnostics

The SDK does not log. To receive events, pass `onDiagnostic`:

- `request`: method, route template, request ID, headers
- `response`: status, duration
- `error`: transport failure reason, duration

Events carry the route template, for example `/verification/bvn/:bvn`, and not the URL. IDs in the path, such as a BVN, and query values never reach the hook. Header names are lower case. The SDK redacts each header whose name contains `authorization`, `cookie`, `token`, `secret`, `api-key` or `password`. Events do not include request or response bodies. If the hook throws, the SDK ignores the error.

Response bodies contain BVNs, phone numbers and account numbers. If you log bodies, treat the logs as personal data.

## Examples

The examples use invented people. John Doe is the customer for calls that work in every country. Ado John Sule, in Nigeria, is the customer for calls that work only in Nigeria. Never put a real identity number, phone number or account number in code, tests or docs.

### Customers and loans

```ts
const { body: onboarded } = await lendsqr.customers.onboard({
  first_name: 'John', last_name: 'Doe',
  phone_number: '+12025550123', email: 'john.doe@example.com',
  dob: '1990-01-31', address: '1 Main Street, Springfield'
});

const { body: products } = await lendsqr.loans.listProducts();

const { body: booked } = await lendsqr.loans.book({
  user_id: customerId, product_id: productId,
  requested_amount: 50000, proposed_tenor: 3, proposed_tenor_period: 'months'
});

await lendsqr.loans.approve(loanId);
await lendsqr.loans.repay(loanId, { amount: 50000 });
```

`customers.onboard` checks your organization's onboarding rules. Depending on those rules, it can require `gender`, `photo_url`, `pin` or `bvn`. It reports one missing field per response.

### Decisioning

```ts
const { body: models } = await lendsqr.decisioning.listModels();
const { body: settings } = await lendsqr.decisioning.getModelSettings(modelId);
const { body: decision } = await lendsqr.decisioning.scoreWithModel(modelId, { user_id: customerId, amount: 50000 });
```

The decision model defines the body of `scoreWithModel`. `getModelSettings` lists the fields that the model needs, and the SDK sends them unchanged.

### Statement analysis

```ts
import { openAsBlob } from 'node:fs';

const { body } = await lendsqr.statementAnalysis.submit({
  files: [{ data: await openAsBlob('statement.pdf'), filename: 'statement.pdf' }]
});
```

### Nigeria only

These calls use a BVN or a Nigerian bank account. See the [Nigeria guide](../docs/countries/nigeria.md).

```ts
// The API sends an OTP to the phone number or email linked to the BVN.
await lendsqr.verification.startBvnConsent(bvn, { contact: '+2348012345678' });

// Submit the OTP from the customer. The limit is 5 attempts in 15 minutes.
const { body: identity } = await lendsqr.verification.completeBvnConsent(bvn, { otp });

const { body: report } = await lendsqr.creditBureaus.getCreditRegistry(bvn);

const { body: mandate } = await lendsqr.directDebit.createMandate({
  user_id: customerId, account_number: '0123456789', bank_code: '058',
  amount: 25000, start_date: '2026-12-01', provider: 'lendsqr'
});
await lendsqr.directDebit.debitMandate(mandateId, { amount: 25000, comments: 'December repayment' });
```

`startBvnAccountsConsent` and `completeBvnAccountsConsent` work the same way for the accounts linked to a BVN.

### Lending data

`data.fetch` knows the global data paths and the filter and sort columns of each path. TypeScript rejects other paths and columns.

```ts
const { body } = await lendsqr.data.fetch<'/loans', { id: number; amount: number }>('/loans', {
  status: 'active',
  orderby: 'created_on',
  orderdir: 'desc',
  page: 1,
  limit: 100
});
body.meta.total_pages;

// Definitions that exist only for your organization:
await lendsqr.data.fetchCustom('/remita/loan-products');
```

## Migrating from raw HTTP

| Raw HTTP | SDK |
| --- | --- |
| `fetch(BASE + '/verification/bvn/' + bvn, { headers: { Authorization: 'Bearer ' + key } })` | `lendsqr.verification.getBvn(bvn)` |
| `await res.json()` | `res.body` |
| `res.headers.get('x-request-id')` | `res.requestId` |
| `if (!res.ok) …` | `catch (e) { if (e instanceof LendsqrApiError) … }` |
| Your own timeout | `timeoutMs` and `signal` |

Paths, bodies and status codes do not change, so you can move one call at a time.

Legacy routes such as `/misc/banks`, `/creditbureaus/cr/:bvn` and `/loans/products` have `*Legacy` methods. These methods are deprecated.

## Known limitations

- The SDK has no method for wallet transfer (`POST /customers/:id/wallets/:walletId/transactions`). The upstream route uses the customer ID as the wallet ID.
- `POST /loans/initialize` and `POST /payments/initialize` return HTTP 410, so they have no methods.
- Most dynamic lists do not take filter or page options, because the API does not forward them. `wallets.listTransactions`, `profile.listAudit` and `data.fetch` take page options.
- `customers.list()` returns the first page only. In production its response has no page information.
- `wallets.listTransactions()` returns all of the customer's wallet transactions, for any wallet ID. Filter on `wallet_id` yourself.
- A data path with no definition returns 404. A data service error also returns 404.
- If an identity is not on Karma, `verification.getKarma` throws `LendsqrApiError` with status 404. The body still has `status: "success"`, so use `error.status`.
- If the ID for `loans.getCustomerLoan` belongs to a failed or abandoned loan request, the API returns only the fields that the request shares with a loan.
- If your app has a webhook URL, some writes send a webhook. The API sends it whether the write succeeded or failed, so check the status in the event.
- If your app is not live, the API in production returns stored mock responses. Mock responses do not follow the SDK types, and a route with no mock returns `{}`.

## Development

See [CONTRIBUTING.md](../CONTRIBUTING.md). The package follows [semantic versioning](https://semver.org).
