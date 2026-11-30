# Quickstart

This page takes you from an empty project to your first API call.

## 1. Get a secret key

Sign in to the Adjutor dashboard and open your app. Copy its secret key. The key starts with `sk_`.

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

The call below lists Nigerian banks and their codes. The call is free.

=== "Node"

    ```ts
    import { Lendsqr } from 'lendsqr';

    const lendsqr = new Lendsqr();

    const { body } = await lendsqr.reference.listBanks();
    console.log(body.data);
    ```

=== "Python"

    ```python
    from lendsqr import Lendsqr

    with Lendsqr() as lendsqr:
        res = lendsqr.reference.list_banks()
        print(res.body["data"])
    ```

The output is similar to this:

```json
[
  { "name": "Access Bank", "shortcode": "044", "longcode": "000014" }
]
```

## 5. Look up a bank account

The next call is billed, and it works only in Nigeria. It returns the name on a NUBAN account. NUBAN is the 10-digit Nigerian account number.

=== "Node"

    ```ts
    const { body } = await lendsqr.verification.resolveBankAccount({
      account_number: '0123456789',
      bank_code: '058'
    });
    console.log(body.data, body.meta?.cost);
    ```

=== "Python"

    ```python
    res = lendsqr.verification.resolve_bank_account({"account_number": "0123456789", "bank_code": "058"})
    print(res.body["data"], res.body.get("meta", {}).get("cost"))
    ```

Billed calls return the price in `meta.cost` and `meta.currency`.

## Next steps

- [Authentication and environments](authentication-and-environments.md)
- [Responses and errors](responses-and-errors.md)
- [Verify a Nigerian customer](guides/verify-a-nigerian-customer.md)
- The [support matrix](support-matrix.md), which lists every method
