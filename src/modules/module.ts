import type { HttpMethod, Transport, TransportRequest } from '../transport';
import type { AdjutorEnvelope, AdjutorResult, RequestOptions } from '../types';

export type Id = string | number;

export abstract class Module {
  constructor(protected readonly transport: Transport) {}

  protected send<TData = unknown>(
    method: HttpMethod,
    requestPath: string,
    init: Pick<TransportRequest, 'query' | 'body'> = {},
    options?: RequestOptions
  ): AdjutorResult<TData> {
    return this.transport.request<AdjutorEnvelope<TData>>({ method, path: requestPath, ...init }, options);
  }
}
