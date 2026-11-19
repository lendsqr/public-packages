/**
 * Standard Adjutor response envelope. The SDK never rewrites it; extra keys the
 * API adds (for example `meta`) are preserved as-is.
 */
export interface AdjutorEnvelope<TData = unknown> {
  status: string;
  message: string;
  data: TData;
  meta?: AdjutorBillingMeta;
  [key: string]: unknown;
}

/** Added by Adjutor to responses for billable operations. */
export interface AdjutorBillingMeta {
  currency?: string;
  cost?: number;
  [key: string]: unknown;
}

/** Rate-limit headers returned by Adjutor (`X-RateLimit-*` and `Retry-After`). */
export interface RateLimitInfo {
  limit?: number | undefined;
  remaining?: number | undefined;
  /** Unix time in seconds when the current window resets. */
  reset?: number | undefined;
  /** Seconds to wait before a new request, sent with HTTP 429. */
  retryAfter?: number | undefined;
}

/** Completed HTTP response. `body` is exactly what the API returned. */
export interface AdjutorResponse<TBody> {
  body: TBody;
  status: number;
  headers: Record<string, string>;
  /** `X-Request-ID` returned by Adjutor, or the ID the SDK sent. */
  requestId: string;
  /** `X-Trace-ID` returned by Adjutor, when present. */
  traceId: string | undefined;
  rateLimit: RateLimitInfo;
}

/** Response whose body is the standard envelope around `TData`. */
export type AdjutorResult<TData = unknown> = Promise<AdjutorResponse<AdjutorEnvelope<TData>>>;

/** Per-call overrides. */
export interface RequestOptions {
  /**
   * Sent as `X-Request-ID` for tracing. It is NOT an idempotency key: reusing it
   * does not make a repeated write safe. Adjutor only keeps IDs matching
   * `^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$` and replaces any other with its own; the
   * response's `requestId` is always the one Adjutor used.
   */
  requestId?: string;
  timeoutMs?: number;
  signal?: AbortSignal;
  headers?: Record<string, string>;
}

export type QueryValue = string | number | boolean | undefined;
export type Query = Record<string, QueryValue>;
