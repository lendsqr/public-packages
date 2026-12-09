# Changelog

Each SDK has its own version. This file follows [Keep a Changelog](https://keepachangelog.com), and both SDKs follow [semantic versioning](https://semver.org).

## Node 0.2.0 and Python 0.2.0

Not released yet.

### Added

- The Python SDK, `lendsqr` on PyPI, with `Lendsqr` and `AsyncLendsqr`. It has the same 77 methods as the Node SDK.
- The SDKs read the key from `LENDSQR_SECRET_KEY` and the base URL from `LENDSQR_BASE_URL`.
- Docs for every public method and type, with the billing and the countries of each method.
- Runnable examples in `examples/`.
- Each method page shows the cost of one call, an example response and the errors that the method can return.

### Changed

- The Node package is now `lendsqr` on npm. It was `@lendsqr/lendsqr-sdk` on GitHub Packages.
- The Node client class is now `Lendsqr`. It was `LendsqrClient`. Its options type is now `LendsqrOptions`. It was `LendsqrClientOptions`.
- The license is now MIT.
- Python methods take the request fields as keyword arguments, for example `resolve_bank_account(account_number="0123456789", bank_code="058")`. Before, they took one dictionary. In `statement_analysis.submit`, the body field `request_id` is now the keyword `reference`.
- Transport error messages now start with `Lendsqr API`, for example `Lendsqr API request timed out: GET /status`.
- The docs and examples lead with calls that work in every country. The calls that work only in Nigeria are in the Nigeria guide.

### Fixed

- Diagnostics events and error messages carry the route template, for example `/verification/bvn/:bvn`. Before, they carried the path, so a BVN or a phone number reached your logs.

### Removed

- `LendsqrApiError.path` and `LendsqrTransportError.path`. Use `route`.

### Upgrade from 0.1.0

1. Run `npm uninstall @lendsqr/lendsqr-sdk`, then `npm install lendsqr`.
2. Change the imports from `@lendsqr/lendsqr-sdk` to `lendsqr`.
3. Change `new LendsqrClient(...)` to `new Lendsqr(...)`.
4. Change `error.path` to `error.route`.

## Node 0.1.0

The first private release, as `@lendsqr/lendsqr-sdk` on GitHub Packages.
