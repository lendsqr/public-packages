# Examples

Each example is a short program that calls the Lendsqr API. The first line of each file says whether the call is billed.

| Example | Node | Python | Billed |
| --- | --- | --- | --- |
| API status and Nigerian banks | `node/status-and-banks.mjs` | `python/status_and_banks.py` | Free |
| Adjutor wallet balance | `node/wallet-balance.mjs` | `python/wallet_balance.py` | Free |
| Newest loans from Notitia | `node/fetch-loans.mjs` | `python/fetch_loans.py` | Free |
| A typed API error | `node/handle-errors.mjs` | `python/handle_errors.py` | Free |
| Two calls at the same time | | `python/async_status.py` | Free |
| Bank account name lookup | `node/resolve-bank-account.mjs` | `python/resolve_bank_account.py` | Billed |

## Run the examples

Each example reads your secret key from `LENDSQR_SECRET_KEY`. To use a gateway other than production, also set `LENDSQR_BASE_URL`.

```bash
export LENDSQR_SECRET_KEY=<your secret key>
```

For Node, build the SDK in `node/` first, then install the examples:

```bash
cd examples/node && npm install
```

```bash
node status-and-banks.mjs
```

For Python, run an example from the repository root with the SDK project:

```bash
uv run --project python python examples/python/status_and_banks.py
```

The billed example also needs `EXAMPLE_ACCOUNT_NUMBER` and `EXAMPLE_BANK_CODE`. Use a test account of your environment. Never use a real customer's account.

## CI

The `Examples` workflow runs the free examples against the test environment on each pull request that changes an SDK or an example. A maintainer can also start the workflow by hand, for example before a release. Only a run started by hand also runs the billed examples.

The workflow needs these repository secrets: `LENDSQR_TEST_SECRET_KEY` and `LENDSQR_TEST_BASE_URL`. For the billed examples, it also needs `EXAMPLE_ACCOUNT_NUMBER` and `EXAMPLE_BANK_CODE`. If the secrets are not set, for example on a pull request from a fork, the workflow skips the examples.
