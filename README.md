# Lendsqr SDKs for Node.js and Python

The Lendsqr SDKs give your server code typed access to the Lendsqr API. Use them to onboard customers, book and approve loans, collect repayments, score customers and analyze bank statements. Most calls work in every country where Lendsqr operates.

## Documentation

Start with the [quickstart](docs/quickstart.md). The [docs](docs/index.md) also have guides, a page for each module and the [support matrix](docs/support-matrix.md), which lists every method with its price and its countries.

## Requirements

- Node.js 20 or later, or Python 3.11 or later
- A Lendsqr secret key, from the Lendsqr dashboard

## Installation

Node.js:

```bash
npm install lendsqr
```

Python:

```bash
pip install lendsqr
```

## Usage

Set your secret key in the `LENDSQR_SECRET_KEY` environment variable. Then list your loan products.

Node.js:

```ts
import { Lendsqr } from 'lendsqr';

const lendsqr = new Lendsqr();

const { body } = await lendsqr.loans.listProducts();
console.log(body.data);
```

Python:

```python
from lendsqr import Lendsqr

with Lendsqr() as lendsqr:
    res = lendsqr.loans.list_products()
    print(res.body["data"])
```

Use the SDKs on your server only. Your secret key authorizes billed calls against your organization's wallet.

## Guides

- [Lend to a customer](docs/guides/lend-to-a-customer.md): create a customer, book a loan, approve it and record a repayment.
- [Analyze a bank statement](docs/guides/analyze-a-bank-statement.md): send a statement and read the analysis.
- [Nigeria](docs/countries/nigeria.md): verify a BVN, look up a bank account, read a credit report and set up a direct debit.

## More about each SDK

The [Node.js README](node/README.md) and the [Python README](python/README.md) cover the options, the errors, the timeouts and the request IDs. The [examples](examples/) folder has programs that you can run.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
