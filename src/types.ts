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
  reset?: number | undefined;
  retryAfter?: number | undefined;
}

export interface AdjutorResponse<TBody> {
  body: TBody;
  status: number;
  headers: Record<string, string>;
  requestId: string;
  traceId: string | undefined;
  rateLimit: RateLimitInfo;
}

export type AdjutorResult<TData = unknown> = Promise<AdjutorResponse<AdjutorEnvelope<TData>>>;

export interface RequestOptions {
  requestId?: string;
  timeoutMs?: number;
  signal?: AbortSignal;
  headers?: Record<string, string>;
}

export type QueryValue = string | number | boolean | undefined;
export type Query = Record<string, QueryValue>;
