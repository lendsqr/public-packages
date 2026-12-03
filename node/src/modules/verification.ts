import { route } from '../transport';
import type { RequestOptions } from '../types';
import { Module } from './module';

/** A Nigerian bank account: the 10-digit NUBAN and the bank code from `reference.listBanks()`. */
export interface BankAccountInput {
  account_number: string;
  bank_code: string;
}

/** The phone number or email linked to the BVN. The API sends the OTP there. */
export interface ConsentStartInput {
  contact: string;
}

/** The OTP that the customer received. */
export interface ConsentCompleteInput {
  otp: string;
}

/** A public URL of the customer's selfie. */
export interface SelfieInput {
  image: string;
}

/** Bank accounts, BVN, NIN, selfie match, Karma and ecosystem lookups. */
export class VerificationModule extends Module {
  /**
   * Returns the name on a Nigerian bank account.
   *
   * Billed. Nigeria only.
   * @param input - `account_number` (10-digit NUBAN) and `bank_code`.
   */
  resolveBankAccount(input: BankAccountInput, options?: RequestOptions) {
    return this.send('POST', '/verification/bankaccount', { body: input }, options);
  }

  /**
   * Returns the name on a Nigerian bank account and the BVN linked to it.
   *
   * Billed. Nigeria only.
   * @param input - `account_number` (10-digit NUBAN) and `bank_code`.
   */
  resolveBankAccountWithBvn(input: BankAccountInput, options?: RequestOptions) {
    return this.send('POST', '/verification/bankaccount/bvn', { body: input }, options);
  }

  /**
   * Returns the identity details of a BVN.
   *
   * Billed, also when the provider rejects the BVN. Nigeria only.
   * @param bvn - The 11-digit Bank Verification Number.
   */
  getBvn(bvn: string, options?: RequestOptions) {
    return this.send('GET', route('/verification/bvn/:bvn', { bvn }), {}, options);
  }

  /**
   * Sends an OTP to the phone number or email linked to a BVN, to get the customer's consent.
   *
   * Billed. Nigeria only.
   * @param bvn - The 11-digit Bank Verification Number.
   * @param input - `contact` is the phone number or email linked to the BVN.
   */
  startBvnConsent(bvn: string, input: ConsentStartInput, options?: RequestOptions) {
    return this.send('POST', route('/verification/bvn/:bvn', { bvn }), { body: input }, options);
  }

  /**
   * Submits the customer's OTP and returns the BVN details.
   *
   * Billed. Nigeria only. The limit is 5 attempts in 15 minutes.
   * @param bvn - The 11-digit Bank Verification Number.
   * @param input - `otp` is the code that the customer received.
   */
  completeBvnConsent(bvn: string, input: ConsentCompleteInput, options?: RequestOptions) {
    return this.send('PUT', route('/verification/bvn/:bvn', { bvn }), { body: input }, options);
  }

  /**
   * Sends an OTP to get consent to list the bank accounts linked to a BVN.
   *
   * Billed. Nigeria only.
   * @param bvn - The 11-digit Bank Verification Number.
   * @param input - `contact` is the phone number or email linked to the BVN.
   */
  startBvnAccountsConsent(bvn: string, input: ConsentStartInput, options?: RequestOptions) {
    return this.send('POST', route('/verification/bvn/:bvn/accounts', { bvn }), { body: input }, options);
  }

  /**
   * Submits the customer's OTP and returns the bank accounts linked to the BVN.
   *
   * Billed. Nigeria only.
   * @param bvn - The 11-digit Bank Verification Number.
   * @param input - `otp` is the code that the customer received.
   */
  completeBvnAccountsConsent(bvn: string, input: ConsentCompleteInput, options?: RequestOptions) {
    return this.send('PUT', route('/verification/bvn/:bvn/accounts', { bvn }), { body: input }, options);
  }

  /**
   * Compares a selfie with the photo on a BVN record.
   *
   * Billed. Nigeria only.
   * @param bvn - The 11-digit Bank Verification Number.
   * @param input - `image` is a public URL of the selfie.
   */
  compareBvnSelfie(bvn: string, input: SelfieInput, options?: RequestOptions) {
    return this.send('POST', route('/verification/bvn/:bvn/selfies', { bvn }), { body: input }, options);
  }

  /**
   * Returns the identity details of a National Identification Number.
   *
   * Billed. Nigeria only.
   * @param nin - The 11-digit NIN.
   */
  getNin(nin: string, options?: RequestOptions) {
    return this.send('GET', route('/verification/nin/:nin', { nin }), {}, options);
  }

  /**
   * Returns the customer's loan history across the Lendsqr ecosystem.
   *
   * Billed only when a record is found. A BVN with no record returns HTTP 404. Nigeria only.
   * @param bvn - The 11-digit Bank Verification Number.
   */
  getEcosystem(bvn: string, options?: RequestOptions) {
    return this.send('GET', route('/verification/ecosystem/:bvn', { bvn }), {}, options);
  }

  /**
   * Checks whether an identity is on the Karma blacklist of bad borrowers.
   *
   * Billed only when the identity is found. Global.
   *
   * An identity that is not on Karma raises `LendsqrApiError` with status 404, and the body
   * still has `status: "success"`. Check `error.status`.
   * @param identity - A BVN, phone number, email, or account number.
   */
  getKarma(identity: string, options?: RequestOptions) {
    return this.send('GET', route('/verification/karma/:identity', { identity }), {}, options);
  }
}
