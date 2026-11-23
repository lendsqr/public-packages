import type { AdjutorResponse, RateLimitInfo } from './types';

/** Shared across copies of the SDK, so the ESM and CommonJS builds recognize each other's errors. */
const ERROR_KINDS = Symbol.for('@lendsqr/adjutor-sdk/error-kinds');

export class AdjutorError extends Error {
  override name = 'AdjutorError';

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

export class AdjutorConfigError extends AdjutorError {
  override name = 'AdjutorConfigError';
}

type ApiErrorDetails = AdjutorResponse<unknown> & { method: string; path: string };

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

/** After a timeout, Adjutor can still complete the operation. Look it up before you repeat a write. */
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
