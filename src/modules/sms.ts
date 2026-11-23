import { path } from '../transport';
import type { RequestOptions } from '../types';
import { Module } from './module';

/** SMS-derived bank account data (Oraculi). */
export class SmsModule extends Module {
  /** `GET /oraculi/sms/entities/:identifier/accounts` */
  listEntityAccounts(identifier: string, options?: RequestOptions) {
    return this.send('GET', path`/oraculi/sms/entities/${identifier}/accounts`, {}, options);
  }

  /** `GET /oraculi/sms/accounts/:account_uuid/transactions` */
  listAccountTransactions(accountUuid: string, options?: RequestOptions) {
    return this.send('GET', path`/oraculi/sms/accounts/${accountUuid}/transactions`, {}, options);
  }

  /**
   * `GET /oraculi/sms/:session_id/accounts`, the session-based legacy route.
   * @deprecated Use `listEntityAccounts()`.
   */
  listSessionAccounts(sessionId: string, options?: RequestOptions) {
    return this.send('GET', path`/oraculi/sms/${sessionId}/accounts`, {}, options);
  }

  /**
   * `GET /oraculi/sms/:session_id/transactions`, the session-based legacy route.
   * @deprecated Use `listAccountTransactions()`.
   */
  listSessionTransactions(sessionId: string, options?: RequestOptions) {
    return this.send('GET', path`/oraculi/sms/${sessionId}/transactions`, {}, options);
  }

  /**
   * `GET /oraculi/sms/:session_id/accounts/:sender/:account_number/transactions`, the session-based legacy route.
   * @deprecated Use `listAccountTransactions()`.
   */
  listSessionAccountTransactions(sessionId: string, sender: string, accountNumber: string, options?: RequestOptions) {
    return this.send(
      'GET',
      path`/oraculi/sms/${sessionId}/accounts/${sender}/${accountNumber}/transactions`,
      {},
      options
    );
  }
}
