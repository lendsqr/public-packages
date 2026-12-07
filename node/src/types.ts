import type { LendsqrTransportError } from './errors';

/** The standard Lendsqr API response body. */
export interface LendsqrEnvelope<TData = unknown> {
  /** `"success"` or `"error"`. */
  status: string;
  message: string;
  data: TData;
  /** Billing details. Billed calls on static routes have `cost` and `currency`. */
  meta?: LendsqrBillingMeta;
  [key: string]: unknown;
}

/** What a billed call cost. */
export interface LendsqrBillingMeta {
  currency?: string;
  cost?: number;
  [key: string]: unknown;
}

/** The rate-limit headers of a response. Each field is `undefined` when the API did not send the header. */
export interface RateLimitInfo {
  /** Requests allowed in the current window (`X-RateLimit-Limit`). */
  limit?: number | undefined;
  /** Requests left in the current window (`X-RateLimit-Remaining`). */
  remaining?: number | undefined;
  /** When the window resets, as the API sends it (`X-RateLimit-Reset`). */
  reset?: number | undefined;
  /** Seconds to wait before the next request, sent with HTTP 429 (`Retry-After`). */
  retryAfter?: number | undefined;
}

/** A successful (2xx) response. The body is the JSON that the API returned, unchanged. */
export interface LendsqrResponse<TBody> {
  /** The parsed JSON body. A body that is not JSON is a string, and an empty body is `null`. */
  body: TBody;
  /** The HTTP status code. */
  status: number;
  /** The response headers, with lower-case names. */
  headers: Record<string, string>;
  /** The `X-Request-ID` that the API used. Include it when you report a problem to Lendsqr support. */
  requestId: string;
  /** The `X-Trace-ID` of the response, when the API sends one. */
  traceId: string | undefined;
  /** The rate-limit headers of the response. */
  rateLimit: RateLimitInfo;
}

/** The return type of most SDK methods. */
export type LendsqrResult<TData = unknown> = Promise<LendsqrResponse<LendsqrEnvelope<TData>>>;

/** Options for one call. Pass them as the last argument of any SDK method. */
export interface RequestOptions {
  /**
   * The `X-Request-ID` to send. The API keeps IDs that match `^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$` and replaces
   * other IDs. A request ID is not an idempotency key.
   */
  requestId?: string;
  /** The timeout for this call in milliseconds, for the whole request. It replaces the client timeout. */
  timeoutMs?: number;
  /** Cancels the call. The SDK then throws {@link LendsqrTransportError} with reason `aborted`. */
  signal?: AbortSignal;
  /** Extra headers for this call. They cannot replace `Authorization` or `X-Request-ID`. */
  headers?: Record<string, string>;
}

/** A query string value. `undefined` values are left out. */
export type QueryValue = string | number | boolean | undefined;
/** Query string values. */
export type Query = Record<string, QueryValue>;
