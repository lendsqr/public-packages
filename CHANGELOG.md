# Changelog

## 0.1.0 (unreleased)

First release.

- `AdjutorClient` with options for the base URL, timeout, default headers, request IDs and a custom `fetch`.
- Methods for 43 static routes and 35 dynamic routes. The dynamic routes match the production route table.
- Field types for customers, bank accounts, cards, wallets, wallet transactions and a single loan.
- `data.fetch` for the 15 public Notitia paths, with typed filter and sort columns. `data.fetchCustom` for paths that exist only for one organization.
- `gender` and `pin` fields on `customers.onboard`.
- Error classes: `AdjutorApiError`, `AdjutorRateLimitError`, `AdjutorTransportError` and `AdjutorConfigError`.
- No automatic retries.
- An optional diagnostics hook that redacts credentials and leaves out bodies.
- ESM and CommonJS builds with type declarations, for Node.js 20 or later.
