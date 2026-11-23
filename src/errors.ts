import type { AdjutorResponse, RateLimitInfo } from './types';

/** Shared across copies of the SDK, so the ESM and CommonJS builds recognise each other's errors. */
const ERROR_KINDS = Symbol.for('@lendsqr/adjutor-sdk/error-kinds');

export class AdjutorError extends Error {
  override name = 'AdjutorError';

  constructor(message?: string, options?: ErrorOptions) {
    super(message, options);
    // Every class in the chain, e.g. ['AdjutorRateLimitError', 'AdjutorApiError', 'AdjutorError'].
    const kinds: string[] = [];
    for (let proto = new.target.prototype; proto !== Error.prototype; proto = Object.getPrototypeOf(proto)) {
      kinds.push(proto.constructor.name);
    }
    Object.defineProperty(this, ERROR_KINDS, { value: kinds });
  }

  /**
   * `instanceof` works even when an error comes from the other build of this package
   * (for example, thrown by CommonJS code and checked in ESM code).
   */
  static override [Symbol.hasInstance](value: unknown): boolean {
    const kinds = (value as { [ERROR_KINDS]?: string[] } | null)?.[ERROR_KINDS];
    return Array.isArray(kinds) ? kinds.includes(this.name) : Function.prototype[Symbol.hasInstance].call(this, value);
  }
}

/** Invalid client configuration, raised before any request is sent. */
export class AdjutorConfigError extends AdjutorError {
  override name = 'AdjutorConfigError';
}

type ApiErrorDetails = AdjutorResponse<unknown> & { method: string; path: string };

/**
 * Adjutor answered with a non-2xx status. `body` is the unchanged response body;
 * the SDK does not reinterpret what the status means for your business flow.
 */
export class AdjutorApiError extends AdjutorError {
  override name = 'AdjutorApiError';
  readonly method: string;
  readonly path: string;
  readonly status: number;
  readonly body: unknown;
  readonly headers: Record<string, string>;
  readonly requestId: string;
  readonly traceId: string | undefined;
  readonly rateLimit: RateLimitInfo;

  constructor(details: ApiErrorDetails) {
    const apiMessage = (details.body as { message?: unknown } | null)?.message;
    super(typeof apiMessage === 'string' ? apiMessage : `Adjutor responded with HTTP ${details.status}`);
    this.method = details.method;
    this.path = details.path;
    this.status = details.status;
    this.body = details.body;
    this.headers = details.headers;
    this.requestId = details.requestId;
    this.traceId = details.traceId;
    this.rateLimit = details.rateLimit;
  }
}

/** HTTP 429. Check `rateLimit.retryAfter` before making a new request. */
export class AdjutorRateLimitError extends AdjutorApiError {
  override name = 'AdjutorRateLimitError';
}

export type TransportFailureReason = 'network' | 'timeout' | 'aborted';

interface TransportErrorDetails {
  reason: TransportFailureReason;
  method: string;
  path: string;
  requestId: string;
  cause: unknown;
}

/**
 * No HTTP response was received. After a timeout the API may still have
 * completed the operation, so check before repeating a write.
 */
export class AdjutorTransportError extends AdjutorError {
  override name = 'AdjutorTransportError';
  readonly reason: TransportFailureReason;
  readonly method: string;
  readonly path: string;
  readonly requestId: string;

  constructor(details: TransportErrorDetails) {
    super(transportMessage(details), { cause: details.cause });
    this.reason = details.reason;
    this.method = details.method;
    this.path = details.path;
    this.requestId = details.requestId;
  }
}

const transportMessage = ({ reason, method, path }: TransportErrorDetails) => {
  if (reason === 'timeout') return `Adjutor request timed out: ${method} ${path}`;
  if (reason === 'aborted') return `Adjutor request was aborted: ${method} ${path}`;
  return `Adjutor request failed before a response was received: ${method} ${path}`;
};
