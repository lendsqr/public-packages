import {
  LendsqrApiError,
  LendsqrConfigError,
  LendsqrError,
  LendsqrRateLimitError,
  LendsqrTransportError,
  type TransportFailureReason
} from './errors';
import type { LendsqrResponse, Query, RateLimitInfo, RequestOptions } from './types';

/** The production Lendsqr API v2 base URL. */
export const DEFAULT_BASE_URL = 'https://adjutor.lendsqr.com/v2';
/** The default timeout in milliseconds, for the whole request. */
export const DEFAULT_TIMEOUT_MS = 30_000;
/** Largest delay `setTimeout` accepts; anything above fires immediately. */
const MAX_TIMEOUT_MS = 2_147_483_647;

/** Options for {@link Lendsqr}. */
export interface LendsqrClientOptions {
  /** Your secret key. The default is the `LENDSQR_SECRET_KEY` environment variable. */
  apiKey?: string;
  /** The API base URL. The default is `LENDSQR_BASE_URL`, then `https://adjutor.lendsqr.com/v2`. */
  baseUrl?: string;
  /** The timeout in milliseconds for the whole request. The default is 30,000. */
  timeoutMs?: number;
  /** Headers to send on every call. They cannot replace `Authorization` or `X-Request-ID`. */
  headers?: Record<string, string>;
  /** Returns the `X-Request-ID` for each call. The default is `crypto.randomUUID()`. */
  requestIdProvider?: () => string;
  /** A custom `fetch`, for example to use a proxy. The default is the global `fetch`. */
  fetch?: typeof fetch;
  /** Receives an event for each request, response and transport failure. See {@link DiagnosticEvent}. */
  onDiagnostic?: (event: DiagnosticEvent) => void;
}

type DiagnosticBase = { method: string; route: string; requestId: string };

/**
 * An event for the `onDiagnostic` hook. `route` is the route template, for example `/verification/bvn/:bvn`, so IDs
 * in the path never reach the hook. Credential headers are redacted, and events never include bodies or query values.
 */
export type DiagnosticEvent = DiagnosticBase &
  (
    | { type: 'request'; headers: Record<string, string> }
    | { type: 'response'; status: number; durationMs: number }
    | { type: 'error'; reason: TransportFailureReason; durationMs: number }
  );

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface RoutePath {
  route: string;
  path: string;
}

export interface TransportRequest extends RoutePath {
  method: HttpMethod;
  query?: Query;
  body?: object | FormData;
}

/**
 * Fills each `:name` in the template with the URL-encoded parameter. The template, not the path,
 * goes into diagnostics events and error messages, so IDs such as BVNs never reach logs.
 */
export const route = (template: string, params: Record<string, string | number>): RoutePath => ({
  route: template,
  path: template.replace(/:(\w+)/g, (_, name: string) => encodeURIComponent(String(params[name])))
});

export const joinPath = (slashPath: string) => slashPath.split('/').filter(Boolean).map(encodeURIComponent).join('/');

/** `encodeURIComponent` leaves dots alone, so a `.` or `..` segment would reach a different endpoint. */
const assertSafePath = (requestPath: string) => {
  if (requestPath.split('/').slice(1).some(segment => segment === '' || segment === '.' || segment === '..')) {
    throw new LendsqrError('Path parameters and data paths must not be empty, "." or "..".');
  }
};

const assertTimeout = (timeoutMs: number, name: string) => {
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0 || timeoutMs > MAX_TIMEOUT_MS) {
    throw new LendsqrConfigError(`${name} must be between 1 and ${MAX_TIMEOUT_MS} milliseconds.`);
  }
};

const readEnv = (name: string): string | undefined => globalThis.process?.env?.[name] || undefined;

const parseBaseUrl = (baseUrl: string) => {
  const url = URL.canParse(baseUrl) ? new URL(baseUrl) : undefined;
  if (!url || !['http:', 'https:'].includes(url.protocol) || url.search || url.hash || url.username || url.password) {
    throw new LendsqrConfigError('options.baseUrl must be an http(s) URL without query, hash or credentials.');
  }
  return url.toString().replace(/\/+$/, '');
};

export class Transport {
  // ES private so the key never shows up in JSON.stringify or console.log of the client.
  readonly #apiKey: string;
  readonly #baseUrl: string;
  readonly #timeoutMs: number;
  readonly #headers: Record<string, string>;
  readonly #requestIdProvider: () => string;
  readonly #fetch: typeof fetch;
  readonly #onDiagnostic: LendsqrClientOptions['onDiagnostic'];

  constructor(options: LendsqrClientOptions = {}) {
    const apiKey = (options.apiKey ?? readEnv('LENDSQR_SECRET_KEY') ?? '').trim();
    if (!apiKey) {
      throw new LendsqrConfigError('A Lendsqr secret key is required. Pass options.apiKey or set LENDSQR_SECRET_KEY.');
    }
    if (!/^[\x21-\x7E]+$/.test(apiKey)) {
      throw new LendsqrConfigError('options.apiKey contains characters that are not allowed in an HTTP header.');
    }
    const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    assertTimeout(timeoutMs, 'options.timeoutMs');
    const fetchImpl = options.fetch ?? globalThis.fetch;
    if (typeof fetchImpl !== 'function') {
      throw new LendsqrConfigError('No fetch implementation found. Use Node.js 20+ or pass options.fetch.');
    }

    this.#apiKey = apiKey;
    this.#baseUrl = parseBaseUrl(options.baseUrl ?? readEnv('LENDSQR_BASE_URL') ?? DEFAULT_BASE_URL);
    this.#timeoutMs = timeoutMs;
    this.#headers = options.headers ?? {};
    this.#requestIdProvider = options.requestIdProvider ?? (() => globalThis.crypto.randomUUID());
    this.#fetch = fetchImpl;
    this.#onDiagnostic = options.onDiagnostic;
  }

  async request<TBody>(req: TransportRequest, options: RequestOptions = {}): Promise<LendsqrResponse<TBody>> {
    assertSafePath(req.path);
    const timeoutMs = options.timeoutMs ?? this.#timeoutMs;
    assertTimeout(timeoutMs, 'timeoutMs');
    const requestId = options.requestId ?? this.#requestIdProvider();
    const url = this.#buildUrl(req.path, req.query);
    const isForm = req.body instanceof FormData;

    const headers = new Headers({ Accept: 'application/json' });
    if (req.body && !isForm) headers.set('Content-Type', 'application/json');
    for (const extra of [this.#headers, options.headers ?? {}]) {
      for (const [name, value] of Object.entries(extra)) headers.set(name, value);
    }
    headers.set('X-Request-ID', requestId);
    headers.set('Authorization', `Bearer ${this.#apiKey}`);

    const event = { method: req.method, route: req.route, requestId };
    this.#emit({ type: 'request', ...event, headers: redact(headers) });

    const timeoutReason = new DOMException(`Request timed out after ${timeoutMs} ms`, 'TimeoutError');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(timeoutReason), timeoutMs);
    const onCallerAbort = () => controller.abort(options.signal?.reason);
    if (options.signal?.aborted) onCallerAbort();
    options.signal?.addEventListener('abort', onCallerAbort, { once: true });
    const startedAt = Date.now();

    let response: Response;
    let text: string;
    try {
      controller.signal.throwIfAborted();
      response = await this.#fetch(url, {
        method: req.method,
        headers,
        signal: controller.signal,
        ...(req.body ? { body: req.body instanceof FormData ? req.body : JSON.stringify(req.body) } : {})
      });
      text = await readText(response, controller.signal);
    } catch (cause) {
      const reason: TransportFailureReason =
        controller.signal.reason === timeoutReason ? 'timeout' : controller.signal.aborted ? 'aborted' : 'network';
      this.#emit({ type: 'error', ...event, reason, durationMs: Date.now() - startedAt });
      throw new LendsqrTransportError({ reason, method: req.method, route: req.route, requestId, cause });
    } finally {
      clearTimeout(timer);
      options.signal?.removeEventListener('abort', onCallerAbort);
    }

    this.#emit({ type: 'response', ...event, status: response.status, durationMs: Date.now() - startedAt });

    const result: LendsqrResponse<TBody> = {
      body: parseBody(text, response.headers) as TBody,
      status: response.status,
      headers: Object.fromEntries(response.headers),
      requestId: response.headers.get('x-request-id') ?? requestId,
      traceId: response.headers.get('x-trace-id') ?? undefined,
      rateLimit: parseRateLimit(response.headers)
    };

    if (response.ok) return result;

    const details = { ...result, method: req.method, route: req.route };
    throw response.status === 429 ? new LendsqrRateLimitError(details) : new LendsqrApiError(details);
  }

  #emit(event: DiagnosticEvent) {
    try {
      this.#onDiagnostic?.(event);
    } catch {
      // A failing hook must not change the result of the request.
    }
  }

  #buildUrl(requestPath: string, query: Query | undefined) {
    const url = new URL(this.#baseUrl + requestPath);
    for (const [key, value] of Object.entries(query ?? {})) {
      if (value !== undefined) url.searchParams.set(key, String(value));
    }
    return url.toString();
  }
}

/** Honors the abort signal even when a custom fetch's stream ignores it. */
const readText = (response: Response, signal: AbortSignal) =>
  new Promise<string>((resolve, reject) => {
    const onAbort = () => reject(signal.reason);
    signal.addEventListener('abort', onAbort, { once: true });
    response
      .text()
      .then(resolve, reject)
      .finally(() => signal.removeEventListener('abort', onAbort));
  });

const JSON_CONTENT_TYPE = /^(application\/([\w.-]+\+)?json|text\/json)\s*(;|$)/;

const parseBody = (text: string, headers: Headers): unknown => {
  if (!text) return null;
  if (!JSON_CONTENT_TYPE.test(headers.get('content-type')?.toLowerCase() ?? '')) return text;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

const numberHeader = (headers: Headers, name: string) => {
  const value = headers.get(name)?.trim();
  return value && Number.isFinite(Number(value)) ? Number(value) : undefined;
};

const parseRateLimit = (headers: Headers): RateLimitInfo => ({
  limit: numberHeader(headers, 'x-ratelimit-limit'),
  remaining: numberHeader(headers, 'x-ratelimit-remaining'),
  reset: numberHeader(headers, 'x-ratelimit-reset'),
  retryAfter: numberHeader(headers, 'retry-after')
});

const SENSITIVE_HEADER = /authorization|cookie|token|secret|api-key|apikey|password/i;

const redact = (headers: Headers) =>
  Object.fromEntries([...headers].map(([name, value]) => [name, SENSITIVE_HEADER.test(name) ? '[REDACTED]' : value]));
