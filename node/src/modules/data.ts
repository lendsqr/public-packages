import type { PageInfo } from '../records';
import { joinPath } from '../transport';
import type { LendsqrResponse, Query, QueryValue, RequestOptions } from '../types';
import { Module } from './module';

/** The global Notitia data paths, with the filter and sort columns of each one. */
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

/** A global Notitia data path that `data.fetch()` accepts. */
export type DataPath = keyof DataDefinitions;

type PageQuery = {
  orderdir?: 'asc' | 'desc' | 'ASC' | 'DESC';
  page?: number;
  limit?: number;
};

/** The query of `data.fetch()`: the filter columns of the path, `orderby`, `orderdir`, `page` and `limit`. */
export type DataQuery<P extends DataPath> = PageQuery & {
  orderby?: DataDefinitions[P]['sort'];
} & Partial<Record<DataDefinitions[P]['filters'], string | number>>;

/** The query of `data.fetchCustom()`. Filter and sort columns are not checked. */
export interface CustomDataQuery extends PageQuery {
  orderby?: string;
  [filter: string]: QueryValue;
}

/** The Notitia response body: one page of rows and the page information. */
export interface DataBody<TRow> {
  success: boolean;
  data: TRow[];
  meta: PageInfo;
}

/** A data path that your organization can read, from `data.listOptions()`. */
export interface DataOption {
  name: string;
  description: string;
  path: string;
}

/** Notitia data: your organization's records as paginated tables. */
export class DataModule extends Module {
  /**
   * Returns one page of a global data path.
   *
   * Free. Global. The body has `success`, `data` and `meta`.
   * The `meta` object has `page`, `limit`, `total` and `total_pages`.
   * Adjutor returns only your organization's rows.
   * @param definitionPath - A global data path, for example `"/loans"`.
   * @param query - Filter columns of the path, plus `orderby`, `orderdir`, `page` and `limit`.
   */
  fetch<P extends DataPath, TRow = Record<string, unknown>>(
    definitionPath: P,
    query: DataQuery<P> = {},
    options?: RequestOptions
  ): Promise<LendsqrResponse<DataBody<TRow>>> {
    return this.#get(definitionPath, query, options);
  }

  /**
   * Lists the data paths that your organization can read, with their descriptions.
   *
   * Free. Global.
   */
  listOptions(query: DataQuery<'/options'> = {}, options?: RequestOptions) {
    return this.fetch<'/options', DataOption>('/options', query, options);
  }

  /**
   * Returns one page of a data path that exists only for your organization, such as
   * `/remita/loan-products`.
   *
   * Free. Global.
   * @param definitionPath - The data path.
   * @param query - Filter columns, plus `orderby`, `orderdir`, `page` and `limit`.
   */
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
