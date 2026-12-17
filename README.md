# public-packages

> Server-side Node.js and Python SDKs for the Lendsqr API: typed access to customers, loans, repayments, decisioning, verification and bank statement analysis.

| | |
|---|---|
| Status | Released. Version 0.2.0 of both SDKs has been public since December 17, 2026: `npm install lendsqr` and `pip install lendsqr`. The old private `@lendsqr/lendsqr-sdk` package on GitHub Packages has been deleted. |
| Owner team | Lendsqr engineering team |
| Environments | A library, not a service. It calls the production API (`https://adjutor.lendsqr.com/v2`) by default, or the URL in `LENDSQR_BASE_URL`. |
| Tickets | Put the ClickUp task in the PR title or description. The ClickUp check workflow enforces this. |

## What it does

This repo holds two SDKs that must stay the same: Node.js in `node/` and Python in `python/`. Both wrap the Lendsqr API so a lender's server code can:

- onboard customers;
- book, approve and repay loans;
- score customers with decisioning models;
- verify identities and bank accounts;
- read credit bureau reports;
- set up direct debits;
- analyse bank statements.

Each SDK has the same 77 methods, grouped into modules: bank statements, credit bureaus, customers, data, decisioning, direct debit, loans, profile, reference, SMS, statement analysis, system, verification and wallets. Most calls work in every country. The calls that need national data (BVN, NIN, NUBAN accounts, Nigerian credit bureaus, direct debit) work in Nigeria only.

The docs in [`docs/`](docs/) are written for lenders' developers, and every method page says whether the call is billed and where it works.

- Calls:
  - The Lendsqr API at `https://adjutor.lendsqr.com/v2`, with the lender's secret key as a bearer token.
- Called by:
  - Lenders' server code, once the packages are published.
  - No Lendsqr service uses it today.

## How it works

### Product level

| Who | What they use | What they notice when it is wrong or missing |
|---|---|---|
| Lenders' developers | `npm install lendsqr` or `pip install lendsqr`, then one client object with a method per API route, typed requests and responses, and docs with prices and countries. | They write raw HTTP calls against the API instead, as they do today. |
| Lendsqr support | The request ID on every response and error, which developers quote when they report a problem. | Problems arrive without a request ID to trace. |
| Lendsqr engineering | One place to keep the public API's methods, docs and examples in step, in two languages. | The SDKs drift from the API or from each other. CI's parity check catches drift between the two SDKs. |

### Architecture

```mermaid
flowchart LR
  App["Lender's server code"] --> Node["Node SDK: Lendsqr client"]
  App --> Py["Python SDK: Lendsqr and AsyncLendsqr"]
  Node --> Modules["Modules: one method per API route"]
  Py --> Modules
  Modules --> Transport["Transport: key, base URL, timeout, X-Request-ID, error mapping"]
  Transport -->|"HTTPS, Authorization: Bearer"| API["Lendsqr API: adjutor.lendsqr.com/v2"]
  API --> Wallet[("Organisation wallet: billed calls")]
```

- **The two SDKs are kept the same.** A change to one needs the same change to the other and to the docs, in the same PR. `scripts/check_parity.py` fails CI if their methods differ.
- **The Python async client is generated.** You edit only `python/src/lendsqr/_resources/sync.py`. `python/scripts/generate_async.py` writes `async_.py` from it, and CI fails if they don't match.
- **The docs are generated from the code.** `scripts/generate_docs.py` writes the module pages and the support matrix's billing and country columns from the Python docstrings. The Docs workflow fails if they're out of date.
- **The SDK never retries.** Many calls are billed or move money, and the API has no idempotency keys, so a second call could charge twice or book a second loan. The caller decides, using the error type.
- **Secrets stay out of logs.** The client hides the key when printed. Paths are built from route templates, so IDs such as BVNs never appear in error messages or diagnostics events.

### What happens on one call

```mermaid
sequenceDiagram
  participant A as Lender's code
  participant S as SDK
  participant L as Lendsqr API
  A->>S: lendsqr.loans.listProducts()
  S->>S: Read the key and base URL, build the path from its route template
  S->>L: GET with Bearer key and X-Request-ID, 30 second timeout
  alt 2xx
    L-->>S: Response body and rate-limit headers
    S-->>A: Typed body, request ID, rate limit
  else 429
    L-->>S: Too many requests
    S-->>A: LendsqrRateLimitError with retryAfter
  else Other 4xx or 5xx
    L-->>S: Error body
    S-->>A: LendsqrApiError with status and request ID
  else Timeout or network error
    S-->>A: LendsqrTransportError. Nothing is retried.
  end
```

## Run it locally

### Prerequisites

- Node.js 20 or later, for `node/`.
- Python 3.11 or later and [`uv`](https://docs.astral.sh/uv/), for `python/`.

### Install

```bash
cd node && npm install
cd python && uv sync
```

To try it from another project before it's published, build the Node SDK (`npm run build` in `node/`) and install that folder, or install the Python SDK from `python/`. The [`examples/`](examples/) folder has runnable programs for both SDKs.

### Test

Node, in `node/`:

```bash
npm run check
```

This runs the type check (including the type tests), the unit tests with a mocked `fetch`, the build, and the package checks (`publint --strict` and `attw`).

Python, in `python/`:

```bash
uv run python scripts/generate_async.py --check
uv run ruff check
uv run ruff format --check
uv run mypy
uv run pytest
```

Parity, from the repo root, after building the Node SDK:

```bash
python3 scripts/check_parity.py
```

CI runs the Node checks on Node.js 20, 22 and 24, the Python checks on Python 3.11, 3.12 and 3.13, and the parity and docs checks on every change to either SDK.

The live test (`node/test/live.test.ts`) calls a real API gateway and is skipped by `npm test`. It accepts only an `sk_test_` key and makes read-only calls unless the billed options are set. See [CONTRIBUTING.md](CONTRIBUTING.md), "Live test".

### Things to know before you change it

- **Adding or changing an endpoint** touches five places in the same PR: the Node module, the Node operation table test, the Python `sync.py` (then regenerate async), the Python operation table test, and `docs/support-matrix.md`. Then run `uv run --project python python scripts/generate_docs.py`.
- **A public method missing from an operation table fails a test.**
- **Use the invented personas** in `CONTRIBUTING.md` (John Doe for global calls, Ado John Sule for Nigeria-only calls). Never put a real BVN, NIN, account number or phone number in code, tests or docs.
- **Use public product names** in docs, examples and method docs, not internal service names.

## Environment variables

The SDKs read two variables. Options passed to the client take priority over both.

| Name | Required | Example | What it does |
|---|---|---|---|
| `LENDSQR_SECRET_KEY` | Yes, unless passed as `apiKey` / `api_key` | `sk_live_…` or `sk_test_…` | The lender's secret key. Without one, the client raises `LendsqrConfigError`. |
| `LENDSQR_BASE_URL` | No | `https://adjutor.lendsqr.com/v2` (default) | The API base URL. Set it to a test environment's URL to test. |

Only for the live test and the examples:

| Name | What it does |
|---|---|
| `LENDSQR_LIVE_BVN` | Also runs `verification.getBvn` in the live test. Billed. |
| `LENDSQR_LIVE_ACCOUNT_NUMBER`, `LENDSQR_LIVE_BANK_CODE` | Also run `verification.resolveBankAccount` in the live test. Billed. |

**Where real values live:**

- **Lenders** create their secret keys in the Lendsqr dashboard and keep them on their servers.
- **This repo's CI** reads a test key and test gateway URL from the Actions secrets `LENDSQR_TEST_SECRET_KEY` and `LENDSQR_TEST_BASE_URL`, for the Examples workflow. Without them, the examples are skipped.
- **For the live test,** ask the SDK maintainers in the engineering team for a test key and the test gateway URL.
- **Never commit a key.**

## Publishing

| SDK | Package | Tag | Workflow | Registry |
|---|---|---|---|---|
| Node | `lendsqr` | `node-v<version>`, for example `node-v0.2.0` | `.github/workflows/publish-node.yml` | npm |
| Python | `lendsqr` | `python-v<version>`, for example `python-v0.2.0` | `.github/workflows/publish-python.yml` | PyPI |

To release an SDK:

1. Set the version in `node/package.json` or `python/pyproject.toml`.
2. Add the release to `docs/changelog.md`.
3. Merge to `main`.
4. Push the tag on the merge commit.

- **The workflow checks the tag.** It fails if the tag isn't on `main` or doesn't match the version.
- **No registry tokens.** Both registries use trusted publishing, so the workflows hold no registry tokens. The npm package carries a provenance statement.
- **First release, 0.2.0.** PyPI got it from the workflow, on tag `python-v0.2.0`. npm only allows trusted publishing for a package that already exists, so Node 0.2.0 was published once by hand from the Lendsqr npm account. Its tag, `node-v0.2.0`, was never pushed, so start the next Node release at `node-v0.2.1`. The `v0.1.0` tag comes from before this tag format.
- **The developer docs** are on docs.lendsqr.com, under Developers, starting at [Lendsqr SDKs for Node.js and Python](https://docs.lendsqr.com/developers/lendsqr-sdks/). They link to the module pages in `docs/modules` for the method reference. When an SDK change alters a step on those pages, update them in the same release.
- **The MkDocs site** (`mkdocs.yml`, Material theme) is built and checked by the Docs workflow, but it isn't published. `uv run --project python --group docs mkdocs serve` serves it locally, and `npm run docs --prefix node` builds the Node reference.

## Related repositories

- `lendsqr/pecunia-backend`: the platform behind the Lendsqr API, including its Adjutor services, that the SDK calls.

## Owners and support

- Owner: the Lendsqr engineering team.
- Questions and bugs: raise them with the engineering team, with the request ID from the response or error.

## Contributing

Open PRs against `dev`, with the ClickUp task in the title or description. Changes are promoted from `dev` to `staging` to `main`, and releases are tagged on `main`. Every PR, promotion PRs included, needs an approval from the SDK maintainers. See [CONTRIBUTING.md](CONTRIBUTING.md) for the setup, checks and release steps.

More detail:

- [`docs/quickstart.md`](docs/quickstart.md): the developer quickstart.
- [`docs/support-matrix.md`](docs/support-matrix.md): every method, with its route, price and countries.
- [`node/README.md`](node/README.md) and [`python/README.md`](python/README.md): options, errors, timeouts and request IDs for each SDK. These are the READMEs published with the packages.
- [`docs/changelog.md`](docs/changelog.md): changes per release.

## License

[MIT](LICENSE)
