import { route } from '../transport';
import type { RequestOptions } from '../types';
import { Module } from './module';

/** Accounts and transactions from SMS data (Oraculi). */
export class SmsModule extends Module {
  /**
   * Lists the bank accounts found in a customer's SMS data.
   *
   * Billed, also when no account matches. Nigeria only.
   * @param identifier - The customer's BVN.
   */
  listEntityAccounts(identifier: string, options?: RequestOptions) {
    return this.send('GET', route('/oraculi/sms/entities/:identifier/accounts', { identifier }), {}, options);
  }

  /**
   * Lists the transactions of an account found in SMS data.
   *
   * Billed. Nigeria only.
   * @param accountUuid - The account UUID from `listEntityAccounts()`.
   */
  listAccountTransactions(accountUuid: string, options?: RequestOptions) {
    return this.send('GET', route('/oraculi/sms/accounts/:accountUuid/transactions', { accountUuid }), {}, options);
  }

  /**
   * Lists the accounts of an SMS session.
   * @deprecated Use `listEntityAccounts()`.
   */
  listSessionAccounts(sessionId: string, options?: RequestOptions) {
    return this.send('GET', route('/oraculi/sms/:sessionId/accounts', { sessionId }), {}, options);
  }

  /**
   * Lists the transactions of an SMS session.
   * @deprecated Use `listAccountTransactions()`.
   */
  listSessionTransactions(sessionId: string, options?: RequestOptions) {
    return this.send('GET', route('/oraculi/sms/:sessionId/transactions', { sessionId }), {}, options);
  }

  /**
   * Lists the transactions of one account in an SMS session.
   * @deprecated Use `listAccountTransactions()`.
   */
  listSessionAccountTransactions(sessionId: string, sender: string, accountNumber: string, options?: RequestOptions) {
    return this.send(
      'GET',
      route('/oraculi/sms/:sessionId/accounts/:sender/:accountNumber/transactions', { sessionId, sender, accountNumber }),
      {},
      options
    );
  }
}
