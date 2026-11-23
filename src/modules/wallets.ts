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

export class WalletsModule extends Module {
  listForCustomer(customerId: Id, options?: RequestOptions) {
    return this.send<{ wallets: WalletRecord[] }>('GET', path`/customers/${customerId}/wallets`, {}, options);
  }

  /** Returns all of the customer's wallet transactions, not only this wallet's. Filter on `wallet_id`. */
  listTransactions(customerId: Id, walletId: Id, query: ListWalletTransactionsQuery = {}, options?: RequestOptions) {
    return this.send<{ transactions: WalletTransactionRecord[]; page_info: PageInfo }>(
      'GET',
      path`/customers/${customerId}/wallets/${walletId}/transactions`,
      { query },
      options
    );
  }
}
