# Webhooks

The API can send a webhook to your server after some write calls. A webhook is an HTTP request that the API sends to your URL to tell you about an event.

## Set the URL

Each app has one webhook URL. Set it in the Lendsqr dashboard, on the page of your app.

## Which calls send a webhook

The [support matrix](support-matrix.md) marks each route that sends a webhook. The module pages also say "Sends a webhook" for each such method. Examples are `customers.create`, `loans.book`, `loans.repay` and `directDebit.createMandate`.

The API sends the webhook for a write that succeeds and also for a write that fails. Mock responses, from apps that are not live, send no webhook.

## The request

The API sends a `POST` request with a JSON body. The body has four fields of its own. The other fields are the fields of the API response.

```json
{
  "webhook_id": "LSQWH-...",
  "event_name": "...",
  "event_type": "...",
  "event_status": "success"
}
```

| Field | Meaning |
| --- | --- |
| `webhook_id` | The ID of the event. A second delivery of the event has the same ID. |
| `event_name` | The name of the route that sent the event |
| `event_type` | The type of the event |
| `event_status` | `"success"` for an upstream HTTP 200. `"failed"` for every other status. |

## Handle the webhook

1. Return HTTP 200 within 15 seconds. The API records every other status, also 201 and 204, as a failed delivery.
2. Use `webhook_id` to ignore an event that you already handled.
3. Read `event_status` before you act on the event.
4. Read the state with an API call before you move money. For example, after a loan event, read the loan with `loans.getCustomerLoan`.

The API does not sign webhooks. Anyone who knows your URL can send a request to it. Step 4 makes sure that you act only on the real state.

=== "Node"

    ```ts
    app.post('/webhooks/lendsqr', express.json(), async (req, res) => {
      res.sendStatus(200);
      const event = req.body;
      if (await seen(event.webhook_id) || event.event_status !== 'success') return;
      await handle(event);
    });
    ```

=== "Python"

    ```python
    @app.post("/webhooks/lendsqr")
    async def lendsqr_webhook(event: dict) -> Response:
        if not await seen(event["webhook_id"]) and event["event_status"] == "success":
            background.add_task(handle, event)
        return Response(status_code=200)
    ```

The SDKs have no webhook helpers, because the API sends no signature.
