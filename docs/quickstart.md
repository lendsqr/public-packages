# Quickstart

This page takes you from an empty project to your first API call.

## 1. Get a secret key

Sign in to the Lendsqr dashboard and open your app. Copy its secret key. The key starts with `sk_`.

Keep the key on your server. The key authorizes billed calls against your organization's wallet.

## 2. Install the SDK

=== "Node"

    ```bash
    npm install lendsqr
    ```

    The SDK needs Node.js 20 or later.

=== "Python"

    ```bash
    pip install lendsqr
    ```

    The SDK needs Python 3.11 or later.

## 3. Set the key

Put the key in the `LENDSQR_SECRET_KEY` environment variable. Both SDKs read it.

```bash
export LENDSQR_SECRET_KEY=<your secret key>
```

## 4. Make a call

The call below returns the balance of your organization's API wallet. Billed calls take their price from this wallet. The call is free, and it works in every country.

=== "Node"

    ```ts
    import { Lendsqr } from 'lendsqr';

    const lendsqr = new Lendsqr();

    const { body } = await lendsqr.profile.getWallet();
    console.log(body.data);
    ```

=== "Python"

    ```python
    from lendsqr import Lendsqr

    with Lendsqr() as lendsqr:
        res = lendsqr.profile.get_wallet()
        print(res.body["data"])
    ```

## 5. List your loan products

A loan product sets the amounts, the tenors, the interest and the fees that you offer. You set up loan products in the Lendsqr dashboard. The price of this call depends on your plan.

=== "Node"

    ```ts
    const { body } = await lendsqr.loans.listProducts();
    console.log(body.data);
    ```

=== "Python"

    ```python
    res = lendsqr.loans.list_products()
    print(res.body["data"])
    ```

Billed calls return the price in `meta.cost` and `meta.currency`. To see the price of each call, call `profile.listPricing()`.

## Next steps

- [Lend to a customer](guides/lend-to-a-customer.md)
- [Authentication and environments](authentication-and-environments.md)
- [Responses and errors](responses-and-errors.md)
- The [support matrix](support-matrix.md), which lists every method and the countries where it works
