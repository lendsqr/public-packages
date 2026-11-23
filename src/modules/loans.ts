import type { LoanRecord } from '../records';
import { path } from '../transport';
import type { RequestOptions } from '../types';
import { type Id, Module } from './module';

export type TenorPeriod = 'days' | 'weeks' | 'months' | 'quarters' | 'years';

export interface ScoreCustomerInput {
  product_id: number;
  bvn: string;
  requested_amount: number;
  user_id?: number;
  location?: string | null;
}

export interface LoanScheduleInput {
  /** ISO date. */
  due_date: string;
  principal: number;
  interest: number;
  fees?: number;
  penalty?: number;
  principal_paid?: number;
  interest_paid?: number;
  fees_paid?: number;
  penalty_paid?: number;
  paid_date?: string | null;
  status?: 'pending';
}

interface BookLoanFields {
  requested_amount: number;
  proposed_tenor: number;
  proposed_tenor_period?: TenorPeriod;
  product_id?: number;
  nin?: string;
  address?: string;
  purpose?: string | null;
  marital_status?: string | null;
  no_of_dependent?: string | null;
  type_of_residence?: string | null;
  educational_attainment?: string | null;
  sector_of_employment?: string | null;
  monthly_net_income?: string | null;
  employment_status?: string | null;
  proposed_payday?: string;
  work_start_date?: string | null;
  work_email?: string | null;
  current_employer?: unknown;
  employment_category?: unknown;
  meta?: unknown;
  equity_contribution?: number;
  /** Defaults to `bank`. */
  disburse_to?: string;
  attributes?: Record<string, unknown>;
  location?: string | null;
  card_id?: number | null;
  mandate_id?: number | null;
  bank_account_id?: number | null;
  schedules?: LoanScheduleInput[];
  group_id?: number | null;
  office_id?: number | null;
  manager_id?: number | null;
}

/** Identify the borrower by exactly one of `bvn` or `user_id`. */
export type BookLoanInput = BookLoanFields & ({ bvn: string; user_id?: never } | { user_id: number; bvn?: never });

export interface ApproveLoanInput {
  bank_account_id?: number | null;
  beneficiary_id?: number | string | null;
  account_number?: string | null;
  bank_code?: string | null;
  account_name?: string | null;
  bank_name?: string | null;
  disbursement_provider?: string | null;
  approval_id?: string | null;
  beneficiary_email?: string | null;
  beneficiary_phone_number?: string | null;
  attributes?: Record<string, unknown>;
  meta?: unknown;
  principal?: number;
  tenor?: number;
  interest?: number;
  nin_override?: string | null;
}

export interface RepayLoanInput {
  amount: number;
  card_id?: number;
  user_id?: number;
  bank_account_id?: number | null;
  mandate_id?: number | null;
  use_wallet?: boolean;
  external?: boolean;
  external_channel?: string | null;
  external_reference?: string | null;
  external_transaction_date?: string | null;
  external_reference_file?: string | null;
  batch_id?: string;
  comments?: string;
  token?: string;
  collection_provider?: string | null;
}

export interface RequestLoanInput {
  user_id: number;
  /** Loan token (JWT) from the loan offer. */
  token: string;
  card_id?: number;
  guarantor_id?: number;
  mandate_id?: number;
  bank_account_id?: number;
  group_id?: number;
  statement_id?: unknown;
  customer_type?: 'Individual' | 'Non-Individual';
  channel?: 'App' | 'web' | 'ussd' | 'external';
  deposit_amount?: number;
  wallet_id?: number;
  requested_amount?: number;
  proposed_tenor?: number;
  proposed_tenor_period?: TenorPeriod | Capitalize<TenorPeriod>;
}

export interface TerminateLoanInput {
  reason: string;
}

export interface ReverseRepaymentInput {
  /** Your reference for the reversal, up to 255 characters. */
  reversal_reference: string;
  reason: string;
  /** Payment provider that processed the original repayment. */
  provider: string;
  provider_reference: string;
  token?: string;
}

/**
 * Loan offer inputs depend on the product's scoring configuration; the SDK
 * passes them through unchanged.
 */
export type LoanOffersInput = Record<string, unknown>;

/** Loans. List endpoints take no filter or pagination options, because Adjutor does not forward them. */
export class LoansModule extends Module {
  /** `GET /loan-products` */
  listProducts(options?: RequestOptions) {
    return this.send('GET', '/loan-products', {}, options);
  }

  /**
   * `GET /loans/products`, an alias of `GET /loan-products`.
   * @deprecated Use `listProducts()`.
   */
  listProductsLegacy(options?: RequestOptions) {
    return this.send('GET', '/loans/products', {}, options);
  }

  /** `POST /customers/loans/score` */
  scoreCustomer(input: ScoreCustomerInput, options?: RequestOptions) {
    return this.send('POST', '/customers/loans/score', { body: input }, options);
  }

  /** `POST /customers/loan-offers` */
  getOffers(input: LoanOffersInput, options?: RequestOptions) {
    return this.send('POST', '/customers/loan-offers', { body: input }, options);
  }

  /** `POST /customers/loans-request`: accept an offer with its loan token. */
  request(input: RequestLoanInput, options?: RequestOptions) {
    return this.send('POST', '/customers/loans-request', { body: input }, options);
  }

  /** `POST /customers/loans` */
  book(input: BookLoanInput, options?: RequestOptions) {
    return this.send('POST', '/customers/loans', { body: input }, options);
  }

  /**
   * `GET /customers/loans/:id`, including schedules, fees, transactions and verifications.
   * If `loanId` matches a failed or abandoned loan request instead of a loan, Adjutor returns
   * only the request's overlapping fields (no `status_id`, `loan_amount` and so on). That is
   * why every `LoanRecord` field is optional.
   */
  getCustomerLoan(loanId: Id, options?: RequestOptions) {
    return this.send<LoanRecord>('GET', path`/customers/loans/${loanId}`, {}, options);
  }

  /** `GET /customers/:id/loans` */
  listForCustomer(customerId: Id, options?: RequestOptions) {
    return this.send('GET', path`/customers/${customerId}/loans`, {}, options);
  }

  /** `PUT /customers/loans/:id` */
  approve(loanId: Id, input: ApproveLoanInput = {}, options?: RequestOptions) {
    return this.send('PUT', path`/customers/loans/${loanId}`, { body: input }, options);
  }

  /** `POST /customers/loans/:id/repay` */
  repay(loanId: Id, input: RepayLoanInput, options?: RequestOptions) {
    return this.send('POST', path`/customers/loans/${loanId}/repay`, { body: input }, options);
  }

  /** `POST /loans/:loan_id/repayments/:transaction_id/reverse` */
  reverseRepayment(loanId: Id, transactionId: Id, input: ReverseRepaymentInput, options?: RequestOptions) {
    return this.send('POST', path`/loans/${loanId}/repayments/${transactionId}/reverse`, { body: input }, options);
  }

  /** `POST /loans/:id/terminate`. Adjutor sets the terminated status itself. */
  terminate(loanId: Id, input: TerminateLoanInput, options?: RequestOptions) {
    return this.send('POST', path`/loans/${loanId}/terminate`, { body: input }, options);
  }
}
