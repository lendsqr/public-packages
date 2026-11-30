# Authentication and environments

## The secret key

Each call sends your secret key in the `Authorization: Bearer` header. The SDK adds the header for you.

The SDK finds the key in this order:

1. The `apiKey` option in Node, or the `api_key` argument in Python
2. The `LENDSQR_SECRET_KEY` environment variable

If neither has a key, the constructor raises `LendsqrConfigError`.

=== "Node"

    ```ts
    const lendsqr = new Lendsqr({ apiKey: await secrets.get('lendsqr') });
    ```

=== "Python"

    ```python
    lendsqr = Lendsqr(api_key=secrets.get("lendsqr"))
    ```

The client keeps the key private. Logging the client, or `repr()` in Python, does not show the key. Diagnostics events show `[REDACTED]` for the `Authorization` header.

## Keep the key on a server

Use the SDK on a server only. The key authorizes billed calls against your organization's wallet. Do not put the key in a browser app, a mobile app, or a public repository.

If a key leaks, make a new key in the Adjutor dashboard. Then delete the old key.

## Environments

The SDK finds the base URL in this order:

1. The `baseUrl` option in Node, or the `base_url` argument in Python
2. The `LENDSQR_BASE_URL` environment variable
3. The production URL, `https://adjutor.lendsqr.com/v2`

To use a test environment, set `LENDSQR_BASE_URL` to the URL that Lendsqr gives you. Use the key of that environment.

```bash
export LENDSQR_BASE_URL=<test environment URL>
export LENDSQR_SECRET_KEY=<test environment key>
```

## Apps that are not live

If your app is not live, production returns stored mock responses. A mock response does not follow the SDK types. A route with no mock returns `{}`. Mock responses do not send webhooks.

## The wallet

Billed calls charge your organization's Adjutor wallet. If the balance is too low, the call fails with `LendsqrApiError`. Free calls also need a wallet.

To read the balance and the prices, use `profile.getWallet` and `profile.listPricing`.
