import type { BankAccountRecord, CardRecord, CustomerDetailRecord, CustomerRecord } from '../records';
import { route } from '../transport';
import type { RequestOptions } from '../types';
import { type Id, Module } from './module';

/** A document to attach to a new customer. */
export interface CustomerDocument {
  type_id: number;
  sub_type_id?: number;
  url: string;
}

/** The input of `customers.create()` and `customers.getOrCreate()`. `phone_number` uses the `+234` form. */
export interface CreateCustomerInput {
  phone_number: string;
  bvn_phone_number: string;
  bvn: string;
  dob: string;
  email: string;
  account_number: string;
  bank_code: string;
  city: string;
  address: string;
  photo_url?: string;
  state_id?: number;
  state?: string;
  lga_id?: number;
  lga?: string;
  documents?: CustomerDocument[];
  office_id?: number | null;
  manager_id?: number | null;
  gender_id?: number;
  pin?: string;
  password?: string;
}

/** The fields to change in `customers.update()`. */
export interface UpdateCustomerInput {
  first_name?: string;
  last_name?: string;
  middle_name?: string | null;
  email?: string;
  dob?: string;
  manager_id?: number;
  office_id?: number;
  address?: string;
  city?: string;
  phone_number?: string;
  twofa_token?: string;
}

/** The input of `customers.onboard()`. Your onboarding rules decide which optional fields are required. Extra fields are sent unchanged. */
export interface OnboardCustomerInput {
  phone_number: string;
  email: string;
  first_name: string;
  last_name: string;
  dob: string;
  address: string;
  middle_name?: string | null;
  gender?: string;
  pin?: string;
  bvn?: string;
  id_number?: string;
  bvn_phone_number?: string;
  account_number?: string;
  bank_code?: string;
  photo_url?: string;
  state_id?: string;
  lga_id?: string;
  city?: string;
  [field: string]: unknown;
}

/** The input of `customers.addBankAccount()`. */
export interface AddBankAccountInput {
  account_number: string;
  bank_code: string;
  account_name?: string | null;
  account_type?: string;
  reference?: string | null;
  transit_number?: string | null;
}

/** The input of `customers.deactivateCard()`. */
export interface DeactivateCardInput {
  disabled?: boolean;
}

/** Customers, their bank accounts, cards and logs. */
export class CustomersModule extends Module {
  /**
   * Lists your organization's customers. Returns the first page only, with no page information.
   *
   * Global. Your subscription plan covers it.
   */
  list(options?: RequestOptions) {
    return this.send<{ users: CustomerRecord[] }>('GET', '/customers', {}, options);
  }

  /**
   * Returns a customer, with next of kin, guarantors and virtual accounts.
   *
   * Global. Your subscription plan covers it.
   * @param customerId - The customer ID.
   */
  get(customerId: Id, options?: RequestOptions) {
    return this.send<{ user: CustomerDetailRecord }>('GET', route('/customers/:customerId', { customerId }), {}, options);
  }

  /**
   * Creates a customer after it checks the BVN and that the bank account belongs to it.
   *
   * Nigeria only, because a BVN is required. Outside Nigeria, use `onboard()`. Sends a webhook. Your subscription
   * plan covers it.
   * @param input - The customer's details. `bvn`, `bvn_phone_number`, `phone_number`, `dob`, `email`, `account_number`, `bank_code`, `city` and `address` are required.
   */
  create(input: CreateCustomerInput, options?: RequestOptions) {
    return this.send<{ user: CustomerRecord }>('POST', '/customers', { body: input }, options);
  }

  /**
   * Returns the customer with this BVN, or creates one.
   *
   * Nigeria only. Sends a webhook. Your subscription plan covers it.
   * @param input - The same fields as `create()`.
   */
  getOrCreate(input: CreateCustomerInput, options?: RequestOptions) {
    return this.send('POST', '/customers/get-or-create', { body: input }, options);
  }

  /**
   * Creates a customer with your organization's onboarding rules.
   *
   * Global. Your subscription plan covers it. Depending on the rules, the API can require `gender`,
   * `photo_url`, `pin` or `bvn`. It reports one missing field per response.
   * @param input - The customer's details. Extra fields are sent unchanged.
   */
  onboard(input: OnboardCustomerInput, options?: RequestOptions) {
    return this.send('POST', '/onboard/customer', { body: input }, options);
  }

  /**
   * Updates a customer's details.
   *
   * Global. Sends a webhook. Your subscription plan covers it.
   * @param customerId - The customer ID.
   * @param input - The fields to change.
   */
  update(customerId: Id, input: UpdateCustomerInput, options?: RequestOptions) {
    return this.send<{ user: CustomerRecord }>('PATCH', route('/customers/:customerId', { customerId }), { body: input }, options);
  }

  /**
   * Activates a customer. `data` in the response is `null`.
   *
   * Global. Sends a webhook. Your subscription plan covers it.
   * @param customerId - The customer ID.
   */
  activate(customerId: Id, options?: RequestOptions) {
    return this.send<null>('PUT', route('/customers/:customerId/activate', { customerId }), {}, options);
  }

  /**
   * Lists a customer's bank accounts.
   *
   * Global. Your subscription plan covers it.
   * @param customerId - The customer ID.
   */
  listBankAccounts(customerId: Id, options?: RequestOptions) {
    return this.send<{ banks: BankAccountRecord[] }>('GET', route('/customers/:customerId/bank-accounts', { customerId }), {}, options);
  }

  /**
   * Adds a bank account to a customer.
   *
   * Global. Sends a webhook. Your subscription plan covers it.
   * @param customerId - The customer ID.
   * @param input - `account_number` and `bank_code`, with optional `account_name`, `account_type`, `reference` and `transit_number`.
   */
  addBankAccount(customerId: Id, input: AddBankAccountInput, options?: RequestOptions) {
    return this.send('POST', route('/customers/:customerId/bank-accounts', { customerId }), { body: input }, options);
  }

  /**
   * Removes a bank account from a customer.
   *
   * Global. Sends a webhook. Your subscription plan covers it.
   * @param customerId - The customer ID.
   * @param bankAccountId - The bank account ID from `listBankAccounts()`.
   */
  deleteBankAccount(customerId: Id, bankAccountId: Id, options?: RequestOptions) {
    return this.send('DELETE', route('/customers/:customerId/bank-accounts/:bankAccountId', { customerId, bankAccountId }), {}, options);
  }

  /**
   * Lists a customer's debit cards.
   *
   * Global. Your subscription plan covers it.
   * @param customerId - The customer ID.
   */
  listCards(customerId: Id, options?: RequestOptions) {
    return this.send<{ cards: CardRecord[] }>('GET', route('/customers/:customerId/cards', { customerId }), {}, options);
  }

  /**
   * Deactivates a customer's card.
   *
   * Global. Sends a webhook. Your subscription plan covers it.
   * @param customerId - The customer ID.
   * @param cardId - The card ID from `listCards()`.
   * @param input - Optional `disabled`.
   */
  deactivateCard(customerId: Id, cardId: Id, input: DeactivateCardInput = {}, options?: RequestOptions) {
    return this.send('PATCH', route('/customers/:customerId/cards/:cardId', { customerId, cardId }), { body: input }, options);
  }

  /**
   * Removes a card from a customer.
   *
   * Global. Sends a webhook. Your subscription plan covers it.
   * @param customerId - The customer ID.
   * @param cardId - The card ID from `listCards()`.
   */
  deleteCard(customerId: Id, cardId: Id, options?: RequestOptions) {
    return this.send('DELETE', route('/customers/:customerId/cards/:cardId', { customerId, cardId }), {}, options);
  }

  /**
   * Lists the activity log of a customer.
   *
   * Global. Your subscription plan covers it.
   * @param customerId - The customer ID.
   */
  listLogs(customerId: Id, options?: RequestOptions) {
    return this.send('GET', route('/customers/:customerId/logs', { customerId }), {}, options);
  }
}
