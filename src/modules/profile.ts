import type { RequestOptions } from '../types';
import { Module } from './module';

export type ListAuditQuery = {
  /** Defaults to 1. */
  page?: number;
  /** Defaults to 10. */
  limit?: number;
};

export class ProfileModule extends Module {
  /** `GET /profile/wallet`: your organisation's Adjutor wallet. */
  getWallet(options?: RequestOptions) {
    return this.send('GET', '/profile/wallet', {}, options);
  }

  /** `GET /profile/pricing`: price per Adjutor service. */
  listPricing(options?: RequestOptions) {
    return this.send('GET', '/profile/pricing', {}, options);
  }

  /** `GET /profile/audit`: API call history. */
  listAudit(query: ListAuditQuery = {}, options?: RequestOptions) {
    return this.send('GET', '/profile/audit', { query }, options);
  }
}
