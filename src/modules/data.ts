import type { PageInfo } from '../records';
import { joinPath } from '../transport';
import type { AdjutorResponse, Query, QueryValue, RequestOptions } from '../types';
import { Module } from './module';

/**
 * Global Notitia data definitions, available to every organisation and scoped to
 * your organisation by Adjutor. `filters` are the columns you can filter on
 * (equality, or by date with `YYYY-MM-DD`); `sort` are the columns `orderby` accepts.
 */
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
  /** Defaults to 1. */
  page?: number;
  /** Defaults to 100, capped at 1000. */
  limit?: number;
};

export type DataQuery<P extends DataPath> = PageQuery & {
  orderby?: DataDefinitions[P]['sort'];
} & Partial<Record<DataDefinitions[P]['filters'], string | number>>;

/** Query for a definition the SDK has no catalogue entry for. */
export interface CustomDataQuery extends PageQuery {
  orderby?: string;
  [filter: string]: QueryValue;
}

/** Notitia responses use `success` rather than the standard `status` envelope. */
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

/**
 * Notitia data under `GET /data/*`. Rows are untyped because each definition selects
 * its own columns; pass `TRow` if you know them.
 */
export class DataModule extends Module {
  /**
   * `GET /data/<path>` for a global definition. To type rows, pass the path first:
   * `fetch<'/loans', LoanRow>('/loans', …)`. A path with no definition throws `AdjutorApiError` (404).
   */
  fetch<P extends DataPath, TRow = Record<string, unknown>>(
    definitionPath: P,
    query: DataQuery<P> = {},
    options?: RequestOptions
  ): Promise<AdjutorResponse<DataBody<TRow>>> {
    return this.#get(definitionPath, query, options);
  }

  /** `GET /data/options`: the global definitions published to every organisation. */
  listOptions(query: DataQuery<'/options'> = {}, options?: RequestOptions) {
    return this.fetch<'/options', DataOption>('/options', query, options);
  }

  /**
   * `GET /data/<path>` for a definition published only to your organisation.
   * Ask Lendsqr for the path, filters and sort columns.
   */
  fetchCustom<TRow = Record<string, unknown>>(
    definitionPath: string,
    query: CustomDataQuery = {},
    options?: RequestOptions
  ): Promise<AdjutorResponse<DataBody<TRow>>> {
    return this.#get(definitionPath, query, options);
  }

  #get<TRow>(definitionPath: string, query: Query, options: RequestOptions | undefined) {
    return this.transport.request<DataBody<TRow>>({ method: 'GET', path: `/data/${joinPath(definitionPath)}`, query }, options);
  }
}
