# Examples

Each example is a short program that calls the Lendsqr API. The examples follow the order of a typical integration. The first line of each file says whether the call is billed and where it works.

| Example | Node | Python | Billed | Countries |
| --- | --- | --- | --- | --- |
| Check your setup: API status, API wallet and prices | `node/check-setup.mjs` | `python/check_setup.py` | Free | All |
| List your loan products | `node/list-loan-products.mjs` | `python/list_loan_products.py` | Depends on your plan | All |
| Book a loan for a customer | `node/lend-to-a-customer.mjs` | `python/lend_to_a_customer.py` | Depends on your plan | All |
| Analyze a bank statement | `node/analyze-bank-statement.mjs` | `python/analyze_bank_statement.py` | Price by country | All |
| List your newest loans | `node/list-loans.mjs` | `python/list_loans.py` | Free | All |
| Handle a typed API error | `node/handle-errors.mjs` | `python/handle_errors.py` | Free | All |
| Two calls at the same time | | `python/async_requests.py` | Free | All |
| Look up the name on a bank account | `node/nigeria/resolve-bank-account.mjs` | `python/nigeria/resolve_bank_account.py` | Billed | Nigeria |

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
node check-setup.mjs
```

For Python, run an example from the repository root with the SDK project:

```bash
uv run --project python python examples/python/check_setup.py
```

Some examples need more variables. Use test data of your environment. Never use a real customer's data.

| Example | Variables |
| --- | --- |
| Book a loan for a customer | `EXAMPLE_CUSTOMER_ID`, `EXAMPLE_PRODUCT_ID` |
| Analyze a bank statement | `EXAMPLE_STATEMENT_PATH` |
| Look up the name on a bank account | `EXAMPLE_ACCOUNT_NUMBER`, `EXAMPLE_BANK_CODE` |

## CI

The `Examples` workflow runs the read-only examples against the test environment on each pull request that changes an SDK or an example. A maintainer can also start the workflow by hand, for example before a release. Only a run started by hand also runs the Nigerian bank account example, which is billed. The workflow does not run the examples that write data or analyze a statement.

The workflow needs these repository secrets: `LENDSQR_TEST_SECRET_KEY` and `LENDSQR_TEST_BASE_URL`. For the billed example, it also needs `EXAMPLE_ACCOUNT_NUMBER` and `EXAMPLE_BANK_CODE`. If the secrets are not set, for example on a pull request from a fork, the workflow skips the examples.
