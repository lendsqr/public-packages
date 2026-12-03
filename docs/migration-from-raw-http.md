# Migrate from raw HTTP

The SDK sends the same requests as the REST API. Paths, bodies and status codes do not change. You can move one call at a time.

## Before and after

=== "Node"

    Before:

    ```ts
    const res = await fetch(`https://adjutor.lendsqr.com/v2/verification/bvn/${bvn}`, {
      headers: { Authorization: `Bearer ${process.env.LENDSQR_SECRET_KEY}` }
    });
    if (!res.ok) throw new Error(`Lendsqr ${res.status}`);
    const body = await res.json();
    ```

    After:

    ```ts
    const { body } = await lendsqr.verification.getBvn(bvn);
    ```

=== "Python"

    Before:

    ```python
    res = requests.get(
        f"https://adjutor.lendsqr.com/v2/verification/bvn/{bvn}",
        headers={"Authorization": f"Bearer {os.environ['LENDSQR_SECRET_KEY']}"},
        timeout=30,
    )
    res.raise_for_status()
    body = res.json()
    ```

    After:

    ```python
    body = lendsqr.verification.get_bvn(bvn).body
    ```

## What changes

| Raw HTTP | Node | Python |
| --- | --- | --- |
| Build the URL and encode the IDs | `lendsqr.verification.getBvn(bvn)` | `lendsqr.verification.get_bvn(bvn)` |
| Parse the JSON | `res.body` | `res.body` |
| Read `x-request-id` | `res.requestId` | `res.request_id` |
| Check `res.ok` | `catch` `LendsqrApiError` | `except LendsqrApiError` |
| Your own timeout | `timeoutMs` and `signal` | `timeout` and task cancel |

## Find the method for a route

The [support matrix](support-matrix.md) lists the route of each method. For example, `GET /verification/bvn/:bvn` is `verification.getBvn` in Node and `verification.get_bvn` in Python.

## Legacy routes

Legacy routes such as `/misc/banks`, `/creditbureaus/cr/:bvn` and `/loans/products` have legacy methods, for example `reference.listBanksLegacy`. These methods are deprecated. Each legacy method names the current method to use.

## Routes with no method

| Route | Reason |
| --- | --- |
| `POST /loans/initialize`, `POST /payments/initialize` | They return HTTP 410. |
| `POST /customers/:id/wallets/:walletId/transactions` | The upstream route uses the customer ID as the wallet ID. |
