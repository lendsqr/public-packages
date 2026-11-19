# Changelog

This project follows [semantic versioning](https://semver.org).

## 0.1.0 (unreleased)

First release.

### Client

- `AdjutorClient` authenticates every request with your bearer API secret key.
- The base URL, timeout and default headers are configurable, and you can supply your own request-ID provider and `fetch` implementation.

### Responses and errors

- Every method returns the unchanged response body, together with the status, headers, request ID, trace ID and rate-limit information.
- Errors are split into `AdjutorApiError`, `AdjutorRateLimitError`, `AdjutorTransportError` (`network`, `timeout` or `aborted`) and `AdjutorConfigError`.
- The client never retries automatically.

### Diagnostics

- Diagnostics are opt-in. Credentials are redacted, and request and response bodies are never included.

### Endpoints

- Covers 43 static operations and 35 dynamic operations (customers, wallets, loans and direct-debit mandates). The dynamic set was checked against production route configuration.
- Responses are typed for the 10 dynamic routes that have a configured response schema: customers, bank accounts, cards, wallets, wallet transactions and loan details.
- Legacy aliases are kept as `@deprecated` methods.
- `data.fetch` covers the 15 public global Notitia definitions, with typed filter and sort columns. `data.fetchCustom` handles definitions published to a single organisation.
- Wallet transfer and HTTP 410 routes are intentionally excluded. See the README's "Known limitations".

### Packaging

- The package ships ESM and CommonJS builds with TypeScript declarations, and requires Node.js 20 or later.
