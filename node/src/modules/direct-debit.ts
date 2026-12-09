import { route } from '../transport';
import type { RequestOptions } from '../types';
import { type Id, Module } from './module';

/** The fields that the direct debit provider needs for a balance lookup. */
export type BalanceLookupInput = Record<string, unknown>;

/** The input of `directDebit.debitMandate()`. */
export interface DebitMandateInput {
  amount: number;
  comments: string;
  schedule_id?: number;
}

/** The fields that the provider needs to change the state of a mandate. */
export type MandateStateInput = Record<string, unknown>;

/** One scheduled debit of a mandate. */
export interface MandateScheduleInput {
  due_date: string;
  amount: number;
  minimum_amount?: number;
}

interface MandateTerms {
  amount: number;
  start_date: string;
  schedule?: boolean;
  provider?: string;
}

/** A mandate for an existing customer. */
export interface CustomerMandateInput extends MandateTerms {
  user_id: number;
  account_number: string;
  bank_code: string;
  provider: string;
  suppress_notification?: boolean;
}

interface DirectMandateTerms extends MandateTerms {
  end_date: string;
  email: string;
  phone_number: string;
  narration: string;
  schedules?: MandateScheduleInput[];
  payment_start_date?: string;
  number_of_payments?: number;
  minimum_amount?: number;
  frequency?: string;
  debit_type?: string;
  activation_type?: string;
  invite?: boolean;
}

/** A mandate for a bank account, without an existing customer. */
export interface DirectMandateInput extends DirectMandateTerms {
  account_number: string;
  bank_code: string;
  address: string;
  mandate_file_url?: string;
  bvn?: string;
  bvn_phone_number?: string;
}

/** A mandate across the bank accounts linked to a BVN. Pass `accounts` or `mandate_count`. */
export type MultiAccountMandateInput = DirectMandateTerms & {
  bvn: string;
  bvn_phone_number: string;
  address?: string;
} & (
    | { accounts: Array<{ account_number: string; bank_code: string }>; mandate_count?: never }
    | { mandate_count: number; accounts?: never }
  );

/** The input of `directDebit.createMandate()`, in one of three shapes. */
export type CreateMandateInput = CustomerMandateInput | DirectMandateInput | MultiAccountMandateInput;

/** Direct debit mandates on Nigerian bank accounts. */
export class DirectDebitModule extends Module {
  /**
   * Returns the balance of a bank account through a direct debit provider.
   *
   * Billed when your price is above zero. Nigeria only.
   * @param input - The fields that the provider needs. The SDK sends them unchanged.
   */
  lookupBalance(input: BalanceLookupInput, options?: RequestOptions) {
    return this.send('POST', '/direct-debit/banks/balance-lookup', { body: input }, options);
  }

  /**
   * Lists the banks that support direct debit mandates.
   *
   * Nigeria only. Your subscription plan covers it.
   */
  listMandateBanks(options?: RequestOptions) {
    return this.send('GET', '/direct-debit-mandates/banks', {}, options);
  }

  /**
   * Creates a direct debit mandate.
   *
   * Nigeria only. Sends a webhook. Your subscription plan covers it.
   * @param input - One of three shapes. See `CreateMandateParams`.
   */
  createMandate(input: CreateMandateInput, options?: RequestOptions) {
    return this.send('POST', '/direct-debit-mandates', { body: input }, options);
  }

  /**
   * Returns a direct debit mandate.
   *
   * Nigeria only. Your subscription plan covers it.
   * @param mandateId - The mandate ID.
   */
  getMandate(mandateId: Id, options?: RequestOptions) {
    return this.send('GET', route('/direct-debit-mandates/:mandateId', { mandateId }), {}, options);
  }

  /**
   * Debits the bank account of a mandate.
   *
   * Nigeria only. Sends a webhook. Your subscription plan covers it. After a timeout, look up the mandate before
   * you try again, because the API can still complete the debit.
   * @param mandateId - The mandate ID.
   * @param input - `amount` and `comments`, with optional `schedule_id`.
   */
  debitMandate(mandateId: Id, input: DebitMandateInput, options?: RequestOptions) {
    return this.send('POST', route('/direct-debit-mandates/:mandateId/debit', { mandateId }), { body: input }, options);
  }

  /**
   * Activates a mandate.
   *
   * Nigeria only. Sends a webhook. Your subscription plan covers it.
   * @param mandateId - The mandate ID.
   * @param input - Fields that the provider needs. The SDK sends them unchanged.
   */
  activateMandate(mandateId: Id, input: MandateStateInput = {}, options?: RequestOptions) {
    return this.send('PATCH', route('/direct-debit-mandates/:mandateId/activate', { mandateId }), { body: input }, options);
  }

  /**
   * Pauses a mandate.
   *
   * Nigeria only. Sends a webhook. Your subscription plan covers it.
   * @param mandateId - The mandate ID.
   * @param input - Fields that the provider needs. The SDK sends them unchanged.
   */
  deactivateMandate(mandateId: Id, input: MandateStateInput = {}, options?: RequestOptions) {
    return this.send('PATCH', route('/direct-debit-mandates/:mandateId/deactivate', { mandateId }), { body: input }, options);
  }

  /**
   * Cancels a mandate.
   *
   * Nigeria only. Sends a webhook. Your subscription plan covers it.
   * @param mandateId - The mandate ID.
   * @param input - Fields that the provider needs. The SDK sends them unchanged.
   */
  cancelMandate(mandateId: Id, input: MandateStateInput = {}, options?: RequestOptions) {
    return this.send('PATCH', route('/direct-debit-mandates/:mandateId/cancel', { mandateId }), { body: input }, options);
  }
}
