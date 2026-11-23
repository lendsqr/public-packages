import type { AdjutorResponse, RequestOptions } from '../types';
import { Module } from './module';

export interface StatusBody {
  status: 'operational' | 'degraded';
  data: { status: 'operational' | 'degraded' };
}

export class SystemModule extends Module {
  /** Health of Adjutor's upstream providers. */
  getStatus(options?: RequestOptions): Promise<AdjutorResponse<StatusBody>> {
    return this.transport.request<StatusBody>({ method: 'GET', path: '/status' }, options);
  }
}
