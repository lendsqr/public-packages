import {
  AdjutorApiError,
  AdjutorConfigError,
  AdjutorError,
  AdjutorRateLimitError,
  AdjutorTransportError,
  type TransportFailureReason
} from './errors';
import type { AdjutorResponse, Query, RateLimitInfo, RequestOptions } from './types';

export const DEFAULT_BASE_URL = 'https://adjutor.lendsqr.com/v2';
export const DEFAULT_TIMEOUT_MS = 30_000;
/** Largest delay `setTimeout` accepts; anything above fires immediately. */
const MAX_TIMEOUT_MS = 2_147_483_647;

export interface AdjutorClientOptions {
  /** Adjutor API secret key, sent as `Authorization: Bearer <apiKey>`. */
  apiKey: string;
  /** Defaults to `https://adjutor.lendsqr.com/v2`. Must be http(s), without query, hash or credentials. */
  baseUrl?: string;
  /** Defaults to 30 seconds. Covers the whole request, including reading the body. */
  timeoutMs?: number;
  /** Sent on every request. Cannot override `Authorization` or `X-Request-ID`. */
  headers?: Record<string, string>;
  /** Generates `X-Request-ID` when a call does not pass one. Defaults to a UUID. */
  requestIdProvider?: () => string;
  /** Custom fetch implementation, for example to add a proxy agent. */
  fetch?: typeof fetch;
  /**
   * Opt-in diagnostics. Events carry redacted headers and never include
   * request or response bodies. Errors thrown by the hook are ignored.
   */
  onDiagnostic?: (event: DiagnosticEvent) => void;
}

type DiagnosticBase = { method: string; url: string; requestId: string };

export type DiagnosticEvent = DiagnosticBase &
  (
    | { type: 'request'; headers: Record<string, string> }
    | { type: 'response'; status: number; durationMs: number }
    | { type: 'error'; reason: TransportFailureReason; durationMs: number }
  );

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface TransportRequest {
  method: HttpMethod;
  /** Public Adjutor path relative to the base URL, built with `path` or `joinPath`. */
  path: string;
  query?: Query;
  /** JSON-serialised unless it is `FormData`. */
  body?: object | FormData;
}

/** Tagged template that URL-encodes every interpolated path segment. */
export const path = (strings: TemplateStringsArray, ...segments: Array<string | number>) =>
  strings.reduce((out, part, i) => out + part + (i < segments.length ? encodeURIComponent(String(segments[i])) : ''), '');

/** Encodes a slash-separated path such as a Notitia definition path, ignoring leading, trailing and repeated slashes. */
export const joinPath = (slashPath: string) => slashPath.split('/').filter(Boolean).map(encodeURIComponent).join('/');

/**
 * Empty, `.` and `..` segments would make URL resolution reach a different endpoint
 * (`encodeURIComponent` leaves dots alone), so such paths are refused.
 */
const assertSafePath = (requestPath: string) => {
  if (requestPath.split('/').slice(1).some(segment => segment === '' || segment === '.' || segment === '..')) {
    throw new AdjutorError('Path parameters and data paths must not be empty, "." or "..".');
  }
};

const assertTimeout = (timeoutMs: number, name: string) => {
  if (!Number.isFinite(timeoutMs) || timeoutMs <= 0 || timeoutMs > MAX_TIMEOUT_MS) {
    throw new AdjutorConfigError(`${name} must be between 1 and ${MAX_TIMEOUT_MS} milliseconds.`);
  }
};

const parseBaseUrl = (baseUrl: string) => {
  const url = URL.canParse(baseUrl) ? new URL(baseUrl) : undefined;
  if (!url || !['http:', 'https:'].includes(url.protocol) || url.search || url.hash || url.username || url.password) {
    throw new AdjutorConfigError('options.baseUrl must be an http(s) URL without query, hash or credentials.');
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
  readonly #onDiagnostic: AdjutorClientOptions['onDiagnostic'];

  constructor(options: AdjutorClientOptions) {
    const apiKey = typeof options.apiKey === 'string' ? options.apiKey.trim() : '';
    if (!apiKey) throw new AdjutorConfigError('An Adjutor API secret key is required (options.apiKey).');
    if (!/^[\x21-\x7E]+$/.test(apiKey)) {
      throw new AdjutorConfigError('options.apiKey contains characters that are not allowed in an HTTP header.');
    }
    const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    assertTimeout(timeoutMs, 'options.timeoutMs');
    const fetchImpl = options.fetch ?? globalThis.fetch;
    if (typeof fetchImpl !== 'function') {
      throw new AdjutorConfigError('No fetch implementation found. Use Node.js 20+ or pass options.fetch.');
    }

    this.#apiKey = apiKey;
    this.#baseUrl = parseBaseUrl(options.baseUrl ?? DEFAULT_BASE_URL);
    this.#timeoutMs = timeoutMs;
    this.#headers = options.headers ?? {};
    this.#requestIdProvider = options.requestIdProvider ?? (() => globalThis.crypto.randomUUID());
    this.#fetch = fetchImpl;
    this.#onDiagnostic = options.onDiagnostic;
  }

  async request<TBody>(req: TransportRequest, options: RequestOptions = {}): Promise<AdjutorResponse<TBody>> {
    assertSafePath(req.path);
    const timeoutMs = options.timeoutMs ?? this.#timeoutMs;
    assertTimeout(timeoutMs, 'timeoutMs');
    const requestId = options.requestId ?? this.#requestIdProvider();
    const url = this.#buildUrl(req.path, req.query);
    const isForm = req.body instanceof FormData;

    // Headers.set is case-insensitive, so later values replace earlier ones instead of being merged.
    const headers = new Headers({ Accept: 'application/json' });
    if (req.body && !isForm) headers.set('Content-Type', 'application/json');
    for (const extra of [this.#headers, options.headers ?? {}]) {
      for (const [name, value] of Object.entries(extra)) headers.set(name, value);
    }
    headers.set('X-Request-ID', requestId);
    headers.set('Authorization', `Bearer ${this.#apiKey}`);

    this.#emit({ type: 'request', method: req.method, url, requestId, headers: redact(headers) });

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
      this.#emit({ type: 'error', method: req.method, url, requestId, reason, durationMs: Date.now() - startedAt });
      throw new AdjutorTransportError({ reason, method: req.method, path: req.path, requestId, cause });
    } finally {
      clearTimeout(timer);
      options.signal?.removeEventListener('abort', onCallerAbort);
    }

    this.#emit({ type: 'response', method: req.method, url, requestId, status: response.status, durationMs: Date.now() - startedAt });

    const result: AdjutorResponse<TBody> = {
      body: parseBody(text, response.headers) as TBody,
      status: response.status,
      headers: Object.fromEntries(response.headers),
      requestId: response.headers.get('x-request-id') ?? requestId,
      traceId: response.headers.get('x-trace-id') ?? undefined,
      rateLimit: parseRateLimit(response.headers)
    };

    if (response.ok) return result;

    const details = { ...result, method: req.method, path: req.path };
    throw response.status === 429 ? new AdjutorRateLimitError(details) : new AdjutorApiError(details);
  }

  /** A throwing diagnostics hook must never change the outcome of a request. */
  #emit(event: DiagnosticEvent) {
    try {
      this.#onDiagnostic?.(event);
    } catch {
      // Ignored on purpose; see AdjutorClientOptions.onDiagnostic.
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

/** Reads the body, honouring the abort signal even if a custom fetch's stream ignores it. */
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

/** JSON when the API says so; otherwise (or if it is malformed) the raw text. Empty bodies are `null`. */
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

/** Adjutor's rate limiter (express-rate-limit 7) sends the legacy `X-RateLimit-*` headers. */
const parseRateLimit = (headers: Headers): RateLimitInfo => ({
  limit: numberHeader(headers, 'x-ratelimit-limit'),
  remaining: numberHeader(headers, 'x-ratelimit-remaining'),
  reset: numberHeader(headers, 'x-ratelimit-reset'),
  retryAfter: numberHeader(headers, 'retry-after')
});

const SENSITIVE_HEADER = /authorization|cookie|token|secret|api-key|apikey|password/i;

const redact = (headers: Headers) =>
  Object.fromEntries([...headers].map(([name, value]) => [name, SENSITIVE_HEADER.test(name) ? '[REDACTED]' : value]));
