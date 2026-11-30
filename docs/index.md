# Lendsqr SDKs

The official Node.js and Python libraries for the Lendsqr API. Use them to verify customers, read credit reports, analyze bank statements and lend.

=== "Node"

    ```bash
    npm install lendsqr
    ```

    ```ts
    import { Lendsqr } from 'lendsqr';

    const lendsqr = new Lendsqr();
    const { body } = await lendsqr.reference.listBanks();
    ```

=== "Python"

    ```bash
    pip install lendsqr
    ```

    ```python
    from lendsqr import Lendsqr

    lendsqr = Lendsqr()
    res = lendsqr.reference.list_banks()
    ```

## Start here

- [Quickstart](quickstart.md)
- [Authentication and environments](authentication-and-environments.md)
- [Responses and errors](responses-and-errors.md)
- [Retries, timeouts and request IDs](retries-timeouts-and-request-ids.md)
- [Webhooks](webhooks.md)

## Guides

- [Verify a Nigerian customer](guides/verify-a-nigerian-customer.md)
- [Lend to a customer](guides/lend-to-a-customer.md)
- [Analyze a bank statement](guides/analyze-a-bank-statement.md)

## Reference

Each module page lists the methods, the parameters, an example in both languages, the billing and the countries. The [support matrix](support-matrix.md) puts every method in one table.

## Example data

The docs use two invented people. Ado John Sule is in Lekki, Lagos, Nigeria. John Doe is in Springfield, outside Nigeria. Methods that work only in Nigeria use Ado John Sule. No example holds a real BVN, NIN or account number.
