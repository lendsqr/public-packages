import { path } from '../transport';
import type { RequestOptions } from '../types';
import { Module } from './module';

/** SMS-derived bank account data (Oraculi). */
export class SmsModule extends Module {
  listEntityAccounts(identifier: string, options?: RequestOptions) {
    return this.send('GET', path`/oraculi/sms/entities/${identifier}/accounts`, {}, options);
  }

  listAccountTransactions(accountUuid: string, options?: RequestOptions) {
    return this.send('GET', path`/oraculi/sms/accounts/${accountUuid}/transactions`, {}, options);
  }

  /** @deprecated Use `listEntityAccounts()`. */
  listSessionAccounts(sessionId: string, options?: RequestOptions) {
    return this.send('GET', path`/oraculi/sms/${sessionId}/accounts`, {}, options);
  }

  /** @deprecated Use `listAccountTransactions()`. */
  listSessionTransactions(sessionId: string, options?: RequestOptions) {
    return this.send('GET', path`/oraculi/sms/${sessionId}/transactions`, {}, options);
  }

  /** @deprecated Use `listAccountTransactions()`. */
  listSessionAccountTransactions(sessionId: string, sender: string, accountNumber: string, options?: RequestOptions) {
    return this.send(
      'GET',
      path`/oraculi/sms/${sessionId}/accounts/${sender}/${accountNumber}/transactions`,
      {},
      options
    );
  }
}
