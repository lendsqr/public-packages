# Contributing

This repository holds two SDKs that must stay the same: Node in `node/` and Python in `python/`. A change to one SDK needs the same change in the other SDK and in the docs, in the same pull request.

## Setup

For Node, use Node.js 20 or later:

```bash
cd node && npm install
```

For Python, use Python 3.11 or later and [uv](https://docs.astral.sh/uv/):

```bash
cd python && uv sync
```

## Checks

Run the checks of each SDK that you changed before you open a pull request.

For Node, run this command in `node/`:

```bash
npm run check
```

The command runs these steps in order:

1. `tsc --noEmit`, which also compiles the type tests in `test/types.test-d.ts`
2. The unit tests in `test/`, with a mocked `fetch`
3. The build, with `tsup`
4. `publint --strict`, which checks the package fields
5. `attw --pack .`, which checks that the ESM and CommonJS builds and their types resolve for each kind of consumer

For Python, run these commands in `python/`:

```bash
uv run python scripts/generate_async.py --check
uv run ruff check
uv run ruff format --check
uv run mypy
uv run pytest
```

To check that both SDKs have the same methods, build the Node SDK first, then run this command from the repository root:

```bash
python3 scripts/check_parity.py
```

CI runs the Node checks on Node.js 20, 22 and 24. It runs the Python checks on Python 3.11, 3.12 and 3.13. A workflow runs only for changes to its own folder. The parity check runs on every change to either SDK.

## The async Python client

You edit `python/src/lendsqr/_resources/sync.py` only. The script `scripts/generate_async.py` writes `async_.py` from it. After you change `sync.py`, run the script:

```bash
uv run python scripts/generate_async.py
```

If `async_.py` does not match the output of the script, CI fails.

## Adding or changing an endpoint

Each SDK method maps to one API route. If you add or change a method, update these files in the same change:

- The Node module in `node/src/modules/`
- The Node operation table in `node/test/operations.test.ts`
- The Python module in `python/src/lendsqr/_resources/sync.py`, then the generated async module
- The Python operation table in `python/tests/test_operations.py`
- The routes and statuses in `docs/support-matrix.md`

If a public method is missing from an operation table, a test fails.

Then write the module pages and the Billed and Country columns of the support matrix from the Python docstrings:

```bash
uv run --project python python scripts/generate_docs.py
```

If a generated page does not match the SDK, the `Docs` workflow fails.

To build the docs site and the Node reference on your computer, run these commands from the repository root:

```bash
uv run --project python --group docs mkdocs serve
```

```bash
npm run docs --prefix node
```

Each method doc says whether the call is billed and whether it works in every country or in one country only. Use the same text in the TSDoc and in the docstring.

Use route templates for paths, for example `route('/verification/bvn/:bvn', { bvn })`. Diagnostics events and error messages carry the template, so IDs such as BVNs never reach logs.

## Example data

Use these invented people in docs, examples and tests:

| Persona | Name | Phone | Email | Address |
| --- | --- | --- | --- | --- |
| Global | John Doe | `+12025550123` | `john.doe@example.com` | 1 Main Street, Springfield |
| Nigerian | Ado John Sule | `+2348012345678` | `ado.sule@example.com` | 12 Admiralty Way, Lekki, Lagos |

Lendsqr serves lenders in many countries, so lead with the global persona and with calls that work in every country. Write amounts without a currency symbol, for example 50,000, because the currency is the currency of the organization.

Use the Nigerian persona only for methods that work only in Nigeria. Put these examples in the Nigeria guide or under a "Nigeria only" heading. In those examples, write amounts in Naira, for example ₦50,000, and use bank code `058`.

Use the public names of products. Do not use the names of internal services in docs, examples or method docs.

Never put a real BVN, NIN, account number or phone number in code, tests or docs.

## Live test

`node/test/live.test.ts` calls a running API gateway. `npm test` skips it. The test makes read-only calls by default.

```bash
LENDSQR_SECRET_KEY=<test key> LENDSQR_BASE_URL=<gateway URL> npm run test:live
```

The test accepts only an `sk_test_` key. Do not run it against production. Ask the SDK maintainers for the test gateway URL and a test key.

| Variable | Effect |
| --- | --- |
| `LENDSQR_LIVE_BVN` | Also runs `verification.getBvn`. The call is billed. |
| `LENDSQR_LIVE_ACCOUNT_NUMBER` and `LENDSQR_LIVE_BANK_CODE` | Also run `verification.resolveBankAccount`. The call is billed. |

## Pull requests

- Open the pull request against `dev`.
- Put the ClickUp task in the title or the description. A CI check fails without it.
- Request a review from Jemimah (`jemimahhhhhhhhhhh`). Every pull request needs her approval, promotion pull requests included.

## Releases

Each SDK has its own version and its own tag.

| SDK | Tag | Workflow | Registry |
| --- | --- | --- | --- |
| Node | `node-v<version>`, for example `node-v0.2.0` | `.github/workflows/publish-node.yml` | npm |
| Python | `python-v<version>`, for example `python-v0.2.0` | `.github/workflows/publish-python.yml` | PyPI |

To release an SDK, do these steps:

1. Set the version in `node/package.json` or `python/pyproject.toml`.
2. Add the release to `docs/changelog.md`.
3. Merge the change to `main`.
4. Push the tag on the merge commit.

If the tag is not on `main`, or the tag does not match the version, the workflow fails. Both registries use trusted publishing, so the workflows hold no registry tokens. The npm package has a provenance statement.
