import type { LendsqrResponse, RequestOptions } from '../types';
import { Module } from './module';

/** The body of `system.getStatus()`. */
export interface StatusBody {
  status: 'operational' | 'degraded';
  data: { status: 'operational' | 'degraded' };
}

/** API status. */
export class SystemModule extends Module {
  /**
   * Returns whether the Adjutor API is operational.
   *
   * Free. Global.
   */
  getStatus(options?: RequestOptions): Promise<LendsqrResponse<StatusBody>> {
    return this.transport.request<StatusBody>({ method: 'GET', route: '/status', path: '/status' }, options);
  }
}
