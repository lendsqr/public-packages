import type { RequestOptions } from '../types';
import { type Id, Module } from './module';

/** The input of `bankStatements.requestStatement()`. */
export interface RequestStatementInput {
  account_number: string;
  bank_id: Id;
  phone: string;
  applicant_name: string;
  days?: number;
}

/** The input of `bankStatements.getStatement()`. `ticket_no` and `password` come from the customer's bank. */
export interface GetStatementInput {
  account_number: string;
  ticket_no: string;
  password: string;
  days?: number;
}

/** Bank statements through My Bank Statement (MBS). */
export class BankStatementsModule extends Module {
  /**
   * Lists the banks that support My Bank Statement.
   *
   * Free. Nigeria only.
   */
  listBanks(options?: RequestOptions) {
    return this.send('GET', '/bank-statements/mbs/banks', {}, options);
  }

  /**
   * Asks the customer's bank for a statement. The bank sends a ticket number and a password to the customer.
   *
   * Free. Nigeria only.
   * @param input - `account_number`, `bank_id`, `phone`, `applicant_name` and optional `days`.
   */
  requestStatement(input: RequestStatementInput, options?: RequestOptions) {
    return this.send('POST', '/bank-statements/mbs/request', { body: input }, options);
  }

  /**
   * Returns the statement, with the ticket number and password that the customer received.
   *
   * Billed once for each ticket number. Nigeria only.
   * @param input - `account_number`, `ticket_no`, `password` and optional `days`.
   */
  getStatement(input: GetStatementInput, options?: RequestOptions) {
    return this.send('POST', '/bank-statements/mbs/statement', { body: input }, options);
  }
}
