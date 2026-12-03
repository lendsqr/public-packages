# Retries, timeouts and request IDs

## The SDK does not retry

Many calls are billed or move money. A second call can charge twice, book a second loan, or debit an account twice. So the SDK never calls again by itself. You decide.

| What happened | Read call | Write call |
| --- | --- | --- |
| HTTP 4xx | Fix the request. Do not call again with the same input. | The same |
| HTTP 429 | Wait `retryAfter` seconds, then call again. | The same |
| HTTP 5xx | Call again later. | Look up the state first. |
| Timeout or network error | Call again. | Look up the state first. |

After a timeout on a write, the API can still complete the write. For example, after a timeout on `loans.repay`, read the loan with `loans.getCustomerLoan`. Then decide.

## Timeouts

The timeout covers the whole call, from the first byte sent to the last byte of the body. The default is 30 seconds.

=== "Node"

    ```ts
    const lendsqr = new Lendsqr({ timeoutMs: 20_000 });

    // For one call:
    await lendsqr.creditBureaus.getCrc(bvn, { timeoutMs: 60_000 });
    ```

=== "Python"

    ```python
    lendsqr = Lendsqr(timeout=20.0)

    # For one call:
    lendsqr.credit_bureaus.get_crc(bvn, timeout=60.0)
    ```

A timeout raises `LendsqrTransportError` with reason `timeout`.

## Cancel a call

=== "Node"

    ```ts
    const controller = new AbortController();
    const pending = lendsqr.creditBureaus.getCrc(bvn, { signal: controller.signal });
    controller.abort();
    ```

    The call raises `LendsqrTransportError` with reason `aborted`.

=== "Python"

    ```python
    task = asyncio.create_task(lendsqr.credit_bureaus.get_crc(bvn))  # with AsyncLendsqr
    task.cancel()
    ```

    The call raises `asyncio.CancelledError` unchanged.

## Request IDs

Each call sends an `X-Request-ID` header. By default, the ID is a random UUID. You can send your own ID:

=== "Node"

    ```ts
    await lendsqr.loans.book(input, { requestId: `book-${orderId}` });
    ```

=== "Python"

    ```python
    lendsqr.loans.book(params, request_id=f"book-{order_id}")
    ```

The API keeps only IDs that match `^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$`. It replaces other IDs with its own ID. The response and the error always hold the ID that the API used. To report a problem to Lendsqr support, include this ID.

A request ID is not an idempotency key. An idempotency key makes a repeated write safe. The API has no idempotency keys, so a second write with the same request ID acts again.

## Rate limits

When the API sends rate-limit headers, the SDK parses them into `rateLimit` / `rate_limit`. The fields are `limit`, `remaining`, `reset` and `retryAfter` / `retry_after`. If a header is missing, its field is `null` / `None`.
