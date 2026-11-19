import type { RequestOptions } from '../types';
import { type Id, Module } from './module';

export interface RequestStatementInput {
  /** 10-digit account number. */
  account_number: string;
  bank_id: Id;
  phone: string;
  applicant_name: string;
  /** Statement period, 1–365 days. */
  days?: number;
}

export interface GetStatementInput {
  account_number: string;
  /** Ticket number returned by `requestStatement`. */
  ticket_no: string;
  /** Password the account holder received from their bank. */
  password: string;
  days?: number;
}

/** My Bank Statement (MBS) flow: request a statement, then fetch it with the ticket and password. */
export class BankStatementsModule extends Module {
  /** `GET /bank-statements/mbs/banks` */
  listBanks(options?: RequestOptions) {
    return this.send('GET', '/bank-statements/mbs/banks', {}, options);
  }

  /** `POST /bank-statements/mbs/request` */
  requestStatement(input: RequestStatementInput, options?: RequestOptions) {
    return this.send('POST', '/bank-statements/mbs/request', { body: input }, options);
  }

  /** `POST /bank-statements/mbs/statement`. Billed per ticket. */
  getStatement(input: GetStatementInput, options?: RequestOptions) {
    return this.send('POST', '/bank-statements/mbs/statement', { body: input }, options);
  }
}
