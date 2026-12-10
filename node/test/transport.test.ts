import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  LendsqrApiError,
  Lendsqr,
  LendsqrConfigError,
  LendsqrRateLimitError,
  LendsqrTransportError,
  DEFAULT_BASE_URL,
  type DiagnosticEvent
} from '../src';
import { createTestClient, jsonResponse } from './helpers';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('client configuration', () => {
  it('requires an API secret key', () => {
    vi.stubEnv('LENDSQR_SECRET_KEY', '');
    expect(() => new Lendsqr()).toThrow(LendsqrConfigError);
    expect(() => new Lendsqr({ apiKey: '' })).toThrow(LendsqrConfigError);
    expect(() => new Lendsqr({ apiKey: '   ' })).toThrow(LendsqrConfigError);
  });

  it('reads the key and base URL from LENDSQR_SECRET_KEY and LENDSQR_BASE_URL', async () => {
    vi.stubEnv('LENDSQR_SECRET_KEY', 'sk_test_from_env');
    vi.stubEnv('LENDSQR_BASE_URL', 'https://env.test/v2');
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
      jsonResponse(200, { status: 'success', message: 'ok' })
    );
    await new Lendsqr({ fetch: fetchMock as typeof fetch }).reference.listBanks();
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe('https://env.test/v2/banks');
    expect(new Headers(fetchMock.mock.calls[0]?.[1]?.headers).get('authorization')).toBe('Bearer sk_test_from_env');
  });

  it('prefers explicit options over the environment', async () => {
    vi.stubEnv('LENDSQR_SECRET_KEY', 'sk_test_from_env');
    const { client, requests } = createTestClient();
    await client.reference.listBanks();
    expect(requests[0]?.headers.authorization).toBe('Bearer sk_test_secret');
  });

  it('rejects an invalid base URL or timeout', () => {
    for (const baseUrl of ['not a url', 'ftp://h.test/v2', 'https://h.test/v2?x=1', 'https://h.test/v2#f', 'https://u:p@h.test/v2']) {
      expect(() => new Lendsqr({ apiKey: 'k', baseUrl })).toThrow(LendsqrConfigError);
    }
    for (const timeoutMs of [0, -5, Infinity, 3e9]) {
      expect(() => new Lendsqr({ apiKey: 'k', timeoutMs })).toThrow(LendsqrConfigError);
    }
  });

  it('rejects a key that is not a valid header value, without echoing it', () => {
    const error = (() => {
      try {
        new Lendsqr({ apiKey: 'sk_live_SECRET\nX' });
      } catch (e) {
        return e as Error;
      }
    })();
    expect(error).toBeInstanceOf(LendsqrConfigError);
    expect(error?.message).not.toContain('SECRET');
  });

  it('keeps the API key out of serialised and inspected clients', async () => {
    const { inspect } = await import('node:util');
    const client = new Lendsqr({ apiKey: 'sk_live_SECRET' });
    expect(JSON.stringify(client)).not.toContain('SECRET');
    expect(inspect(client, { depth: 5 })).not.toContain('SECRET');
  });

  it('uses the public Lendsqr API v2 base URL by default', async () => {
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
      jsonResponse(200, { status: 'success', message: 'ok' })
    );
    const client = new Lendsqr({ apiKey: 'k', fetch: fetchMock as typeof fetch });
    await client.reference.listBanks();
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(`${DEFAULT_BASE_URL}/banks`);
  });

  it('joins base URLs with or without a trailing slash', async () => {
    const { client, requests } = createTestClient(undefined, { baseUrl: 'https://host.test/pecunia/adjutor/v2/' });
    await client.reference.listBanks();
    expect(requests[0]?.url.toString()).toBe('https://host.test/pecunia/adjutor/v2/banks');
  });
});

describe('request headers', () => {
  it('sends bearer auth, JSON content type and a generated request ID', async () => {
    const { client, requests } = createTestClient();
    await client.verification.resolveBankAccount({ account_number: '0123456789', bank_code: '058' });
    expect(requests[0]?.headers).toMatchObject({
      authorization: 'Bearer sk_test_secret',
      'content-type': 'application/json',
      accept: 'application/json',
      'x-request-id': 'req-generated'
    });
  });

  it('forwards a caller request ID and per-call headers', async () => {
    const { client, requests } = createTestClient();
    await client.reference.listBanks({ requestId: 'my-trace-1', headers: { 'X-Custom': 'yes' } });
    expect(requests[0]?.headers['x-request-id']).toBe('my-trace-1');
    expect(requests[0]?.headers['x-custom']).toBe('yes');
  });

  it('does not let default or per-call headers override Authorization', async () => {
    const { client, requests } = createTestClient(undefined, { headers: { Authorization: 'Bearer other' } });
    await client.reference.listBanks({ headers: { AUTHORIZATION: 'x', 'x-REQUEST-id': 'dup' } });
    expect(requests[0]?.headers.authorization).toBe('Bearer sk_test_secret');
    expect(requests[0]?.headers['x-request-id']).toBe('req-generated');
  });

  it('replaces SDK headers case-insensitively instead of merging them', async () => {
    const { client, requests } = createTestClient();
    await client.customers.update(1, { city: 'Yaba' }, { headers: { 'content-type': 'application/json; charset=utf-8' } });
    expect(requests[0]?.headers['content-type']).toBe('application/json; charset=utf-8');
  });

  it('generates a UUID request ID by default', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(200, { status: 'success', message: 'ok' }));
    const client = new Lendsqr({ apiKey: 'k', fetch: fetchMock as typeof fetch });
    const response = await client.reference.listBanks();
    expect(response.requestId).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('omits Content-Type on GET', async () => {
    const { client, requests } = createTestClient();
    await client.customers.list();
    expect(requests[0]?.headers['content-type']).toBeUndefined();
  });
});

describe('responses', () => {
  it('returns the unchanged body with status, headers, request and trace IDs', async () => {
    const body = { status: 'success', message: 'Successful', data: { name: 'ADA' }, meta: { cost: 10, currency: 'NGN' } };
    const { client } = createTestClient(() =>
      jsonResponse(200, body, { 'x-request-id': 'ADJ-server', 'x-trace-id': 'ADJ-server', 'x-ratelimit-remaining': '59' })
    );
    const response = await client.verification.getBvn('22222222222');
    expect(response.body).toEqual(body);
    expect(response.status).toBe(200);
    expect(response.requestId).toBe('ADJ-server');
    expect(response.traceId).toBe('ADJ-server');
    expect(response.headers['x-ratelimit-remaining']).toBe('59');
    expect(response.rateLimit).toEqual({ remaining: 59 });
  });

  it('preserves non-standard envelopes', async () => {
    const body = { success: true, data: [{ id: 1 }], meta: { page: 1, limit: 100, total: 1, total_pages: 1 } };
    const { client } = createTestClient(() => jsonResponse(200, body));
    const response = await client.data.fetch('/loans');
    expect(response.body).toEqual(body);
  });

  it('detects JSON content types case-insensitively, and only real JSON types', async () => {
    const body = JSON.stringify({ status: 'error', message: 'Invalid' });
    const responses = [
      new Response(body, { status: 200, headers: { 'content-type': 'APPLICATION/JSON; charset=UTF-8' } }),
      new Response(body, { status: 200, headers: { 'content-type': 'application/problem+json' } }),
      new Response('{"a":1}\n{"a":2}', { status: 200, headers: { 'content-type': 'application/jsonl' } })
    ];
    const { client } = createTestClient(() => responses.shift()!);
    expect((await client.reference.listBanks()).body).toEqual({ status: 'error', message: 'Invalid' });
    expect((await client.reference.listBanks()).body).toEqual({ status: 'error', message: 'Invalid' });
    expect(typeof (await client.reference.listBanks()).body).toBe('string');
  });

  it('keeps non-JSON and malformed JSON bodies as text, empty bodies as null', async () => {
    const responses = [
      new Response('plain', { status: 200, headers: { 'content-type': 'text/plain' } }),
      new Response('{oops', { status: 200, headers: { 'content-type': 'application/json' } }),
      new Response(null, { status: 204 })
    ];
    const { client } = createTestClient(() => responses.shift()!);
    expect((await client.reference.listBanks()).body).toBe('plain');
    expect((await client.reference.listBanks()).body).toBe('{oops');
    expect((await client.reference.listBanks()).body).toBeNull();
  });
});

describe('errors', () => {
  it('throws LendsqrApiError with the raw body and metadata for non-2xx', async () => {
    const body = { status: 'error', message: 'Invalid BVN' };
    const { client } = createTestClient(() => jsonResponse(400, body, { 'x-request-id': 'ADJ-1', 'x-trace-id': 'ADJ-1' }));
    const error = await client.verification.getBvn('1').catch(e => e);
    expect(error).toBeInstanceOf(LendsqrApiError);
    expect(error).toMatchObject({
      status: 400,
      body,
      message: 'Invalid BVN',
      requestId: 'ADJ-1',
      traceId: 'ADJ-1',
      method: 'GET',
      route: '/verification/bvn/:bvn'
    });
  });

  it('preserves 401, 402 and 403 responses as API errors', async () => {
    for (const status of [401, 402, 403]) {
      const { client } = createTestClient(() => jsonResponse(status, { status: 'error', message: `HTTP ${status}` }));
      const error = await client.profile.getWallet().catch(e => e);
      expect(error).toBeInstanceOf(LendsqrApiError);
      expect(error).not.toBeInstanceOf(LendsqrRateLimitError);
      expect(error.status).toBe(status);
    }
  });

  it('falls back to a generic message when the body has none', async () => {
    const { client } = createTestClient(() => new Response('Bad gateway', { status: 502 }));
    const error = await client.reference.listBanks().catch(e => e);
    expect(error.message).toBe('Lendsqr API responded with HTTP 502');
    expect(error.body).toBe('Bad gateway');
  });

  it('throws LendsqrRateLimitError with retry timing on 429', async () => {
    const { client } = createTestClient(() =>
      jsonResponse(
        429,
        { status: 'error', message: 'Too many requests, please try again later.' },
        { 'retry-after': '42', 'x-ratelimit-limit': '60', 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1700000000' }
      )
    );
    const error = await client.reference.listBanks().catch(e => e);
    expect(error).toBeInstanceOf(LendsqrRateLimitError);
    expect(error).toBeInstanceOf(LendsqrApiError);
    expect(error.rateLimit).toEqual({ limit: 60, remaining: 0, reset: 1700000000, retryAfter: 42 });
  });

  it('throws a network transport error with the cause', async () => {
    const cause = new TypeError('fetch failed');
    const { client } = createTestClient(() => {
      throw cause;
    });
    const error = await client.reference.listBanks({ requestId: 'r1' }).catch(e => e);
    expect(error).toBeInstanceOf(LendsqrTransportError);
    expect(error).toMatchObject({ reason: 'network', requestId: 'r1', method: 'GET', route: '/banks' });
    expect(error.cause).toBe(cause);
  });
});

const hangingFetch = (_input: RequestInfo | URL, init?: RequestInit) =>
  new Promise<Response>((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
  });

describe('timeouts and cancellation', () => {
  it('times out using the client timeout', async () => {
    const client = new Lendsqr({ apiKey: 'k', timeoutMs: 20, fetch: hangingFetch as typeof fetch });
    const error = await client.loans.book({ bvn: '22222222222', requested_amount: 1000, proposed_tenor: 1 }).catch(e => e);
    expect(error).toBeInstanceOf(LendsqrTransportError);
    expect(error.reason).toBe('timeout');
  });

  it('rejects an invalid per-call timeout before sending', async () => {
    const fetchMock = vi.fn(hangingFetch);
    const client = new Lendsqr({ apiKey: 'k', fetch: fetchMock as typeof fetch });
    for (const timeoutMs of [0, Infinity, 3e9]) {
      await expect(client.reference.listBanks({ timeoutMs })).rejects.toThrow(LendsqrConfigError);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('times out while reading a body whose stream ignores the signal', async () => {
    const stalledBody = new ReadableStream({ start() {} });
    const fetchStub = async () => new Response(stalledBody, { status: 200, headers: { 'content-type': 'application/json' } });
    const client = new Lendsqr({ apiKey: 'k', timeoutMs: 20, fetch: fetchStub as typeof fetch });
    const error = await client.reference.listBanks().catch(e => e);
    expect(error.reason).toBe('timeout');
    expect(error.cause).toBeInstanceOf(DOMException);
  });

  it('uses a per-call timeout override', async () => {
    const client = new Lendsqr({ apiKey: 'k', timeoutMs: 60_000, fetch: hangingFetch as typeof fetch });
    const error = await client.reference.listBanks({ timeoutMs: 10 }).catch(e => e);
    expect(error.reason).toBe('timeout');
  });

  it('reports caller cancellation as aborted', async () => {
    const client = new Lendsqr({ apiKey: 'k', fetch: hangingFetch as typeof fetch });
    const controller = new AbortController();
    const pending = client.reference.listBanks({ signal: controller.signal }).catch(e => e);
    controller.abort();
    expect((await pending).reason).toBe('aborted');
  });

  it('does not send a request with an already-aborted signal', async () => {
    const fetchMock = vi.fn(hangingFetch);
    const client = new Lendsqr({ apiKey: 'k', fetch: fetchMock as typeof fetch });
    const error = await client.reference.listBanks({ signal: AbortSignal.abort() }).catch(e => e);
    expect(error.reason).toBe('aborted');
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('retries', () => {
  it('never retries, whatever the failure', async () => {
    for (const respond of [
      () => jsonResponse(500, { status: 'error', message: 'boom' }),
      () => jsonResponse(503, { status: 'error', message: 'down' }),
      () => jsonResponse(429, { status: 'error', message: 'slow down' }, { 'retry-after': '1' }),
      () => {
        throw new TypeError('fetch failed');
      }
    ]) {
      const { client, fetchMock } = createTestClient(respond);
      await client.reference.listBanks().catch(() => undefined);
      await client.directDebit.debitMandate(1, { amount: 100, comments: 'x' }).catch(() => undefined);
      expect(fetchMock).toHaveBeenCalledTimes(2);
    }
  });
});

describe('diagnostics', () => {
  it('redacts credentials and never includes bodies', async () => {
    const events: DiagnosticEvent[] = [];
    const { client } = createTestClient(() => jsonResponse(200, { status: 'success', message: 'ok', data: { bvn: '222' } }), {
      onDiagnostic: event => events.push(event)
    });
    await client.verification.resolveBankAccount(
      { account_number: '0123456789', bank_code: '058' },
      { headers: { Cookie: 'session=1', 'Proxy-Authorization': 'Basic p', 'X-Auth-Token': 't' } }
    );
    const serialized = JSON.stringify(events);
    expect(events.map(e => e.type)).toEqual(['request', 'response']);
    expect(serialized).not.toContain('sk_test_secret');
    expect(serialized).not.toContain('session=1');
    expect(serialized).not.toContain('Basic p');
    expect(serialized).not.toContain('"t"');
    expect(serialized).not.toContain('0123456789');
    expect(serialized).not.toContain('"bvn"');
    expect(events[0]).toMatchObject({ headers: { authorization: '[REDACTED]', cookie: '[REDACTED]' } });
  });

  it('reports the route template, never the IDs in the path or the query', async () => {
    const events: DiagnosticEvent[] = [];
    const { client } = createTestClient(undefined, { onDiagnostic: event => events.push(event) });
    await client.verification.getBvn('22212345678');
    await client.data.fetch('/users', { phone_number: '+2348012345678' });
    expect(events.map(e => e.route)).toEqual(['/verification/bvn/:bvn', '/verification/bvn/:bvn', '/data/users', '/data/users']);
    expect(JSON.stringify(events)).not.toMatch(/22212345678|2348012345678/);
  });

  it('keeps IDs out of transport error messages', async () => {
    const { client } = createTestClient(() => {
      throw new TypeError('fetch failed');
    });
    const error = await client.verification.getNin('12345678901').catch(e => e);
    expect(error.message).toBe('Lendsqr API request failed before a response was received: GET /verification/nin/:nin');
    expect(JSON.stringify({ ...error, message: error.message })).not.toContain('12345678901');
  });

  it('ignores a throwing diagnostics hook and still cleans up', async () => {
    const controller = new AbortController();
    const added = vi.spyOn(controller.signal, 'addEventListener');
    const removed = vi.spyOn(controller.signal, 'removeEventListener');
    const { client } = createTestClient(undefined, {
      onDiagnostic: () => {
        throw new Error('logger down');
      }
    });
    const response = await client.loans.repay(1, { amount: 100 }, { signal: controller.signal });
    expect(response.status).toBe(200);
    expect(removed).toHaveBeenCalledTimes(added.mock.calls.length);
  });

  it('emits an error event on transport failure', async () => {
    const events: DiagnosticEvent[] = [];
    const { client } = createTestClient(
      () => {
        throw new TypeError('fetch failed');
      },
      { onDiagnostic: event => events.push(event) }
    );
    await client.reference.listBanks().catch(() => undefined);
    expect(events[1]).toMatchObject({ type: 'error', reason: 'network' });
  });
});
