import type { RequestOptions } from '../types';
import { Module } from './module';

/** The page options of `profile.listAudit()`. */
export type ListAuditQuery = {
  page?: number;
  limit?: number;
};

/** Your organization's Adjutor wallet, pricing and audit log. */
export class ProfileModule extends Module {
  /**
   * Returns the balance of your organization's Adjutor wallet.
   *
   * Free. Global.
   */
  getWallet(options?: RequestOptions) {
    return this.send('GET', '/profile/wallet', {}, options);
  }

  /**
   * Lists the price of each Adjutor service for your organization.
   *
   * Free. Global.
   */
  listPricing(options?: RequestOptions) {
    return this.send('GET', '/profile/pricing', {}, options);
  }

  /**
   * Lists your organization's Adjutor calls, one page at a time.
   *
   * Free. Global.
   * @param query - `page` and `limit`.
   */
  listAudit(query: ListAuditQuery = {}, options?: RequestOptions) {
    return this.send('GET', '/profile/audit', { query }, options);
  }
}
