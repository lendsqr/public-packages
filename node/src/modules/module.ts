import type { HttpMethod, RoutePath, Transport, TransportRequest } from '../transport';
import type { LendsqrEnvelope, LendsqrResult, RequestOptions } from '../types';

/** A record ID. The API accepts numeric IDs as numbers or strings. */
export type Id = string | number;

export abstract class Module {
  constructor(protected readonly transport: Transport) {}

  protected send<TData = unknown>(
    method: HttpMethod,
    target: string | RoutePath,
    init: Pick<TransportRequest, 'query' | 'body'> = {},
    options?: RequestOptions
  ): LendsqrResult<TData> {
    const { route, path } = typeof target === 'string' ? { route: target, path: target } : target;
    return this.transport.request<LendsqrEnvelope<TData>>({ method, route, path, ...init }, options);
  }
}
