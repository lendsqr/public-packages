import { path } from '../transport';
import type { RequestOptions } from '../types';
import { type Id, Module } from './module';

/** Balance lookup body is forwarded to the direct-debit provider unchanged. */
export type BalanceLookupInput = Record<string, unknown>;

export interface DebitMandateInput {
  amount: number;
  comments: string;
  schedule_id?: number;
}

/** Activate, deactivate and cancel take an optional body that is forwarded unchanged. */
export type MandateStateInput = Record<string, unknown>;

export interface MandateScheduleInput {
  /** ISO date. */
  due_date: string;
  amount: number;
  minimum_amount?: number;
}

interface MandateTerms {
  amount: number;
  /** ISO date. */
  start_date: string;
  schedule?: boolean;
  provider?: string;
}

/** Mandate for an existing customer. */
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
  /** Defaults to `manual`. */
  activation_type?: string;
  invite?: boolean;
}

/** Mandate for a single account, without an existing customer. */
export interface DirectMandateInput extends DirectMandateTerms {
  account_number: string;
  bank_code: string;
  address: string;
  mandate_file_url?: string;
  bvn?: string;
  bvn_phone_number?: string;
}

/** Mandate across several accounts: pass exactly one of `accounts` (2+) or `mandate_count` (2+). */
export type MultiAccountMandateInput = DirectMandateTerms & {
  bvn: string;
  bvn_phone_number: string;
  address?: string;
} & (
    | { accounts: Array<{ account_number: string; bank_code: string }>; mandate_count?: never }
    | { mandate_count: number; accounts?: never }
  );

export type CreateMandateInput = CustomerMandateInput | DirectMandateInput | MultiAccountMandateInput;

export class DirectDebitModule extends Module {
  /** `POST /direct-debit/banks/balance-lookup`. Requires direct-debit keys on your organization. */
  lookupBalance(input: BalanceLookupInput, options?: RequestOptions) {
    return this.send('POST', '/direct-debit/banks/balance-lookup', { body: input }, options);
  }

  /** `GET /direct-debit-mandates/banks` */
  listMandateBanks(options?: RequestOptions) {
    return this.send('GET', '/direct-debit-mandates/banks', {}, options);
  }

  /** `POST /direct-debit-mandates` */
  createMandate(input: CreateMandateInput, options?: RequestOptions) {
    return this.send('POST', '/direct-debit-mandates', { body: input }, options);
  }

  /** `GET /direct-debit-mandates/:id` */
  getMandate(mandateId: Id, options?: RequestOptions) {
    return this.send('GET', path`/direct-debit-mandates/${mandateId}`, {}, options);
  }

  /** `POST /direct-debit-mandates/:id/debit` */
  debitMandate(mandateId: Id, input: DebitMandateInput, options?: RequestOptions) {
    return this.send('POST', path`/direct-debit-mandates/${mandateId}/debit`, { body: input }, options);
  }

  /** `PATCH /direct-debit-mandates/:id/activate` */
  activateMandate(mandateId: Id, input: MandateStateInput = {}, options?: RequestOptions) {
    return this.send('PATCH', path`/direct-debit-mandates/${mandateId}/activate`, { body: input }, options);
  }

  /** `PATCH /direct-debit-mandates/:id/deactivate` */
  deactivateMandate(mandateId: Id, input: MandateStateInput = {}, options?: RequestOptions) {
    return this.send('PATCH', path`/direct-debit-mandates/${mandateId}/deactivate`, { body: input }, options);
  }

  /** `PATCH /direct-debit-mandates/:id/cancel` */
  cancelMandate(mandateId: Id, input: MandateStateInput = {}, options?: RequestOptions) {
    return this.send('PATCH', path`/direct-debit-mandates/${mandateId}/cancel`, { body: input }, options);
  }
}
