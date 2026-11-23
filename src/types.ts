export interface AdjutorEnvelope<TData = unknown> {
  status: string;
  message: string;
  data: TData;
  meta?: AdjutorBillingMeta;
  [key: string]: unknown;
}

export interface AdjutorBillingMeta {
  currency?: string;
  cost?: number;
  [key: string]: unknown;
}

export interface RateLimitInfo {
  limit?: number | undefined;
  remaining?: number | undefined;
  /** Unix time in seconds when the current window resets. */
  reset?: number | undefined;
  /** Seconds to wait before a new request, sent with HTTP 429. */
  retryAfter?: number | undefined;
}

export interface AdjutorResponse<TBody> {
  body: TBody;
  status: number;
  headers: Record<string, string>;
  /** `X-Request-ID` returned by Adjutor, or the ID the SDK sent. */
  requestId: string;
  traceId: string | undefined;
  rateLimit: RateLimitInfo;
}

export type AdjutorResult<TData = unknown> = Promise<AdjutorResponse<AdjutorEnvelope<TData>>>;

export interface RequestOptions {
  /** Not an idempotency key. Adjutor replaces IDs that do not match `^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,127}$`. */
  requestId?: string;
  timeoutMs?: number;
  signal?: AbortSignal;
  headers?: Record<string, string>;
}

export type QueryValue = string | number | boolean | undefined;
export type Query = Record<string, QueryValue>;
