# @lendsqr/lendsqr-sdk

TypeScript and JavaScript client for the Lendsqr Adjutor API.

The SDK sends the same HTTP requests as the REST API. It adds the API key, request IDs, timeouts and typed errors. It returns response bodies unchanged.

```ts
import { LendsqrClient } from '@lendsqr/lendsqr-sdk';

const lendsqr = new LendsqrClient({ apiKey: process.env.ADJUTOR_SECRET_KEY! });

const { body } = await lendsqr.verification.resolveBankAccount({ account_number: '0123456789', bank_code: '058' });
console.log(body.data);
```

## Installation

The package is on GitHub Packages, and only members of the `lendsqr` GitHub organization can install it. Create a GitHub personal access token with the `read:packages` scope. Then add these lines to the `.npmrc` file in your project or in your home directory:

```
@lendsqr:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
```

Set `GITHUB_TOKEN` to your token, then install the package:

```bash
npm install @lendsqr/lendsqr-sdk
```

Requirements:

- Node.js 20 or later, or another runtime with global `fetch`, `FormData` and `crypto.randomUUID`
- For TypeScript projects, TypeScript 5.0 or later

The package has ESM and CommonJS builds, each with type declarations. It has no runtime dependencies.

Use the SDK on a server only. Your secret key authorizes billed calls against your organization's wallet, so do not put it in browser or mobile code.

## Configuration

```ts
const lendsqr = new LendsqrClient({
  apiKey: process.env.ADJUTOR_SECRET_KEY!,  // required
  baseUrl: 'https://adjutor.lendsqr.com/v2', // default
  timeoutMs: 30_000,                         // default, for the whole request
  headers: { 'X-App-Version': '1.4.0' },     // sent on every call
  requestIdProvider: () => myTraceId(),      // default: crypto.randomUUID()
  fetch: customFetch,                        // for example, to use a proxy
  onDiagnostic: event => logger.debug(event) // optional, see Diagnostics
});
```

The constructor throws `LendsqrConfigError` in these cases:

- The key is missing, or it has characters that are not valid in an HTTP header.
- `baseUrl` is not an http or https URL, or it has a query, a hash or credentials.
- `timeoutMs` is not between 1 and 2,147,483,647.

The client keeps the key in a private field. Logging or serializing the client does not show it.

The SDK URL-encodes every ID that goes into a path. If an ID is empty, `.` or `..`, the call fails with `LendsqrError` before the SDK sends anything.

## Modules

| Module | Covers |
| --- | --- |
| `system` | API status |
| `reference` | Banks, states, LGAs |
| `verification` | Bank accounts, BVN (with consent and OTP), NIN, selfie match, Karma, ecosystem |
| `creditBureaus` | Credit Registry, CRC, FirstCentral |
| `decisioning` | Decision models and scoring |
| `profile` | Adjutor wallet, pricing, audit log |
| `bankStatements` | My Bank Statement (MBS) requests |
| `statementAnalysis` | Statement upload and analysis |
| `sms` | SMS-derived accounts and transactions |
| `data` | Notitia data (`/data/*`) |
| `customers` | Customers, bank accounts, cards, logs |
| `wallets` | Customer wallets and wallet transactions |
| `loans` | Products, scoring, offers, booking, approval, repayment, termination |
| `directDebit` | Mandates, debits, mandate banks, balance lookup |

[docs/support-matrix.md](docs/support-matrix.md) lists each method with the route it calls.

## Responses

Each method returns the full response:

```ts
const res = await lendsqr.verification.getBvn('22212345678');

res.body;      // the JSON body: { status, message, data, meta? }
res.status;    // 200
res.headers;   // response headers, with lower-case names
res.requestId; // X-Request-ID
res.traceId;   // X-Trace-ID
res.rateLimit; // { limit, remaining, reset, retryAfter }, when Adjutor sends them
```

Most bodies use the standard Adjutor envelope, `LendsqrEnvelope<TData>`. Billed calls on static routes also have `meta.cost` and `meta.currency`.

`data` has field types for customers, bank accounts, cards, wallets, wallet transactions and a single loan. These are the routes where Adjutor applies a response schema. All fields are optional, because Adjutor leaves out fields that the upstream did not return. On other routes, `data` is `unknown`, because the shape depends on the provider and on your organization's configuration.

`data.fetch` uses the Notitia envelope: `{ success, data, meta: { page, limit, total, total_pages } }`.

Request bodies use the same snake_case field names as the REST API. The types come from Adjutor's request validation.

## Errors

All errors extend `LendsqrError`. `instanceof` works across the ESM and CommonJS builds.

| Error | Thrown when | Fields |
| --- | --- | --- |
| `LendsqrApiError` | Adjutor returns a status outside 2xx | `status`, `body`, `headers`, `requestId`, `traceId`, `rateLimit`, `method`, `path` |
| `LendsqrRateLimitError` | Adjutor returns 429. Extends `LendsqrApiError`. | `rateLimit.retryAfter`, in seconds |
| `LendsqrTransportError` | No response arrives | `reason` (`network`, `timeout` or `aborted`), `requestId`, `cause` |
| `LendsqrConfigError` | A client option or a per-call `timeoutMs` is not valid | |

```ts
import { LendsqrApiError, LendsqrRateLimitError, LendsqrTransportError } from '@lendsqr/lendsqr-sdk';

try {
  await lendsqr.loans.repay(loanId, { amount: 5000 });
} catch (error) {
  if (error instanceof LendsqrRateLimitError) {
    scheduleLater(error.rateLimit.retryAfter);
  } else if (error instanceof LendsqrApiError) {
    console.error(error.status, error.message, error.body, error.requestId);
  } else if (error instanceof LendsqrTransportError && error.reason === 'timeout') {
    // Adjutor can still complete the repayment. Look it up before you try again.
  }
}
```

If the response body has a `message`, `error.message` is that value. The SDK does not interpret status codes.

## Retries, timeouts and request IDs

The SDK does not retry. Many Adjutor calls are billed or move money, so a repeated call can charge twice or act twice.

- After a 4xx response, fix the cause, or wait for `retryAfter` on a 429.
- After a timeout or network error on a read, you can call again.
- After a timeout or network error on a write, Adjutor can still complete the write. Look up its state first, for example with `loans.getCustomerLoan`.

Set a default timeout with `timeoutMs`. To change it for one call, pass `{ timeoutMs }`. To cancel a call, pass `{ signal }`:

```ts
const controller = new AbortController();
const pending = lendsqr.creditBureaus.getCrc(bvn, { signal: controller.signal, timeoutMs: 60_000 });
```

Each call sends `X-Request-ID`. To use your own ID, pass `{ requestId }`. Adjutor keeps only IDs that match `^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$` and replaces other IDs. `res.requestId` is always the ID that Adjutor used. If you report a problem to Lendsqr support, include this ID.

A request ID is not an idempotency key. Sending the same ID again does not make a repeated write safe.

## Diagnostics

The SDK does not log. To receive events, pass `onDiagnostic`:

- `request`: method, URL, request ID, headers
- `response`: status, duration
- `error`: transport failure reason, duration

Header names are lower case. The SDK redacts each header whose name contains `authorization`, `cookie`, `token`, `secret`, `api-key` or `password`. Events do not include request or response bodies. If the hook throws, the SDK ignores the error.

Response bodies contain BVNs, phone numbers and account numbers. If you log bodies, treat the logs as personal data.

## Examples

### BVN consent (OTP)

```ts
// Adjutor sends an OTP to the phone number or email linked to the BVN.
await lendsqr.verification.startBvnConsent(bvn, { contact: '08012345678' });

// Submit the OTP from the customer. The limit is 5 attempts in 15 minutes.
const { body } = await lendsqr.verification.completeBvnConsent(bvn, { otp });
```

`startBvnAccountsConsent` and `completeBvnAccountsConsent` work the same way for the accounts linked to a BVN.

### Credit check and decisioning

```ts
const report = await lendsqr.creditBureaus.getCreditRegistry(bvn);

const { body: models } = await lendsqr.decisioning.listModels();
const { body: settings } = await lendsqr.decisioning.getModelSettings(modelId);
const { body: decision } = await lendsqr.decisioning.scoreWithModel(modelId, { bvn, amount: 50000 });
```

### Customers and loans

```ts
const { body: created } = await lendsqr.customers.create({
  bvn, bvn_phone_number: '08012345678', phone_number: '+2348012345678',
  dob: '1990-01-31', email: 'ada@example.com',
  account_number: '0123456789', bank_code: '058',
  city: 'Yaba', address: '1 Herbert Macaulay Way'
});

const { body: booked } = await lendsqr.loans.book({
  user_id: customerId, product_id: productId,
  requested_amount: 50000, proposed_tenor: 3, proposed_tenor_period: 'months'
});
```

`customers.onboard` checks your organization's onboarding rules. Depending on those rules, it can require `gender`, `photo_url`, `pin` or `bvn`. It reports one missing field per response.

### Direct debit

```ts
const { body: mandate } = await lendsqr.directDebit.createMandate({
  user_id: customerId, account_number: '0123456789', bank_code: '058',
  amount: 25000, start_date: '2026-12-01', provider: 'lendsqr'
});

await lendsqr.directDebit.debitMandate(mandateId, { amount: 25000, comments: 'December repayment' });
```

### Notitia data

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
- Most dynamic lists do not take filter or page options, because Adjutor does not forward them. `wallets.listTransactions`, `profile.listAudit` and `data.fetch` take page options.
- `customers.list()` returns the first page only. In production its response has no page information.
- `wallets.listTransactions()` returns all of the customer's wallet transactions, for any wallet ID. Filter on `wallet_id` yourself.
- A Notitia path with no definition returns 404. A Notitia database error also returns 404.
- If an identity is not on Karma, `verification.getKarma` throws `LendsqrApiError` with status 404. The body still has `status: "success"`, so use `error.status`.
- If the ID for `loans.getCustomerLoan` belongs to a failed or abandoned loan request, Adjutor returns only the fields that the request shares with a loan.
- If your app has a webhook URL, some writes send a webhook. Adjutor sends it whether the write succeeded or failed, so check the status in the event.
- If your app is not live, Adjutor in production returns stored mock responses. Mock responses do not follow the SDK types, and a route with no mock returns `{}`.

## Development

See [CONTRIBUTING.md](CONTRIBUTING.md). The package follows [semantic versioning](https://semver.org).
