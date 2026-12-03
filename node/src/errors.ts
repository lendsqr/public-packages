import type { LendsqrResponse, RateLimitInfo } from './types';

/** Shared across copies of the SDK, so the ESM and CommonJS builds recognize each other's errors. */
const ERROR_KINDS = Symbol.for('lendsqr/error-kinds');

/** The base class of every error that the SDK throws. `instanceof` works across the ESM and CommonJS builds. */
export class LendsqrError extends Error {
  override name = 'LendsqrError';

  constructor(message?: string, options?: ErrorOptions) {
    super(message, options);
    const kinds: string[] = [];
    for (let proto = new.target.prototype; proto !== Error.prototype; proto = Object.getPrototypeOf(proto)) {
      kinds.push(proto.constructor.name);
    }
    Object.defineProperty(this, ERROR_KINDS, { value: kinds });
  }

  static override [Symbol.hasInstance](value: unknown): boolean {
    const kinds = (value as { [ERROR_KINDS]?: string[] } | null)?.[ERROR_KINDS];
    return Array.isArray(kinds) ? kinds.includes(this.name) : Function.prototype[Symbol.hasInstance].call(this, value);
  }
}

/** A client option or a per-call option is not valid. Thrown before any request is sent. */
export class LendsqrConfigError extends LendsqrError {
  override name = 'LendsqrConfigError';
}

type ApiErrorDetails = LendsqrResponse<unknown> & { method: string; route: string };

/**
 * The API returned a status outside 2xx. `message` is the `message` from the response body when it has one. The SDK
 * does not interpret status codes, so check `status` and `body` yourself.
 */
export class LendsqrApiError extends LendsqrError {
  override name = 'LendsqrApiError';
  /** The HTTP method of the request. */
  readonly method: string;
  /** The route template, for example `/verification/bvn/:bvn`. It never holds the IDs of the request. */
  readonly route: string;
  /** The HTTP status code. */
  readonly status: number;
  /** The parsed response body, unchanged. */
  readonly body: unknown;
  /** The response headers, with lower-case names. */
  readonly headers: Record<string, string>;
  /** The `X-Request-ID` that the API used. */
  readonly requestId: string;
  /** The `X-Trace-ID` of the response, when the API sends one. */
  readonly traceId: string | undefined;
  /** The rate-limit headers of the response. */
  readonly rateLimit: RateLimitInfo;

  constructor(details: ApiErrorDetails) {
    const apiMessage = (details.body as { message?: unknown } | null)?.message;
    super(typeof apiMessage === 'string' ? apiMessage : `Lendsqr API responded with HTTP ${details.status}`);
    this.method = details.method;
    this.route = details.route;
    this.status = details.status;
    this.body = details.body;
    this.headers = details.headers;
    this.requestId = details.requestId;
    this.traceId = details.traceId;
    this.rateLimit = details.rateLimit;
  }
}

/** The API returned HTTP 429. Wait `rateLimit.retryAfter` seconds before you call again. */
export class LendsqrRateLimitError extends LendsqrApiError {
  override name = 'LendsqrRateLimitError';
}

/** Why no response arrived: a network error, the timeout, or a cancelled signal. */
export type TransportFailureReason = 'network' | 'timeout' | 'aborted';

interface TransportErrorDetails {
  reason: TransportFailureReason;
  method: string;
  route: string;
  requestId: string;
  cause: unknown;
}

/**
 * No response arrived, because of a network error, the timeout or a cancelled signal. After a timeout on a write,
 * The API can still complete the write. Look up its state before you call again. The original error is `cause`.
 */
export class LendsqrTransportError extends LendsqrError {
  override name = 'LendsqrTransportError';
  /** `network`, `timeout` or `aborted`. */
  readonly reason: TransportFailureReason;
  /** The HTTP method of the request. */
  readonly method: string;
  /** The route template. It never holds the IDs of the request. */
  readonly route: string;
  /** The `X-Request-ID` that the SDK sent. */
  readonly requestId: string;

  constructor(details: TransportErrorDetails) {
    super(transportMessage(details), { cause: details.cause });
    this.reason = details.reason;
    this.method = details.method;
    this.route = details.route;
    this.requestId = details.requestId;
  }
}

const transportMessage = ({ reason, method, route }: TransportErrorDetails) => {
  if (reason === 'timeout') return `Lendsqr API request timed out: ${method} ${route}`;
  if (reason === 'aborted') return `Lendsqr API request was aborted: ${method} ${route}`;
  return `Lendsqr API request failed before a response was received: ${method} ${route}`;
};
