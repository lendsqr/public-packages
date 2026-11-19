import type { HttpMethod, Transport, TransportRequest } from '../transport';
import type { AdjutorEnvelope, AdjutorResult, RequestOptions } from '../types';

/** Path or body identifier. Adjutor accepts numeric IDs as numbers or digit strings. */
export type Id = string | number;

export abstract class Module {
  constructor(protected readonly transport: Transport) {}

  /** Calls an operation that answers with the standard `{ status, message, data }` envelope. */
  protected send<TData = unknown>(
    method: HttpMethod,
    requestPath: string,
    init: Pick<TransportRequest, 'query' | 'body'> = {},
    options?: RequestOptions
  ): AdjutorResult<TData> {
    return this.transport.request<AdjutorEnvelope<TData>>({ method, path: requestPath, ...init }, options);
  }
}
