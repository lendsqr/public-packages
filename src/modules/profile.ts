import type { RequestOptions } from '../types';
import { Module } from './module';

export type ListAuditQuery = {
  page?: number;
  limit?: number;
};

export class ProfileModule extends Module {
  getWallet(options?: RequestOptions) {
    return this.send('GET', '/profile/wallet', {}, options);
  }

  listPricing(options?: RequestOptions) {
    return this.send('GET', '/profile/pricing', {}, options);
  }

  listAudit(query: ListAuditQuery = {}, options?: RequestOptions) {
    return this.send('GET', '/profile/audit', { query }, options);
  }
}
