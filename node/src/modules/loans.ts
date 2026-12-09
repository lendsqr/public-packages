import type { LoanRecord } from '../records';
import { route } from '../transport';
import type { RequestOptions } from '../types';
import { type Id, Module } from './module';

/** The unit of a loan tenor. */
export type TenorPeriod = 'days' | 'weeks' | 'months' | 'quarters' | 'years';

/** The input of `loans.scoreCustomer()`. */
export interface ScoreCustomerInput {
  product_id: number;
  bvn: string;
  requested_amount: number;
  user_id?: number;
  location?: string | null;
}

/** One repayment in a custom loan schedule. */
export interface LoanScheduleInput {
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

/** The input of `loans.book()`. Pass either `bvn` or `user_id`, not both. */
export type BookLoanInput = BookLoanFields & ({ bvn: string; user_id?: never } | { user_id: number; bvn?: never });

/** The disbursement details for `loans.approve()`. */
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

/** The input of `loans.repay()`. */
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

/** The input of `loans.request()`. */
export interface RequestLoanInput {
  user_id: number;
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

/** The input of `loans.terminate()`. */
export interface TerminateLoanInput {
  reason: string;
}

/** The input of `loans.reverseRepayment()`. */
export interface ReverseRepaymentInput {
  reversal_reference: string;
  reason: string;
  provider: string;
  provider_reference: string;
  token?: string;
}

/** The fields that your loan products need to compute offers. */
export type LoanOffersInput = Record<string, unknown>;

/** Loan products, scoring, offers, booking, approval, repayment and termination. */
export class LoansModule extends Module {
  /**
   * Lists your organization's loan products.
   *
   * Global. Your subscription plan covers it.
   */
  listProducts(options?: RequestOptions) {
    return this.send('GET', '/loan-products', {}, options);
  }

  /**
   * Lists loan products through the legacy route.
   * @deprecated Use `listProducts()`.
   */
  listProductsLegacy(options?: RequestOptions) {
    return this.send('GET', '/loans/products', {}, options);
  }

  /**
   * Scores a customer for a loan product.
   *
   * Nigeria only, because a BVN is required. Sends a webhook. Your subscription plan covers it.
   * @param input - `product_id`, `bvn` and `requested_amount`, with optional `user_id` and `location`.
   */
  scoreCustomer(input: ScoreCustomerInput, options?: RequestOptions) {
    return this.send('POST', '/customers/loans/score', { body: input }, options);
  }

  /**
   * Returns the loan offers for a customer.
   *
   * Global. Your subscription plan covers it.
   * @param input - The fields that your loan products need. The SDK sends them unchanged.
   */
  getOffers(input: LoanOffersInput, options?: RequestOptions) {
    return this.send('POST', '/customers/loan-offers', { body: input }, options);
  }

  /**
   * Requests a loan for an existing customer.
   *
   * Global. Your subscription plan covers it.
   * @param input - `user_id` and `token`, with the loan details.
   */
  request(input: RequestLoanInput, options?: RequestOptions) {
    return this.send('POST', '/customers/loans-request', { body: input }, options);
  }

  /**
   * Books a loan.
   *
   * Global with `user_id`. With `bvn`, Nigeria only. Sends a webhook. Your subscription plan covers it.
   * @param input - `requested_amount` and `proposed_tenor`, and either `bvn` or `user_id`.
   */
  book(input: BookLoanInput, options?: RequestOptions) {
    return this.send('POST', '/customers/loans', { body: input }, options);
  }

  /**
   * Returns a loan.
   *
   * Global. Your subscription plan covers it. For a failed or abandoned loan request, the API returns only the
   * fields that the request shares with a loan.
   * @param loanId - The loan ID.
   */
  getCustomerLoan(loanId: Id, options?: RequestOptions) {
    return this.send<LoanRecord>('GET', route('/customers/loans/:loanId', { loanId }), {}, options);
  }

  /**
   * Lists a customer's loans.
   *
   * Global. Your subscription plan covers it.
   * @param customerId - The customer ID.
   */
  listForCustomer(customerId: Id, options?: RequestOptions) {
    return this.send('GET', route('/customers/:customerId/loans', { customerId }), {}, options);
  }

  /**
   * Approves a loan for disbursement.
   *
   * Global. Sends a webhook. Your subscription plan covers it.
   * @param loanId - The loan ID.
   * @param input - Optional disbursement details, such as the bank account and the provider.
   */
  approve(loanId: Id, input: ApproveLoanInput = {}, options?: RequestOptions) {
    return this.send('PUT', route('/customers/loans/:loanId', { loanId }), { body: input }, options);
  }

  /**
   * Records or collects a repayment on a loan.
   *
   * Global. Sends a webhook. Your subscription plan covers it. After a timeout, look up the loan with
   * `getCustomerLoan()` before you try again, because the API can still complete the repayment.
   * @param loanId - The loan ID.
   * @param input - `amount`, with the payment source, such as `card_id`, `mandate_id` or `use_wallet`.
   */
  repay(loanId: Id, input: RepayLoanInput, options?: RequestOptions) {
    return this.send('POST', route('/customers/loans/:loanId/repay', { loanId }), { body: input }, options);
  }

  /**
   * Reverses a repayment on a loan.
   *
   * Global. Your subscription plan covers it.
   * @param loanId - The loan ID.
   * @param transactionId - The repayment transaction ID.
   * @param input - `reversal_reference`, `reason`, `provider` and `provider_reference`.
   */
  reverseRepayment(loanId: Id, transactionId: Id, input: ReverseRepaymentInput, options?: RequestOptions) {
    return this.send('POST', route('/loans/:loanId/repayments/:transactionId/reverse', { loanId, transactionId }), { body: input }, options);
  }

  /**
   * Terminates a loan.
   *
   * Global. Your subscription plan covers it.
   * @param loanId - The loan ID.
   * @param input - `reason`.
   */
  terminate(loanId: Id, input: TerminateLoanInput, options?: RequestOptions) {
    return this.send('POST', route('/loans/:loanId/terminate', { loanId }), { body: input }, options);
  }
}
