import type { PageInfo, WalletRecord, WalletTransactionRecord } from '../records';
import { route } from '../transport';
import type { RequestOptions } from '../types';
import { type Id, Module } from './module';

export type ListWalletTransactionsQuery = {
  page?: number;
  limit?: number;
  since?: string;
};

export class WalletsModule extends Module {
  listForCustomer(customerId: Id, options?: RequestOptions) {
    return this.send<{ wallets: WalletRecord[] }>('GET', route('/customers/:customerId/wallets', { customerId }), {}, options);
  }

  listTransactions(customerId: Id, walletId: Id, query: ListWalletTransactionsQuery = {}, options?: RequestOptions) {
    return this.send<{ transactions: WalletTransactionRecord[]; page_info: PageInfo }>(
      'GET',
      route('/customers/:customerId/wallets/:walletId/transactions', { customerId, walletId }),
      { query },
      options
    );
  }
}
