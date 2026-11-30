import type { PageInfo, WalletRecord, WalletTransactionRecord } from '../records';
import { route } from '../transport';
import type { RequestOptions } from '../types';
import { type Id, Module } from './module';

/** The page options of `wallets.listTransactions()`. `since` returns only later transactions. */
export type ListWalletTransactionsQuery = {
  page?: number;
  limit?: number;
  since?: string;
};

/** Customer wallets and wallet transactions. */
export class WalletsModule extends Module {
  /**
   * Lists a customer's wallets.
   *
   * Global. Pricing depends on your plan.
   * @param customerId - The customer ID.
   */
  listForCustomer(customerId: Id, options?: RequestOptions) {
    return this.send<{ wallets: WalletRecord[] }>('GET', route('/customers/:customerId/wallets', { customerId }), {}, options);
  }

  /**
   * Lists wallet transactions, one page at a time.
   *
   * Global. Pricing depends on your plan. Adjutor returns all of the customer's wallet transactions, for any
   * wallet ID. Filter on `wallet_id` yourself.
   * @param customerId - The customer ID.
   * @param walletId - The wallet ID from `listForCustomer()`.
   * @param query - `page`, `limit` and `since`.
   */
  listTransactions(customerId: Id, walletId: Id, query: ListWalletTransactionsQuery = {}, options?: RequestOptions) {
    return this.send<{ transactions: WalletTransactionRecord[]; page_info: PageInfo }>(
      'GET',
      route('/customers/:customerId/wallets/:walletId/transactions', { customerId, walletId }),
      { query },
      options
    );
  }
}
