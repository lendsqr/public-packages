import { route } from '../transport';
import type { RequestOptions } from '../types';
import { Module } from './module';

export interface BankAccountInput {
  account_number: string;
  bank_code: string;
}

export interface ConsentStartInput {
  contact: string;
}

export interface ConsentCompleteInput {
  otp: string;
}

export interface SelfieInput {
  image: string;
}

export class VerificationModule extends Module {
  resolveBankAccount(input: BankAccountInput, options?: RequestOptions) {
    return this.send('POST', '/verification/bankaccount', { body: input }, options);
  }

  resolveBankAccountWithBvn(input: BankAccountInput, options?: RequestOptions) {
    return this.send('POST', '/verification/bankaccount/bvn', { body: input }, options);
  }

  getBvn(bvn: string, options?: RequestOptions) {
    return this.send('GET', route('/verification/bvn/:bvn', { bvn }), {}, options);
  }

  startBvnConsent(bvn: string, input: ConsentStartInput, options?: RequestOptions) {
    return this.send('POST', route('/verification/bvn/:bvn', { bvn }), { body: input }, options);
  }

  completeBvnConsent(bvn: string, input: ConsentCompleteInput, options?: RequestOptions) {
    return this.send('PUT', route('/verification/bvn/:bvn', { bvn }), { body: input }, options);
  }

  startBvnAccountsConsent(bvn: string, input: ConsentStartInput, options?: RequestOptions) {
    return this.send('POST', route('/verification/bvn/:bvn/accounts', { bvn }), { body: input }, options);
  }

  completeBvnAccountsConsent(bvn: string, input: ConsentCompleteInput, options?: RequestOptions) {
    return this.send('PUT', route('/verification/bvn/:bvn/accounts', { bvn }), { body: input }, options);
  }

  compareBvnSelfie(bvn: string, input: SelfieInput, options?: RequestOptions) {
    return this.send('POST', route('/verification/bvn/:bvn/selfies', { bvn }), { body: input }, options);
  }

  getNin(nin: string, options?: RequestOptions) {
    return this.send('GET', route('/verification/nin/:nin', { nin }), {}, options);
  }

  getEcosystem(bvn: string, options?: RequestOptions) {
    return this.send('GET', route('/verification/ecosystem/:bvn', { bvn }), {}, options);
  }

  getKarma(identity: string, options?: RequestOptions) {
    return this.send('GET', route('/verification/karma/:identity', { identity }), {}, options);
  }
}
