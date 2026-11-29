import { route } from '../transport';
import type { RequestOptions } from '../types';
import { type Id, Module } from './module';

export type BalanceLookupInput = Record<string, unknown>;

export interface DebitMandateInput {
  amount: number;
  comments: string;
  schedule_id?: number;
}

export type MandateStateInput = Record<string, unknown>;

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

export interface DirectMandateInput extends DirectMandateTerms {
  account_number: string;
  bank_code: string;
  address: string;
  mandate_file_url?: string;
  bvn?: string;
  bvn_phone_number?: string;
}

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
  lookupBalance(input: BalanceLookupInput, options?: RequestOptions) {
    return this.send('POST', '/direct-debit/banks/balance-lookup', { body: input }, options);
  }

  listMandateBanks(options?: RequestOptions) {
    return this.send('GET', '/direct-debit-mandates/banks', {}, options);
  }

  createMandate(input: CreateMandateInput, options?: RequestOptions) {
    return this.send('POST', '/direct-debit-mandates', { body: input }, options);
  }

  getMandate(mandateId: Id, options?: RequestOptions) {
    return this.send('GET', route('/direct-debit-mandates/:mandateId', { mandateId }), {}, options);
  }

  debitMandate(mandateId: Id, input: DebitMandateInput, options?: RequestOptions) {
    return this.send('POST', route('/direct-debit-mandates/:mandateId/debit', { mandateId }), { body: input }, options);
  }

  activateMandate(mandateId: Id, input: MandateStateInput = {}, options?: RequestOptions) {
    return this.send('PATCH', route('/direct-debit-mandates/:mandateId/activate', { mandateId }), { body: input }, options);
  }

  deactivateMandate(mandateId: Id, input: MandateStateInput = {}, options?: RequestOptions) {
    return this.send('PATCH', route('/direct-debit-mandates/:mandateId/deactivate', { mandateId }), { body: input }, options);
  }

  cancelMandate(mandateId: Id, input: MandateStateInput = {}, options?: RequestOptions) {
    return this.send('PATCH', route('/direct-debit-mandates/:mandateId/cancel', { mandateId }), { body: input }, options);
  }
}
