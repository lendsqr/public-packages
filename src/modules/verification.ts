import { path } from '../transport';
import type { RequestOptions } from '../types';
import { Module } from './module';

export interface BankAccountInput {
  /** 10-digit NUBAN. */
  account_number: string;
  /** Numeric bank code, at least 3 digits. */
  bank_code: string;
}

export interface ConsentStartInput {
  /** Phone number or email the BVN holder receives the OTP on. */
  contact: string;
}

export interface ConsentCompleteInput {
  otp: string;
}

export interface SelfieInput {
  /** Public URL of the selfie image. */
  image: string;
}

/** A BVN is 11 digits that start with `2`. A NIN is 11 digits. Adjutor answers 400 otherwise. */
export class VerificationModule extends Module {
  /** Resolve an account name. */
  resolveBankAccount(input: BankAccountInput, options?: RequestOptions) {
    return this.send('POST', '/verification/bankaccount', { body: input }, options);
  }

  /** Resolve an account and its linked BVN. */
  resolveBankAccountWithBvn(input: BankAccountInput, options?: RequestOptions) {
    return this.send('POST', '/verification/bankaccount/bvn', { body: input }, options);
  }

  getBvn(bvn: string, options?: RequestOptions) {
    return this.send('GET', path`/verification/bvn/${bvn}`, {}, options);
  }

  /** Step 1: sends an OTP to the BVN holder. */
  startBvnConsent(bvn: string, input: ConsentStartInput, options?: RequestOptions) {
    return this.send('POST', path`/verification/bvn/${bvn}`, { body: input }, options);
  }

  /** Step 2: submit the OTP. `rateLimit` here is the OTP limit of 5 attempts in 15 minutes. */
  completeBvnConsent(bvn: string, input: ConsentCompleteInput, options?: RequestOptions) {
    return this.send('PUT', path`/verification/bvn/${bvn}`, { body: input }, options);
  }

  /** Step 1: sends an OTP to the BVN holder. */
  startBvnAccountsConsent(bvn: string, input: ConsentStartInput, options?: RequestOptions) {
    return this.send('POST', path`/verification/bvn/${bvn}/accounts`, { body: input }, options);
  }

  /** Step 2: submit the OTP. The limit is 5 attempts in 15 minutes. */
  completeBvnAccountsConsent(bvn: string, input: ConsentCompleteInput, options?: RequestOptions) {
    return this.send('PUT', path`/verification/bvn/${bvn}/accounts`, { body: input }, options);
  }

  /** Compare a selfie with the BVN photo. */
  compareBvnSelfie(bvn: string, input: SelfieInput, options?: RequestOptions) {
    return this.send('POST', path`/verification/bvn/${bvn}/selfies`, { body: input }, options);
  }

  getNin(nin: string, options?: RequestOptions) {
    return this.send('GET', path`/verification/nin/${nin}`, {}, options);
  }

  getEcosystem(bvn: string, options?: RequestOptions) {
    return this.send('GET', path`/verification/ecosystem/${bvn}`, {}, options);
  }

  /** "Not on Karma" throws `AdjutorApiError` with status 404, but its body says `success`. */
  getKarma(identity: string, options?: RequestOptions) {
    return this.send('GET', path`/verification/karma/${identity}`, {}, options);
  }
}
