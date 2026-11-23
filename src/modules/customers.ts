import type { BankAccountRecord, CardRecord, CustomerDetailRecord, CustomerRecord } from '../records';
import { path } from '../transport';
import type { RequestOptions } from '../types';
import { type Id, Module } from './module';

export interface CustomerDocument {
  type_id: number;
  sub_type_id?: number;
  url: string;
}

/**
 * Body for `create` and `getOrCreate`. Names come from the BVN lookup, so there are no name fields.
 * Adjutor sets `notify_user: false` itself. Pass either `state_id` or `state` (and either `lga_id`
 * or `lga`), not both.
 */
export interface CreateCustomerInput {
  phone_number: string;
  bvn_phone_number: string;
  bvn: string;
  /** ISO date, e.g. `1990-01-31`. */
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
  /** 4 digits; repeated digits and simple sequences are rejected. */
  pin?: string;
  password?: string;
}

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

/** Express onboarding. Additional fields are accepted and forwarded. */
export interface OnboardCustomerInput {
  phone_number: string;
  email: string;
  first_name: string;
  last_name: string;
  dob: string;
  address: string;
  middle_name?: string | null;
  /** Required by Pecunia when the BVN lookup does not return a gender, for example `Male` or `Female`. */
  gender?: string;
  /** Customer transaction PIN. Required when the organization's onboarding rules ask for it. */
  pin?: string;
  /** Optional in the API, but the organization's onboarding rules can require it. */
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

export interface AddBankAccountInput {
  account_number: string;
  bank_code: string;
  account_name?: string | null;
  /** Defaults to `bank`. */
  account_type?: string;
  reference?: string | null;
  transit_number?: string | null;
}

export interface DeactivateCardInput {
  /** Defaults to `true`, so an empty body disables the card. */
  disabled?: boolean;
}

/**
 * Customer management. These are configured (dynamic) Adjutor routes: list endpoints
 * take no filter or pagination options, because Adjutor does not forward them.
 */
export class CustomersModule extends Module {
  /**
   * `GET /customers`: the first page of customers, at the upstream default page size.
   * Adjutor neither forwards paging options nor returns page info on this route.
   */
  list(options?: RequestOptions) {
    return this.send<{ users: CustomerRecord[] }>('GET', '/customers', {}, options);
  }

  /** `GET /customers/:id` */
  get(customerId: Id, options?: RequestOptions) {
    return this.send<{ user: CustomerDetailRecord }>('GET', path`/customers/${customerId}`, {}, options);
  }

  /** `POST /customers`. Triggers a webhook when configured. */
  create(input: CreateCustomerInput, options?: RequestOptions) {
    return this.send<{ user: CustomerRecord }>('POST', '/customers', { body: input }, options);
  }

  /** `POST /customers/get-or-create`: returns the existing customer for these details or creates one. */
  getOrCreate(input: CreateCustomerInput, options?: RequestOptions) {
    return this.send('POST', '/customers/get-or-create', { body: input }, options);
  }

  /** `POST /onboard/customer` */
  onboard(input: OnboardCustomerInput, options?: RequestOptions) {
    return this.send('POST', '/onboard/customer', { body: input }, options);
  }

  /** `PATCH /customers/:id` */
  update(customerId: Id, input: UpdateCustomerInput, options?: RequestOptions) {
    return this.send<{ user: CustomerRecord }>('PATCH', path`/customers/${customerId}`, { body: input }, options);
  }

  /** `PUT /customers/:id/activate`. Returns no customer data; call `get()` afterwards if you need it. */
  activate(customerId: Id, options?: RequestOptions) {
    return this.send<null>('PUT', path`/customers/${customerId}/activate`, {}, options);
  }

  /** `GET /customers/:id/bank-accounts` */
  listBankAccounts(customerId: Id, options?: RequestOptions) {
    return this.send<{ banks: BankAccountRecord[] }>('GET', path`/customers/${customerId}/bank-accounts`, {}, options);
  }

  /** `POST /customers/:id/bank-accounts` */
  addBankAccount(customerId: Id, input: AddBankAccountInput, options?: RequestOptions) {
    return this.send('POST', path`/customers/${customerId}/bank-accounts`, { body: input }, options);
  }

  /** `DELETE /customers/:id/bank-accounts/:bankAccountId` */
  deleteBankAccount(customerId: Id, bankAccountId: Id, options?: RequestOptions) {
    return this.send('DELETE', path`/customers/${customerId}/bank-accounts/${bankAccountId}`, {}, options);
  }

  /** `GET /customers/:id/cards` */
  listCards(customerId: Id, options?: RequestOptions) {
    return this.send<{ cards: CardRecord[] }>('GET', path`/customers/${customerId}/cards`, {}, options);
  }

  /** `PATCH /customers/:id/cards/:cardId` */
  deactivateCard(customerId: Id, cardId: Id, input: DeactivateCardInput = {}, options?: RequestOptions) {
    return this.send('PATCH', path`/customers/${customerId}/cards/${cardId}`, { body: input }, options);
  }

  /** `DELETE /customers/:id/cards/:cardId` */
  deleteCard(customerId: Id, cardId: Id, options?: RequestOptions) {
    return this.send('DELETE', path`/customers/${customerId}/cards/${cardId}`, {}, options);
  }

  /** `GET /customers/:id/logs` */
  listLogs(customerId: Id, options?: RequestOptions) {
    return this.send('GET', path`/customers/${customerId}/logs`, {}, options);
  }
}
