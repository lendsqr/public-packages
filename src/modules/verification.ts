import { path } from '../transport';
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
    return this.send('GET', path`/verification/bvn/${bvn}`, {}, options);
  }

  startBvnConsent(bvn: string, input: ConsentStartInput, options?: RequestOptions) {
    return this.send('POST', path`/verification/bvn/${bvn}`, { body: input }, options);
  }

  completeBvnConsent(bvn: string, input: ConsentCompleteInput, options?: RequestOptions) {
    return this.send('PUT', path`/verification/bvn/${bvn}`, { body: input }, options);
  }

  startBvnAccountsConsent(bvn: string, input: ConsentStartInput, options?: RequestOptions) {
    return this.send('POST', path`/verification/bvn/${bvn}/accounts`, { body: input }, options);
  }

  completeBvnAccountsConsent(bvn: string, input: ConsentCompleteInput, options?: RequestOptions) {
    return this.send('PUT', path`/verification/bvn/${bvn}/accounts`, { body: input }, options);
  }

  compareBvnSelfie(bvn: string, input: SelfieInput, options?: RequestOptions) {
    return this.send('POST', path`/verification/bvn/${bvn}/selfies`, { body: input }, options);
  }

  getNin(nin: string, options?: RequestOptions) {
    return this.send('GET', path`/verification/nin/${nin}`, {}, options);
  }

  getEcosystem(bvn: string, options?: RequestOptions) {
    return this.send('GET', path`/verification/ecosystem/${bvn}`, {}, options);
  }

  getKarma(identity: string, options?: RequestOptions) {
    return this.send('GET', path`/verification/karma/${identity}`, {}, options);
  }
}
