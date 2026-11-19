import { vi } from 'vitest';
import { AdjutorClient, type AdjutorClientOptions } from '../src';

export interface RecordedRequest {
  url: URL;
  method: string;
  /** Lower-cased header names, as sent on the wire. */
  headers: Record<string, string>;
  body: BodyInit | null | undefined;
}

export const jsonResponse = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...headers } });

/** Client whose fetch records each request and answers with `respond` (default: 200 success envelope). */
export const createTestClient = (
  respond: (request: RecordedRequest) => Response | Promise<Response> = () =>
    jsonResponse(200, { status: 'success', message: 'Successful', data: {} }),
  options: Partial<AdjutorClientOptions> = {}
) => {
  const requests: RecordedRequest[] = [];
  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const request: RecordedRequest = {
      url: new URL(String(input)),
      method: init?.method ?? 'GET',
      headers: Object.fromEntries(new Headers(init?.headers)),
      body: init?.body
    };
    requests.push(request);
    return respond(request);
  });
  const client = new AdjutorClient({
    apiKey: 'sk_test_secret',
    baseUrl: 'https://adjutor.test/v2',
    requestIdProvider: () => 'req-generated',
    fetch: fetchMock as typeof fetch,
    ...options
  });
  return { client, requests, fetchMock };
};
