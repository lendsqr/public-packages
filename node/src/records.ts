/** A date or date-time string, as Adjutor sends it. */
export type IsoDate = string;
/** A boolean that Adjutor can send as `true`, `false`, `1` or `0`. */
export type Flag = boolean | 0 | 1;
/** A related record whose shape depends on your organization. */
export type RelatedRecord = Record<string, unknown>;

/** A customer, as Adjutor returns it. Every field is optional, because Adjutor leaves out fields that the upstream did not return. */
export interface CustomerRecord {
  id?: number;
  org_id?: number;
  manager_id?: number | null;
  office_id?: number | null;
  first_name?: string;
  last_name?: string;
  phone_number?: string;
  country?: string;
  language?: string;
  locale?: string;
  timezone?: string;
  email?: string | null;
  email_verified?: Flag | null;
  bvn?: string | null;
  id_document_id?: number | null;
  bvn_phone_number?: string | null;
  bvn_validation_count?: number | null;
  dob?: IsoDate | null;
  charged_for_id_verification?: Flag | null;
  photo_url?: string | null;
  address?: string | null;
  apartment_type?: string | null;
  nearest_landmark?: string | null;
  city?: string | null;
  state?: string | null;
  lga?: string | null;
  gender?: string | null;
  marital_status?: string | null;
  rating?: string | null;
  credit_score?: string | null;
  risk_rating?: string | null;
  selfie_bvn_check?: string | null;
  selfie_id_check?: string | null;
  referred_by?: number | null;
  referral_code?: string | null;
  activated?: Flag | null;
  activated_on?: IsoDate | null;
  last_login_date?: IsoDate | null;
  blacklisted?: Flag | null;
  reason?: string | null;
  created_on?: IsoDate;
  tier?: number;
}

/** A customer's next of kin. */
export interface NextOfKinRecord {
  id?: number;
  first_name?: string | null;
  last_name?: string | null;
  phone_number?: string | null;
  email?: string | null;
  address?: string | null;
  nearest_landmark?: string | null;
  city?: string | null;
  relationship_id?: number | null;
  relationship?: string | null;
  lga_id?: number | null;
  created_on?: IsoDate;
}

/** A customer with next of kin, guarantors and virtual accounts, from `customers.get()`. */
export interface CustomerDetailRecord extends CustomerRecord {
  guarantors?: RelatedRecord[];
  virtual_accounts?: RelatedRecord[];
  borrower_profile?: RelatedRecord | null;
  kin?: NextOfKinRecord | null;
}

/** The bank of a bank account. */
export interface BankDefinitionRecord {
  id?: number;
  base_code?: string | null;
  country?: string;
  ref_code?: string | null;
  code_description?: string | null;
  additional_code?: string | null;
  link_id?: string | null;
  org_id?: number | null;
  url?: string | null;
  meta?: unknown;
  created_on?: IsoDate;
  created_by?: number | null;
  modified_on?: IsoDate | null;
  modified_by?: number | null;
  deleted_flag?: Flag | null;
  deleted_on?: IsoDate | null;
  deleted_by?: number | null;
}

/** A customer's bank account. */
export interface BankAccountRecord {
  id?: number;
  org_id?: number;
  user_id?: number;
  account_number?: string;
  account_name?: string | null;
  authorization_code?: string;
  account_type?: string;
  currency?: string;
  bank_code?: string;
  bvn?: string | null;
  meta?: unknown;
  tier?: string | null;
  is_primary?: Flag | null;
  created_on?: IsoDate;
  created_by?: number | null;
  modified_on?: IsoDate | null;
  modified_by?: number | null;
  deleted_flag?: Flag | null;
  deleted_on?: IsoDate | null;
  deleted_by?: number | null;
  details?: BankDefinitionRecord | null;
}

/** A customer's debit card. */
export interface CardRecord {
  id?: number;
  org_id?: number;
  guarantor_id?: number | null;
  card_owner_name?: string | null;
  card_owner_email?: string | null;
  external_card_id?: number | null;
  currency?: string | null;
  card_type?: string | null;
  card_last4?: string | null;
  card_exp_month?: string | null;
  card_exp_year?: string | null;
  card_bin?: string | null;
  bank?: string | null;
  processor?: string;
  next_retry_time?: IsoDate | null;
  counter?: number | null;
  disabled?: Flag | null;
  disabled_reason?: string | null;
  disabled_date?: IsoDate | null;
  bank_code?: string | null;
  created_on?: IsoDate;
  bank_details?: BankDefinitionRecord | null;
}

/** A customer wallet. */
export interface WalletRecord {
  id?: number;
  org_id?: number;
  user_id?: number | null;
  is_admin?: number | null;
  savings_id?: string | null;
  account_name?: string | null;
  account_no?: string;
  provider?: string | null;
  type?: 'bank' | 'default' | 'restricted' | 'loan_credit_line';
  currency?: string | null;
  account_balance?: number | null;
  balance_last_updated?: IsoDate | null;
  is_primary?: number | null;
  pending_transaction?: number | null;
  created_on?: IsoDate;
  created_by?: number | null;
  modified_on?: IsoDate | null;
  modified_by?: number | null;
  deleted_flag?: Flag | null;
  deleted_on?: IsoDate | null;
  deleted_by?: number | null;
}

/** A wallet transaction. */
export interface WalletTransactionRecord {
  id?: number;
  org_id?: number;
  user_id?: number | null;
  guarantor_id?: number | null;
  wallet_id?: number | null;
  reference?: string;
  currency?: string;
  amount?: number;
  fees?: number | null;
  status?: string;
  description?: string | null;
  meta?: unknown;
  extra_data?: unknown;
  channel?: string | null;
  processor?: string | null;
  source?: string | null;
  source_id?: number | null;
  transaction_date?: IsoDate | null;
  created_on?: IsoDate;
  created_by?: number | null;
  modified_on?: IsoDate | null;
  modified_by?: number | null;
  transaction_entry?: string;
  transaction_type?: string;
}

/** The page information of a paginated response. */
export interface PageInfo {
  page?: number;
  limit?: number;
  total?: number;
  total_pages?: number;
}

/** A loan, from `loans.getCustomerLoan()`. */
export interface LoanRecord {
  id?: number;
  org_id?: number;
  user_id?: number;
  customer_type?: string;
  product_id?: number | null;
  group_id?: number | null;
  tenor_type_id?: number | null;
  tenor?: number | null;
  tenor_period?: string | null;
  status_id?: number;
  card_id?: number | null;
  mandate_id?: number | null;
  bank_account_id?: number | null;
  interest_rate?: number | null;
  interest_period?: string | null;
  account_id?: number | null;
  external_loan_id?: string | null;
  reference?: string | null;
  currency?: string;
  loan_amount?: number;
  interest_due?: number;
  amount_disbursed?: number | null;
  paid?: number;
  paid_to_lender?: number | null;
  pre_updated?: Flag | null;
  reject_reason?: string | null;
  channel?: string | null;
  disburse_to?: 'wallet' | 'bank' | 'third-party' | 'none' | 'restricted-wallet' | null;
  multi_tenor?: Flag | null;
  reminder_mail?: number | null;
  channels?: 'product' | 'distributed_product' | null;
  additional_data?: unknown;
  loan_approval_requirements?: string | null;
  approved_on?: IsoDate | null;
  approved_by?: number | null;
  created_on?: IsoDate;
  created_by?: number | null;
  modified_on?: IsoDate | null;
  modified_by?: number | null;
  deleted_flag?: Flag | null;
  deleted_on?: IsoDate | null;
  deleted_by?: number | null;
  approval_workflow_id?: unknown;
  tenor_type?: { value: string | number; [field: string]: unknown };
  status?: { id: number; status: string; [field: string]: unknown };
  approver?: { full_name: string } | null;
  rejected_by?: { full_name: string } | null;
  guarantor?: RelatedRecord | null;
  guarantors?: RelatedRecord[];
  fees?: RelatedRecord[];
  schedules?: RelatedRecord[];
  loan_transactions?: RelatedRecord[];
  verifications?: RelatedRecord[];
  fees_calculation_history?: RelatedRecord[];
}
