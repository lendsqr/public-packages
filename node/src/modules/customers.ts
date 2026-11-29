import type { BankAccountRecord, CardRecord, CustomerDetailRecord, CustomerRecord } from '../records';
import { route } from '../transport';
import type { RequestOptions } from '../types';
import { type Id, Module } from './module';

export interface CustomerDocument {
  type_id: number;
  sub_type_id?: number;
  url: string;
}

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

export interface AddBankAccountInput {
  account_number: string;
  bank_code: string;
  account_name?: string | null;
  account_type?: string;
  reference?: string | null;
  transit_number?: string | null;
}

export interface DeactivateCardInput {
  disabled?: boolean;
}

export class CustomersModule extends Module {
  list(options?: RequestOptions) {
    return this.send<{ users: CustomerRecord[] }>('GET', '/customers', {}, options);
  }

  get(customerId: Id, options?: RequestOptions) {
    return this.send<{ user: CustomerDetailRecord }>('GET', route('/customers/:customerId', { customerId }), {}, options);
  }

  create(input: CreateCustomerInput, options?: RequestOptions) {
    return this.send<{ user: CustomerRecord }>('POST', '/customers', { body: input }, options);
  }

  getOrCreate(input: CreateCustomerInput, options?: RequestOptions) {
    return this.send('POST', '/customers/get-or-create', { body: input }, options);
  }

  onboard(input: OnboardCustomerInput, options?: RequestOptions) {
    return this.send('POST', '/onboard/customer', { body: input }, options);
  }

  update(customerId: Id, input: UpdateCustomerInput, options?: RequestOptions) {
    return this.send<{ user: CustomerRecord }>('PATCH', route('/customers/:customerId', { customerId }), { body: input }, options);
  }

  activate(customerId: Id, options?: RequestOptions) {
    return this.send<null>('PUT', route('/customers/:customerId/activate', { customerId }), {}, options);
  }

  listBankAccounts(customerId: Id, options?: RequestOptions) {
    return this.send<{ banks: BankAccountRecord[] }>('GET', route('/customers/:customerId/bank-accounts', { customerId }), {}, options);
  }

  addBankAccount(customerId: Id, input: AddBankAccountInput, options?: RequestOptions) {
    return this.send('POST', route('/customers/:customerId/bank-accounts', { customerId }), { body: input }, options);
  }

  deleteBankAccount(customerId: Id, bankAccountId: Id, options?: RequestOptions) {
    return this.send('DELETE', route('/customers/:customerId/bank-accounts/:bankAccountId', { customerId, bankAccountId }), {}, options);
  }

  listCards(customerId: Id, options?: RequestOptions) {
    return this.send<{ cards: CardRecord[] }>('GET', route('/customers/:customerId/cards', { customerId }), {}, options);
  }

  deactivateCard(customerId: Id, cardId: Id, input: DeactivateCardInput = {}, options?: RequestOptions) {
    return this.send('PATCH', route('/customers/:customerId/cards/:cardId', { customerId, cardId }), { body: input }, options);
  }

  deleteCard(customerId: Id, cardId: Id, options?: RequestOptions) {
    return this.send('DELETE', route('/customers/:customerId/cards/:cardId', { customerId, cardId }), {}, options);
  }

  listLogs(customerId: Id, options?: RequestOptions) {
    return this.send('GET', route('/customers/:customerId/logs', { customerId }), {}, options);
  }
}
