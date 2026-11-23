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

/**
 * BVN arguments must be 11 digits starting with `2`; NIN arguments 11 digits.
 * Adjutor validates them and answers 400 otherwise.
 */
export class VerificationModule extends Module {
  /** `POST /verification/bankaccount`: resolve an account name. */
  resolveBankAccount(input: BankAccountInput, options?: RequestOptions) {
    return this.send('POST', '/verification/bankaccount', { body: input }, options);
  }

  /** `POST /verification/bankaccount/bvn`: resolve an account and its linked BVN. */
  resolveBankAccountWithBvn(input: BankAccountInput, options?: RequestOptions) {
    return this.send('POST', '/verification/bankaccount/bvn', { body: input }, options);
  }

  /** `GET /verification/bvn/:bvn` */
  getBvn(bvn: string, options?: RequestOptions) {
    return this.send('GET', path`/verification/bvn/${bvn}`, {}, options);
  }

  /** `POST /verification/bvn/:bvn`: step 1 of consent-based BVN verification (sends an OTP). */
  startBvnConsent(bvn: string, input: ConsentStartInput, options?: RequestOptions) {
    return this.send('POST', path`/verification/bvn/${bvn}`, { body: input }, options);
  }

  /**
   * `PUT /verification/bvn/:bvn`: step 2, submit the OTP. Limited to 5 attempts per 15 minutes;
   * `rateLimit` on this response reports that OTP limit, not your organization's limit.
   */
  completeBvnConsent(bvn: string, input: ConsentCompleteInput, options?: RequestOptions) {
    return this.send('PUT', path`/verification/bvn/${bvn}`, { body: input }, options);
  }

  /** `POST /verification/bvn/:bvn/accounts`: step 1 of the consent flow for accounts linked to a BVN. */
  startBvnAccountsConsent(bvn: string, input: ConsentStartInput, options?: RequestOptions) {
    return this.send('POST', path`/verification/bvn/${bvn}/accounts`, { body: input }, options);
  }

  /** `PUT /verification/bvn/:bvn/accounts`: step 2, submit the OTP. Limited to 5 attempts per 15 minutes. */
  completeBvnAccountsConsent(bvn: string, input: ConsentCompleteInput, options?: RequestOptions) {
    return this.send('PUT', path`/verification/bvn/${bvn}/accounts`, { body: input }, options);
  }

  /** `POST /verification/bvn/:bvn/selfies`: compare a selfie with the BVN photo. */
  compareBvnSelfie(bvn: string, input: SelfieInput, options?: RequestOptions) {
    return this.send('POST', path`/verification/bvn/${bvn}/selfies`, { body: input }, options);
  }

  /** `GET /verification/nin/:nin` */
  getNin(nin: string, options?: RequestOptions) {
    return this.send('GET', path`/verification/nin/${nin}`, {}, options);
  }

  /** `GET /verification/ecosystem/:bvn` */
  getEcosystem(bvn: string, options?: RequestOptions) {
    return this.send('GET', path`/verification/ecosystem/${bvn}`, {}, options);
  }

  /**
   * `GET /verification/karma/:identity`: Karma blacklist lookup by BVN, phone, email or account.
   * "Not on Karma" is an HTTP 404, so it throws `AdjutorApiError` with `status === 404`. Its
   * body still has `status: "success"`, so branch on `error.status`, not on the body.
   */
  getKarma(identity: string, options?: RequestOptions) {
    return this.send('GET', path`/verification/karma/${identity}`, {}, options);
  }
}
