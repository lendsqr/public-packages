import type { PageInfo, WalletRecord, WalletTransactionRecord } from '../records';
import { path } from '../transport';
import type { RequestOptions } from '../types';
import { type Id, Module } from './module';

export type ListWalletTransactionsQuery = {
  page?: number;
  limit?: number;
  /** Only transactions on or after this date (`YYYY-MM-DD`). */
  since?: string;
};

/**
 * Customer wallets. Wallet transfer (`POST /customers/:id/wallets/:walletId/transactions`)
 * is deliberately absent; see "Known limitations" in the README.
 */
export class WalletsModule extends Module {
  /** `GET /customers/:id/wallets` */
  listForCustomer(customerId: Id, options?: RequestOptions) {
    return this.send<{ wallets: WalletRecord[] }>('GET', path`/customers/${customerId}/wallets`, {}, options);
  }

  /**
   * `GET /customers/:id/wallets/:walletId/transactions`. Answers 404 when the wallet isn't the
   * customer's. The transactions returned are all of the customer's wallet transactions, not only
   * this wallet's; filter on `wallet_id` if the customer has more than one wallet.
   */
  listTransactions(customerId: Id, walletId: Id, query: ListWalletTransactionsQuery = {}, options?: RequestOptions) {
    return this.send<{ transactions: WalletTransactionRecord[]; page_info: PageInfo }>(
      'GET',
      path`/customers/${customerId}/wallets/${walletId}/transactions`,
      { query },
      options
    );
  }
}
