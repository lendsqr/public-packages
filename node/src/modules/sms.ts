import { route } from '../transport';
import type { RequestOptions } from '../types';
import { Module } from './module';

export class SmsModule extends Module {
  listEntityAccounts(identifier: string, options?: RequestOptions) {
    return this.send('GET', route('/oraculi/sms/entities/:identifier/accounts', { identifier }), {}, options);
  }

  listAccountTransactions(accountUuid: string, options?: RequestOptions) {
    return this.send('GET', route('/oraculi/sms/accounts/:accountUuid/transactions', { accountUuid }), {}, options);
  }

  /** @deprecated Use `listEntityAccounts()`. */
  listSessionAccounts(sessionId: string, options?: RequestOptions) {
    return this.send('GET', route('/oraculi/sms/:sessionId/accounts', { sessionId }), {}, options);
  }

  /** @deprecated Use `listAccountTransactions()`. */
  listSessionTransactions(sessionId: string, options?: RequestOptions) {
    return this.send('GET', route('/oraculi/sms/:sessionId/transactions', { sessionId }), {}, options);
  }

  /** @deprecated Use `listAccountTransactions()`. */
  listSessionAccountTransactions(sessionId: string, sender: string, accountNumber: string, options?: RequestOptions) {
    return this.send(
      'GET',
      route('/oraculi/sms/:sessionId/accounts/:sender/:accountNumber/transactions', { sessionId, sender, accountNumber }),
      {},
      options
    );
  }
}
