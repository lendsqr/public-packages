# Lendsqr SDKs

The official Node.js and Python libraries for the Lendsqr API. Use them to onboard customers, lend, collect repayments, score customers and analyze bank statements. Lenders use the API in many countries, and most calls work in every country.

=== "Node"

    ```bash
    npm install lendsqr
    ```

    ```ts
    import { Lendsqr } from 'lendsqr';

    const lendsqr = new Lendsqr();
    const { body } = await lendsqr.loans.listProducts();
    ```

=== "Python"

    ```bash
    pip install lendsqr
    ```

    ```python
    from lendsqr import Lendsqr

    lendsqr = Lendsqr()
    res = lendsqr.loans.list_products()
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
