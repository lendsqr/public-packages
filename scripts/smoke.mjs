// Live smoke test: runs the built SDK against a real Adjutor gateway (local Pecunia or a test
// environment). Read-only calls by default. Set SMOKE_WRITES=1 to also run calls that create or
// change data. Never point this at production with a live key.
//
//   ADJUTOR_SECRET_KEY=sk_... ADJUTOR_BASE_URL=http://localhost:3000/adjutor/v2 npm run smoke
//
// Optional: SMOKE_BVN, SMOKE_ACCOUNT_NUMBER and SMOKE_BANK_CODE enable billable verification
// calls (these debit the organisation's test wallet).
import { AdjutorApiError, AdjutorClient } from '../dist/index.js';

const { ADJUTOR_SECRET_KEY, ADJUTOR_BASE_URL, SMOKE_WRITES, SMOKE_BVN, SMOKE_ACCOUNT_NUMBER, SMOKE_BANK_CODE } = process.env;
if (!ADJUTOR_SECRET_KEY || !ADJUTOR_BASE_URL) {
  console.error('Set ADJUTOR_SECRET_KEY and ADJUTOR_BASE_URL.');
  process.exit(1);
}
if (/lendsqr\.com/.test(ADJUTOR_BASE_URL) && !process.env.SMOKE_ALLOW_REMOTE) {
  console.error(`Refusing to run against ${ADJUTOR_BASE_URL}. Set SMOKE_ALLOW_REMOTE=1 if this is a test environment.`);
  process.exit(1);
}

const adjutor = new AdjutorClient({ apiKey: ADJUTOR_SECRET_KEY, baseUrl: ADJUTOR_BASE_URL, timeoutMs: 60_000 });
const results = [];

/** Runs one call, records pass/fail, and returns the response body (or undefined on failure). */
const check = async (name, call, { expectStatus } = {}) => {
  const started = Date.now();
  try {
    const res = await call();
    const data = res.body?.data;
    const shape = Array.isArray(data) ? `array(${data.length})` : data && typeof data === 'object' ? `{ ${Object.keys(data).join(', ')} }` : JSON.stringify(data);
    results.push({ name, ok: true, status: res.status, ms: Date.now() - started, requestId: res.requestId, shape });
    return res.body;
  } catch (error) {
    const expected = error instanceof AdjutorApiError && expectStatus === error.status;
    results.push({
      name,
      ok: expected,
      status: error.status ?? error.reason ?? error.name,
      ms: Date.now() - started,
      requestId: error.requestId,
      shape: expected ? '(expected error)' : error.message
    });
    return undefined;
  }
};

// Health, reference data and profile.
await check('system.getStatus', () => adjutor.system.getStatus());
await check('reference.listBanks', () => adjutor.reference.listBanks());
await check('reference.listBanksLegacy', () => adjutor.reference.listBanksLegacy());
const states = await check('reference.listStates', () => adjutor.reference.listStates());
const firstStateId = states?.data?.[0]?.id;
if (firstStateId) await check('reference.listLgas', () => adjutor.reference.listLgas(firstStateId));
await check('profile.getWallet', () => adjutor.profile.getWallet());
await check('profile.listPricing', () => adjutor.profile.listPricing());
await check('profile.listAudit', () => adjutor.profile.listAudit({ page: 1, limit: 5 }));
await check('decisioning.listModels', () => adjutor.decisioning.listModels());
await check('bankStatements.listBanks', () => adjutor.bankStatements.listBanks());
await check('directDebit.listMandateBanks', () => adjutor.directDebit.listMandateBanks());
await check('loans.listProducts', () => adjutor.loans.listProducts());
await check('loans.listProductsLegacy', () => adjutor.loans.listProductsLegacy());

// Notitia data.
await check('data.listOptions', () => adjutor.data.listOptions());
await check('data.fetch /loans', () => adjutor.data.fetch('/loans', { limit: 1 }));
await check('data.fetchCustom unknown path → 404', () => adjutor.data.fetchCustom('/does-not-exist'), { expectStatus: 404 });

// Customers, following IDs from the list so each typed response gets exercised.
const customers = await check('customers.list', () => adjutor.customers.list());
const customerId = customers?.data?.users?.[0]?.id;
if (customerId) {
  await check('customers.get', () => adjutor.customers.get(customerId));
  await check('customers.listBankAccounts', () => adjutor.customers.listBankAccounts(customerId));
  await check('customers.listCards', () => adjutor.customers.listCards(customerId));
  await check('customers.listLogs', () => adjutor.customers.listLogs(customerId));
  const wallets = await check('wallets.listForCustomer', () => adjutor.wallets.listForCustomer(customerId));
  const walletId = wallets?.data?.wallets?.[0]?.id;
  if (walletId) {
    await check('wallets.listTransactions', () => adjutor.wallets.listTransactions(customerId, walletId, { page: 1, limit: 5 }));
  }
  const loans = await check('loans.listForCustomer', () => adjutor.loans.listForCustomer(customerId));
  const loanId = loans?.data?.loans?.[0]?.id ?? loans?.data?.[0]?.id;
  if (loanId) await check('loans.getCustomerLoan', () => adjutor.loans.getCustomerLoan(loanId));
}
await check('customers.get unknown → 404', () => adjutor.customers.get(999_999_999), { expectStatus: 404 });

// Error handling: a bad key must surface as an API error with the server's status.
await check(
  'unknown API key → 403',
  () => new AdjutorClient({ apiKey: 'sk_test_unknownkey', baseUrl: ADJUTOR_BASE_URL }).profile.getWallet(),
  { expectStatus: 403 }
);
await check('validation error → 400', () => adjutor.verification.getBvn('123'), { expectStatus: 400 });

// Billable verification calls, only when test identities are supplied.
if (SMOKE_ACCOUNT_NUMBER && SMOKE_BANK_CODE) {
  await check('verification.resolveBankAccount', () =>
    adjutor.verification.resolveBankAccount({ account_number: SMOKE_ACCOUNT_NUMBER, bank_code: SMOKE_BANK_CODE })
  );
}
if (SMOKE_BVN) await check('verification.getBvn', () => adjutor.verification.getBvn(SMOKE_BVN));

// Writes, only on request.
if (SMOKE_WRITES === '1' && customerId) {
  await check('customers.update', () => adjutor.customers.update(customerId, { city: 'Yaba' }));
}

console.table(results.map(({ name, ok, status, ms, requestId, shape }) => ({ name, ok: ok ? '✓' : '✗', status, ms, requestId, shape: String(shape).slice(0, 80) })));
const failed = results.filter(r => !r.ok);
console.log(`${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
