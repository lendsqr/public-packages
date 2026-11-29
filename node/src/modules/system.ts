import type { LendsqrResponse, RequestOptions } from '../types';
import { Module } from './module';

export interface StatusBody {
  status: 'operational' | 'degraded';
  data: { status: 'operational' | 'degraded' };
}

export class SystemModule extends Module {
  getStatus(options?: RequestOptions): Promise<LendsqrResponse<StatusBody>> {
    return this.transport.request<StatusBody>({ method: 'GET', route: '/status', path: '/status' }, options);
  }
}
