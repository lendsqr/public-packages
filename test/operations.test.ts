import { describe, expect, it } from 'vitest';
import { type AdjutorClient, AdjutorError } from '../src';
import { createTestClient } from './helpers';

interface Operation {
  /** `module.method`, used to prove every public method is covered. */
  name: string;
  call: (client: AdjutorClient) => Promise<unknown>;
  method: string;
  path: string;
  query?: Record<string, string>;
  body?: unknown;
}

const BVN = '22212345678';
const bankAccount = { account_number: '0123456789', bank_code: '058' };
const customer = {
  phone_number: '+2348012345678',
  bvn_phone_number: '08012345678',
  bvn: BVN,
  dob: '1990-01-31',
  email: 'ada@example.com',
  account_number: '0123456789',
  bank_code: '058',
  city: 'Yaba',
  address: '1 Herbert Macaulay Way'
};

const operations: Operation[] = [
  // system and reference data
  { name: 'system.getStatus', call: c => c.system.getStatus(), method: 'GET', path: '/status' },
  { name: 'reference.listBanks', call: c => c.reference.listBanks(), method: 'GET', path: '/banks' },
  { name: 'reference.listBanksLegacy', call: c => c.reference.listBanksLegacy(), method: 'GET', path: '/misc/banks' },
  { name: 'reference.listStates', call: c => c.reference.listStates({ country: 'NGA' }), method: 'GET', path: '/states', query: { country: 'NGA' } },
  { name: 'reference.listLgas', call: c => c.reference.listLgas(25), method: 'GET', path: '/states/25/lgas' },

  // verification
  { name: 'verification.resolveBankAccount', call: c => c.verification.resolveBankAccount(bankAccount), method: 'POST', path: '/verification/bankaccount', body: bankAccount },
  { name: 'verification.resolveBankAccountWithBvn', call: c => c.verification.resolveBankAccountWithBvn(bankAccount), method: 'POST', path: '/verification/bankaccount/bvn', body: bankAccount },
  { name: 'verification.getBvn', call: c => c.verification.getBvn(BVN), method: 'GET', path: `/verification/bvn/${BVN}` },
  { name: 'verification.startBvnConsent', call: c => c.verification.startBvnConsent(BVN, { contact: '08012345678' }), method: 'POST', path: `/verification/bvn/${BVN}`, body: { contact: '08012345678' } },
  { name: 'verification.completeBvnConsent', call: c => c.verification.completeBvnConsent(BVN, { otp: '123456' }), method: 'PUT', path: `/verification/bvn/${BVN}`, body: { otp: '123456' } },
  { name: 'verification.startBvnAccountsConsent', call: c => c.verification.startBvnAccountsConsent(BVN, { contact: 'a@b.co' }), method: 'POST', path: `/verification/bvn/${BVN}/accounts`, body: { contact: 'a@b.co' } },
  { name: 'verification.completeBvnAccountsConsent', call: c => c.verification.completeBvnAccountsConsent(BVN, { otp: '1' }), method: 'PUT', path: `/verification/bvn/${BVN}/accounts`, body: { otp: '1' } },
  { name: 'verification.compareBvnSelfie', call: c => c.verification.compareBvnSelfie(BVN, { image: 'https://img.test/a.jpg' }), method: 'POST', path: `/verification/bvn/${BVN}/selfies`, body: { image: 'https://img.test/a.jpg' } },
  { name: 'verification.getNin', call: c => c.verification.getNin('12345678901'), method: 'GET', path: '/verification/nin/12345678901' },
  { name: 'verification.getEcosystem', call: c => c.verification.getEcosystem(BVN), method: 'GET', path: `/verification/ecosystem/${BVN}` },
  { name: 'verification.getKarma', call: c => c.verification.getKarma('ada@example.com'), method: 'GET', path: '/verification/karma/ada%40example.com' },

  // credit bureaus
  { name: 'creditBureaus.getCreditRegistry', call: c => c.creditBureaus.getCreditRegistry(BVN), method: 'GET', path: `/credit-check/cr/${BVN}` },
  { name: 'creditBureaus.getCreditRegistryLegacy', call: c => c.creditBureaus.getCreditRegistryLegacy(BVN), method: 'GET', path: `/creditbureaus/cr/${BVN}` },
  { name: 'creditBureaus.getCrc', call: c => c.creditBureaus.getCrc(BVN), method: 'GET', path: `/credit-check/crc/${BVN}` },
  { name: 'creditBureaus.getCrcLegacy', call: c => c.creditBureaus.getCrcLegacy(BVN), method: 'GET', path: `/creditbureaus/crc/${BVN}` },
  { name: 'creditBureaus.getFirstCentral', call: c => c.creditBureaus.getFirstCentral(BVN), method: 'GET', path: `/creditbureaus/firstcentral/${BVN}` },

  // decisioning
  { name: 'decisioning.listModels', call: c => c.decisioning.listModels(), method: 'GET', path: '/decisioning/models' },
  { name: 'decisioning.getModelSettings', call: c => c.decisioning.getModelSettings(7), method: 'GET', path: '/decisioning/models/7/settings' },
  { name: 'decisioning.scoreWithModel', call: c => c.decisioning.scoreWithModel(7, { bvn: BVN, amount: 5000 }), method: 'POST', path: '/decisioning/models/7', body: { bvn: BVN, amount: 5000 } },
  { name: 'decisioning.score', call: c => c.decisioning.score({ bvn: BVN }), method: 'POST', path: '/decisioning/scoring', body: { bvn: BVN } },

  // profile
  { name: 'profile.getWallet', call: c => c.profile.getWallet(), method: 'GET', path: '/profile/wallet' },
  { name: 'profile.listPricing', call: c => c.profile.listPricing(), method: 'GET', path: '/profile/pricing' },
  { name: 'profile.listAudit', call: c => c.profile.listAudit({ page: 2, limit: 50 }), method: 'GET', path: '/profile/audit', query: { page: '2', limit: '50' } },

  // bank statements and statement analysis
  { name: 'bankStatements.listBanks', call: c => c.bankStatements.listBanks(), method: 'GET', path: '/bank-statements/mbs/banks' },
  {
    name: 'bankStatements.requestStatement',
    call: c => c.bankStatements.requestStatement({ account_number: '0123456789', bank_id: 3, phone: '0801', applicant_name: 'Ada', days: 90 }),
    method: 'POST',
    path: '/bank-statements/mbs/request',
    body: { account_number: '0123456789', bank_id: 3, phone: '0801', applicant_name: 'Ada', days: 90 }
  },
  {
    name: 'bankStatements.getStatement',
    call: c => c.bankStatements.getStatement({ account_number: '0123456789', ticket_no: 'T-1', password: '1234' }),
    method: 'POST',
    path: '/bank-statements/mbs/statement',
    body: { account_number: '0123456789', ticket_no: 'T-1', password: '1234' }
  },
  {
    name: 'statementAnalysis.submit',
    call: c => c.statementAnalysis.submit({ transactions: [{ amount: 1 }], source_trust: 'caller_system' }),
    method: 'POST',
    path: '/statement-analysis',
    body: { transactions: [{ amount: 1 }], source_trust: 'caller_system' }
  },
  { name: 'statementAnalysis.get', call: c => c.statementAnalysis.get('an_123'), method: 'GET', path: '/statement-analysis/an_123' },

  // SMS
  { name: 'sms.listEntityAccounts', call: c => c.sms.listEntityAccounts('ent-1'), method: 'GET', path: '/oraculi/sms/entities/ent-1/accounts' },
  { name: 'sms.listAccountTransactions', call: c => c.sms.listAccountTransactions('acc-uuid'), method: 'GET', path: '/oraculi/sms/accounts/acc-uuid/transactions' },
  { name: 'sms.listSessionAccounts', call: c => c.sms.listSessionAccounts('s1'), method: 'GET', path: '/oraculi/sms/s1/accounts' },
  { name: 'sms.listSessionTransactions', call: c => c.sms.listSessionTransactions('s1'), method: 'GET', path: '/oraculi/sms/s1/transactions' },
  { name: 'sms.listSessionAccountTransactions', call: c => c.sms.listSessionAccountTransactions('s1', 'GTBank', '0123456789'), method: 'GET', path: '/oraculi/sms/s1/accounts/GTBank/0123456789/transactions' },

  // Notitia data
  { name: 'data.fetch', call: c => c.data.fetch('/loans', { page: 2, limit: 10, status: 'active', orderby: 'created_on' }), method: 'GET', path: '/data/loans', query: { page: '2', limit: '10', status: 'active', orderby: 'created_on' } },
  { name: 'data.listOptions', call: c => c.data.listOptions(), method: 'GET', path: '/data/options' },
  { name: 'data.fetchCustom', call: c => c.data.fetchCustom('/remita/loan-products', { page: 1 }), method: 'GET', path: '/data/remita/loan-products', query: { page: '1' } },

  // customers (dynamic)
  { name: 'customers.list', call: c => c.customers.list(), method: 'GET', path: '/customers' },
  { name: 'customers.get', call: c => c.customers.get(10), method: 'GET', path: '/customers/10' },
  { name: 'customers.create', call: c => c.customers.create(customer), method: 'POST', path: '/customers', body: customer },
  { name: 'customers.getOrCreate', call: c => c.customers.getOrCreate(customer), method: 'POST', path: '/customers/get-or-create', body: customer },
  {
    name: 'customers.onboard',
    call: c => c.customers.onboard({ phone_number: '0801', email: 'a@b.co', first_name: 'Ada', last_name: 'Obi', dob: '1990-01-01', address: 'Yaba', referral: 'x' }),
    method: 'POST',
    path: '/onboard/customer',
    body: { phone_number: '0801', email: 'a@b.co', first_name: 'Ada', last_name: 'Obi', dob: '1990-01-01', address: 'Yaba', referral: 'x' }
  },
  { name: 'customers.update', call: c => c.customers.update(10, { city: 'Ikeja' }), method: 'PATCH', path: '/customers/10', body: { city: 'Ikeja' } },
  { name: 'customers.activate', call: c => c.customers.activate(10), method: 'PUT', path: '/customers/10/activate' },
  { name: 'customers.listBankAccounts', call: c => c.customers.listBankAccounts(10), method: 'GET', path: '/customers/10/bank-accounts' },
  { name: 'customers.addBankAccount', call: c => c.customers.addBankAccount(10, bankAccount), method: 'POST', path: '/customers/10/bank-accounts', body: bankAccount },
  { name: 'customers.deleteBankAccount', call: c => c.customers.deleteBankAccount(10, 4), method: 'DELETE', path: '/customers/10/bank-accounts/4' },
  { name: 'customers.listCards', call: c => c.customers.listCards(10), method: 'GET', path: '/customers/10/cards' },
  { name: 'customers.deactivateCard', call: c => c.customers.deactivateCard(10, 3), method: 'PATCH', path: '/customers/10/cards/3', body: {} },
  { name: 'customers.deleteCard', call: c => c.customers.deleteCard(10, 3), method: 'DELETE', path: '/customers/10/cards/3' },
  { name: 'customers.listLogs', call: c => c.customers.listLogs(10), method: 'GET', path: '/customers/10/logs' },

  // wallets (dynamic)
  { name: 'wallets.listForCustomer', call: c => c.wallets.listForCustomer(10), method: 'GET', path: '/customers/10/wallets' },
  { name: 'wallets.listTransactions', call: c => c.wallets.listTransactions(10, 'w-1', { page: 2, limit: 20, since: '2026-11-01' }), method: 'GET', path: '/customers/10/wallets/w-1/transactions', query: { page: '2', limit: '20', since: '2026-11-01' } },

  // loans (dynamic)
  { name: 'loans.listProducts', call: c => c.loans.listProducts(), method: 'GET', path: '/loan-products' },
  { name: 'loans.listProductsLegacy', call: c => c.loans.listProductsLegacy(), method: 'GET', path: '/loans/products' },
  {
    name: 'loans.scoreCustomer',
    call: c => c.loans.scoreCustomer({ product_id: 1, bvn: BVN, requested_amount: 50000 }),
    method: 'POST',
    path: '/customers/loans/score',
    body: { product_id: 1, bvn: BVN, requested_amount: 50000 }
  },
  { name: 'loans.getOffers', call: c => c.loans.getOffers({ user_id: 10 }), method: 'POST', path: '/customers/loan-offers', body: { user_id: 10 } },
  { name: 'loans.request', call: c => c.loans.request({ user_id: 10, token: 'a.b.c' }), method: 'POST', path: '/customers/loans-request', body: { user_id: 10, token: 'a.b.c' } },
  {
    name: 'loans.book',
    call: c => c.loans.book({ user_id: 10, requested_amount: 50000, proposed_tenor: 30, proposed_tenor_period: 'days' }),
    method: 'POST',
    path: '/customers/loans',
    body: { user_id: 10, requested_amount: 50000, proposed_tenor: 30, proposed_tenor_period: 'days' }
  },
  { name: 'loans.getCustomerLoan', call: c => c.loans.getCustomerLoan(77), method: 'GET', path: '/customers/loans/77' },
  { name: 'loans.listForCustomer', call: c => c.loans.listForCustomer(10), method: 'GET', path: '/customers/10/loans' },
  { name: 'loans.approve', call: c => c.loans.approve(77, { bank_account_id: 4 }), method: 'PUT', path: '/customers/loans/77', body: { bank_account_id: 4 } },
  { name: 'loans.repay', call: c => c.loans.repay(77, { amount: 1000 }), method: 'POST', path: '/customers/loans/77/repay', body: { amount: 1000 } },
  {
    name: 'loans.reverseRepayment',
    call: c => c.loans.reverseRepayment(77, 901, { reversal_reference: 'REV-1', reason: 'Duplicate', provider: 'paystack', provider_reference: 'PSK-9' }),
    method: 'POST',
    path: '/loans/77/repayments/901/reverse',
    body: { reversal_reference: 'REV-1', reason: 'Duplicate', provider: 'paystack', provider_reference: 'PSK-9' }
  },
  { name: 'loans.terminate', call: c => c.loans.terminate(77, { reason: 'Duplicate booking' }), method: 'POST', path: '/loans/77/terminate', body: { reason: 'Duplicate booking' } },

  // direct debit
  { name: 'directDebit.lookupBalance', call: c => c.directDebit.lookupBalance({ mandate_id: 5 }), method: 'POST', path: '/direct-debit/banks/balance-lookup', body: { mandate_id: 5 } },
  { name: 'directDebit.listMandateBanks', call: c => c.directDebit.listMandateBanks(), method: 'GET', path: '/direct-debit-mandates/banks' },
  {
    name: 'directDebit.createMandate',
    call: c => c.directDebit.createMandate({ user_id: 10, account_number: '0123456789', bank_code: '058', amount: 5000, start_date: '2026-12-01', provider: 'lendsqr' }),
    method: 'POST',
    path: '/direct-debit-mandates',
    body: { user_id: 10, account_number: '0123456789', bank_code: '058', amount: 5000, start_date: '2026-12-01', provider: 'lendsqr' }
  },
  { name: 'directDebit.getMandate', call: c => c.directDebit.getMandate(5), method: 'GET', path: '/direct-debit-mandates/5' },
  { name: 'directDebit.debitMandate', call: c => c.directDebit.debitMandate(5, { amount: 500, comments: 'Nov' }), method: 'POST', path: '/direct-debit-mandates/5/debit', body: { amount: 500, comments: 'Nov' } },
  { name: 'directDebit.activateMandate', call: c => c.directDebit.activateMandate(5), method: 'PATCH', path: '/direct-debit-mandates/5/activate', body: {} },
  { name: 'directDebit.deactivateMandate', call: c => c.directDebit.deactivateMandate(5), method: 'PATCH', path: '/direct-debit-mandates/5/deactivate', body: {} },
  { name: 'directDebit.cancelMandate', call: c => c.directDebit.cancelMandate(5, { mandate_id: 5 }), method: 'PATCH', path: '/direct-debit-mandates/5/cancel', body: { mandate_id: 5 } }
];

describe('operation serialization', () => {
  it.each(operations)('$name → $method $path', async op => {
    const { client, requests } = createTestClient();
    await op.call(client);

    expect(requests).toHaveLength(1);
    const [request] = requests;
    expect(request!.method).toBe(op.method);
    expect(request!.url.pathname).toBe(`/v2${op.path}`);
    expect(Object.fromEntries(request!.url.searchParams)).toEqual(op.query ?? {});
    if (op.body === undefined) expect(request!.body).toBeUndefined();
    else expect(JSON.parse(String(request!.body))).toEqual(op.body);
  });

  it('covers every public SDK method', () => {
    const { client } = createTestClient();
    const exposed = Object.entries(client).flatMap(([moduleName, module]) =>
      Object.getOwnPropertyNames(Object.getPrototypeOf(module))
        .filter(name => name !== 'constructor')
        .map(name => `${moduleName}.${name}`)
    );
    expect(exposed.sort()).toEqual(operations.map(op => op.name).sort());
  });

  it('does not expose HTTP 410 routes or wallet transfer', () => {
    const routes = operations.map(op => `${op.method} ${op.path}`);
    expect(routes).not.toContain('POST /loans/initialize');
    expect(routes).not.toContain('POST /payments/initialize');
    expect(routes).not.toContain('POST /customers/10/wallets/w-1/transactions');
  });
});

describe('path encoding', () => {
  it.each(['..', '.', ''])('rejects the path segment %j before sending', async segment => {
    const { client, fetchMock } = createTestClient();
    await expect(client.customers.update(segment, {})).rejects.toThrow(AdjutorError);
    await expect(client.data.fetchCustom(`../../credit-check/cr/${segment || 'x'}`)).rejects.toThrow(AdjutorError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('encodes caller-supplied path segments', async () => {
    const { client, requests } = createTestClient();
    await client.verification.getKarma('../profile/wallet');
    expect(requests[0]!.url.pathname).toBe('/v2/verification/karma/..%2Fprofile%2Fwallet');
  });

  it('encodes each Notitia path segment and ignores extra slashes', async () => {
    const { client, requests } = createTestClient();
    await client.data.fetchCustom('//loans/a b/');
    expect(requests[0]!.url.pathname).toBe('/v2/data/loans/a%20b');
  });

  it('drops undefined query values', async () => {
    const { client, requests } = createTestClient();
    await client.profile.listAudit({ page: 1 });
    await client.wallets.listTransactions(1, 2);
    expect(Object.fromEntries(requests[0]!.url.searchParams)).toEqual({ page: '1' });
    expect(requests[1]!.url.search).toBe('');
  });
});

describe('statement analysis uploads', () => {
  it('sends files as multipart without a JSON content type', async () => {
    const { client, requests } = createTestClient();
    await client.statementAnalysis.submit({
      files: [{ data: new Blob(['%PDF-1.4'], { type: 'application/pdf' }), filename: 'statement.pdf' }],
      password: 'secret',
      metadata: { channel: 'web' }
    });

    const form = requests[0]!.body as FormData;
    expect(form).toBeInstanceOf(FormData);
    expect(requests[0]!.headers['content-type']).toBeUndefined();
    expect((form.get('files') as File).name).toBe('statement.pdf');
    expect(form.get('password')).toBe('secret');
    expect(form.get('metadata')).toBe('{"channel":"web"}');
  });
});
