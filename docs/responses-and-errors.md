# Responses and errors

## The response

Each method returns the full response, not only the body.

=== "Node"

    ```ts
    const res = await lendsqr.profile.getWallet();

    res.body;      // the parsed JSON body
    res.status;    // 200
    res.headers;   // response headers, with lower-case names
    res.requestId; // the X-Request-ID that Adjutor used
    res.traceId;   // X-Trace-ID, or null
    res.rateLimit; // { limit, remaining, reset, retryAfter }
    ```

=== "Python"

    ```python
    res = lendsqr.profile.get_wallet()

    res.body        # the parsed JSON body
    res.status      # 200
    res.headers     # response headers, with lower-case names
    res.request_id  # the X-Request-ID that Adjutor used
    res.trace_id    # X-Trace-ID, or None
    res.rate_limit  # RateLimitInfo(limit, remaining, reset, retry_after)
    ```

The SDK does not change the body. If the body is not JSON, `body` is the text.

## The body

Most routes return the Adjutor envelope:

```json
{
  "status": "success",
  "message": "Successful",
  "data": { "currency": "NGN", "balance": 50000 },
  "meta": { "cost": 10, "currency": "NGN" }
}
```

| Field | Meaning |
| --- | --- |
| `status` | `"success"` or `"error"` |
| `message` | A short text for people |
| `data` | The result. Its shape depends on the route. |
| `meta` | On billed static routes, `cost` and `currency` of the call |

The `data` paths of Notitia use a different envelope. Notitia is the Lendsqr data service behind `data.fetch`.

```json
{
  "success": true,
  "data": [],
  "meta": { "page": 1, "limit": 20, "total": 59, "total_pages": 3 }
}
```

## Errors

Every error extends `LendsqrError`.

| Error | When | Main fields |
| --- | --- | --- |
| `LendsqrApiError` | Adjutor returns a status outside 2xx | `status`, `body`, `route`, request ID |
| `LendsqrRateLimitError` | Adjutor returns HTTP 429. It extends `LendsqrApiError`. | `retryAfter` / `retry_after`, in seconds |
| `LendsqrTransportError` | No response arrives | `reason`: `network`, `timeout`, or `aborted` in Node |
| `LendsqrConfigError` | An option is not valid. The SDK sends nothing. | |

If the body has a `message`, the error message is that text. The SDK does not interpret status codes.

The `route` field is the route template, for example `/verification/bvn/:bvn`. The template never holds the IDs of the call, so you can log it.

=== "Node"

    ```ts
    import { LendsqrApiError, LendsqrRateLimitError, LendsqrTransportError } from 'lendsqr';

    try {
      await lendsqr.verification.getBvn(bvn);
    } catch (error) {
      if (error instanceof LendsqrRateLimitError) {
        await sleep(error.rateLimit.retryAfter * 1000);
      } else if (error instanceof LendsqrApiError) {
        console.error(error.status, error.message, error.route, error.requestId);
      } else if (error instanceof LendsqrTransportError) {
        console.error(error.reason, error.requestId);
      } else {
        throw error;
      }
    }
    ```

=== "Python"

    ```python
    from lendsqr import LendsqrApiError, LendsqrRateLimitError, LendsqrTransportError

    try:
        lendsqr.verification.get_bvn(bvn)
    except LendsqrRateLimitError as error:
        time.sleep(error.rate_limit.retry_after or 1)
    except LendsqrApiError as error:
        print(error.status, error, error.route, error.request_id)
    except LendsqrTransportError as error:
        print(error.reason, error.request_id)
    ```

## Common status codes

| Status | Cause | What to do |
| --- | --- | --- |
| 400 | A field is missing or not valid | Read `body.message`, then fix the request. |
| 401 | The key is missing or not valid | Make sure that the key and the base URL belong to the same environment. |
| Other 4xx | For example, a low wallet balance or a service that your app cannot use | Read `body.message`. |
| 404 | No record matches, or the route does not exist | For Karma and ecosystem lookups, a 404 means "not found" and is free. |
| 429 | Too many calls | Wait `retryAfter` seconds. |
| 5xx | Adjutor or a provider failed | For a read, call again later. For a write, look up the state first. |

## Personal data

Response bodies contain BVNs, names, phone numbers and account numbers. If you log bodies, treat the logs as personal data. The SDK diagnostics hook never receives bodies.
