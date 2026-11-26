import type { HttpMethod, Transport, TransportRequest } from '../transport';
import type { LendsqrEnvelope, LendsqrResult, RequestOptions } from '../types';

export type Id = string | number;

export abstract class Module {
  constructor(protected readonly transport: Transport) {}

  protected send<TData = unknown>(
    method: HttpMethod,
    requestPath: string,
    init: Pick<TransportRequest, 'query' | 'body'> = {},
    options?: RequestOptions
  ): LendsqrResult<TData> {
    return this.transport.request<LendsqrEnvelope<TData>>({ method, path: requestPath, ...init }, options);
  }
}
