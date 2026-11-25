export interface LendsqrEnvelope<TData = unknown> {
  status: string;
  message: string;
  data: TData;
  meta?: LendsqrBillingMeta;
  [key: string]: unknown;
}

export interface LendsqrBillingMeta {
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

export interface LendsqrResponse<TBody> {
  body: TBody;
  status: number;
  headers: Record<string, string>;
  requestId: string;
  traceId: string | undefined;
  rateLimit: RateLimitInfo;
}

export type LendsqrResult<TData = unknown> = Promise<LendsqrResponse<LendsqrEnvelope<TData>>>;

export interface RequestOptions {
  requestId?: string;
  timeoutMs?: number;
  signal?: AbortSignal;
  headers?: Record<string, string>;
}

export type QueryValue = string | number | boolean | undefined;
export type Query = Record<string, QueryValue>;
