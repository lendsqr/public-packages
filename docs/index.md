# Lendsqr SDKs

The Lendsqr SDKs give your server code typed access to the Lendsqr API. Use them to onboard customers, book and approve loans, collect repayments, score customers and analyze bank statements. Most calls work in every country where Lendsqr operates.

## Install

Node.js:

```bash
npm install lendsqr
```

Python:

```bash
pip install lendsqr
```

## Make your first call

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

## Start here

- [Quickstart](quickstart.md)
- [Authentication and environments](authentication-and-environments.md)
- [Responses and errors](responses-and-errors.md)
- [Retries, timeouts and request IDs](retries-timeouts-and-request-ids.md)
- [Webhooks](webhooks.md)

## Guides

- [Lend to a customer](guides/lend-to-a-customer.md): create a customer, book a loan, approve it and record a repayment.
- [Analyze a bank statement](guides/analyze-a-bank-statement.md): send a statement and read the analysis.

## Country guides

Some calls use national identity or bank data, so they work in one country only. Today, all of these calls are for Nigeria.

- [Nigeria](countries/nigeria.md): BVN, NIN, bank account lookup, credit bureaus and direct debit.

## Reference

Each module page lists the methods, the parameters, an example in both languages, the billing and the countries. The [support matrix](support-matrix.md) puts every method in one table.

## Example data

The docs use invented people. John Doe, in Springfield, is the customer for calls that work in every country. Ado John Sule, in Lekki, Lagos, is the customer for calls that work only in Nigeria. No example holds a real identity number, phone number or account number.
