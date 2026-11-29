import type { PageInfo } from '../records';
import { joinPath } from '../transport';
import type { LendsqrResponse, Query, QueryValue, RequestOptions } from '../types';
import { Module } from './module';

export interface DataDefinitions {
  '/analytics/loans': { filters: 'month'; sort: 'month' };
  '/bank-accounts': {
    filters: 'user_id' | 'account_number' | 'bank_code' | 'created_on' | 'modified_on';
    sort: 'created_on';
  };
  '/cards': { filters: 'user_id' | 'card_type'; sort: never };
  '/direct-debit-mandates': { filters: never; sort: 'created_on' };
  '/disbursements/accounts': { filters: never; sort: 'created_on' };
  '/disbursements/transactions': { filters: 'transaction_date'; sort: 'transaction_date' };
  '/documents': { filters: never; sort: 'created_on' };
  '/loan-requests': { filters: 'loan_id' | 'user_id' | 'created_on' | 'modified_on'; sort: 'created_on' };
  '/loans': { filters: 'id' | 'user_id' | 'approved_on' | 'status'; sort: 'user_id' | 'created_on' };
  '/loans/schedules': { filters: 'loan_id' | 'user_id' | 'created_on' | 'modified_on'; sort: 'user_id' | 'created_on' };
  '/loans/transactions': {
    filters: 'loan_id' | 'user_id' | 'product_id' | 'created_on' | 'modified_on' | 'transaction_date';
    sort: 'user_id' | 'created_on';
  };
  '/options': { filters: never; sort: 'name' };
  '/transactions': { filters: 'user_id' | 'created_on' | 'modified_on'; sort: 'user_id' | 'created_on' };
  '/users': { filters: 'created_on' | 'age' | 'phone_number' | 'modified_on'; sort: 'created_on' | 'bvn' };
  '/wallets': { filters: 'created_on' | 'account_balance' | 'modified_on'; sort: 'created_on' };
}

export type DataPath = keyof DataDefinitions;

type PageQuery = {
  orderdir?: 'asc' | 'desc' | 'ASC' | 'DESC';
  page?: number;
  limit?: number;
};

export type DataQuery<P extends DataPath> = PageQuery & {
  orderby?: DataDefinitions[P]['sort'];
} & Partial<Record<DataDefinitions[P]['filters'], string | number>>;

export interface CustomDataQuery extends PageQuery {
  orderby?: string;
  [filter: string]: QueryValue;
}

export interface DataBody<TRow> {
  success: boolean;
  data: TRow[];
  meta: PageInfo;
}

export interface DataOption {
  name: string;
  description: string;
  path: string;
}

export class DataModule extends Module {
  fetch<P extends DataPath, TRow = Record<string, unknown>>(
    definitionPath: P,
    query: DataQuery<P> = {},
    options?: RequestOptions
  ): Promise<LendsqrResponse<DataBody<TRow>>> {
    return this.#get(definitionPath, query, options);
  }

  listOptions(query: DataQuery<'/options'> = {}, options?: RequestOptions) {
    return this.fetch<'/options', DataOption>('/options', query, options);
  }

  fetchCustom<TRow = Record<string, unknown>>(
    definitionPath: string,
    query: CustomDataQuery = {},
    options?: RequestOptions
  ): Promise<LendsqrResponse<DataBody<TRow>>> {
    return this.#get(definitionPath, query, options);
  }

  #get<TRow>(definitionPath: string, query: Query, options: RequestOptions | undefined) {
    const path = `/data/${joinPath(definitionPath)}`;
    return this.transport.request<DataBody<TRow>>({ method: 'GET', route: path, path, query }, options);
  }
}
