import type { RequestOptions } from '../types';
import { type Id, Module } from './module';

export interface RequestStatementInput {
  account_number: string;
  bank_id: Id;
  phone: string;
  applicant_name: string;
  days?: number;
}

export interface GetStatementInput {
  account_number: string;
  ticket_no: string;
  password: string;
  days?: number;
}

export class BankStatementsModule extends Module {
  listBanks(options?: RequestOptions) {
    return this.send('GET', '/bank-statements/mbs/banks', {}, options);
  }

  requestStatement(input: RequestStatementInput, options?: RequestOptions) {
    return this.send('POST', '/bank-statements/mbs/request', { body: input }, options);
  }

  getStatement(input: GetStatementInput, options?: RequestOptions) {
    return this.send('POST', '/bank-statements/mbs/statement', { body: input }, options);
  }
}
