import { describe, expect, it } from 'vitest';
import { LendsqrApiError, LendsqrClient } from '../src';

const env = process.env;
const enabled = env.ADJUTOR_LIVE_TEST === '1';

if (enabled && !env.ADJUTOR_SECRET_KEY?.startsWith('sk_test_')) {
  throw new Error('The live test needs ADJUTOR_SECRET_KEY set to an sk_test_ key.');
}
if (enabled && !env.ADJUTOR_BASE_URL) {
  throw new Error('The live test needs ADJUTOR_BASE_URL.');
}

const baseUrl = env.ADJUTOR_BASE_URL ?? 'http://localhost:3000/adjutor/v2';
const lendsqr = new LendsqrClient({ apiKey: env.ADJUTOR_SECRET_KEY ?? 'unused', baseUrl, timeoutMs: 60_000 });

const expectApiError = async (call: Promise<unknown>, status: number) => {
  const error = await call.catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(LendsqrApiError);
  expect((error as LendsqrApiError).status).toBe(status);
};

describe.skipIf(!enabled)('live gateway', { timeout: 60_000 }, () => {
  it('reads reference data and the profile', async () => {
    expect((await lendsqr.system.getStatus()).status).toBe(200);
    expect((await lendsqr.reference.listBanks()).status).toBe(200);
    expect((await lendsqr.profile.getWallet()).status).toBe(200);
    expect((await lendsqr.profile.listPricing()).status).toBe(200);
    expect((await lendsqr.profile.listAudit({ page: 1, limit: 5 })).status).toBe(200);
    expect((await lendsqr.decisioning.listModels()).status).toBe(200);
    expect((await lendsqr.directDebit.listMandateBanks()).status).toBe(200);

    const states = await lendsqr.reference.listStates();
    const [state] = states.body.data as { id: number }[];
    if (state) expect((await lendsqr.reference.listLgas(state.id)).status).toBe(200);
  });

  it('reads Notitia data', async () => {
    expect((await lendsqr.data.listOptions()).status).toBe(200);
    const loans = await lendsqr.data.fetch('/loans', { limit: 1 });
    expect(loans.body.meta.page).toBe(1);
  });

  it('reads a customer and its records', async () => {
    const list = await lendsqr.customers.list();
    const [customer] = list.body.data.users;
    if (!customer?.id) return;

    expect((await lendsqr.customers.get(customer.id)).body.data.user.id).toBe(customer.id);
    expect((await lendsqr.customers.listBankAccounts(customer.id)).status).toBe(200);
    expect((await lendsqr.customers.listCards(customer.id)).status).toBe(200);
    expect((await lendsqr.loans.listForCustomer(customer.id)).status).toBe(200);
  });

  it('returns the gateway status as LendsqrApiError', async () => {
    const unknownKey = new LendsqrClient({ apiKey: 'sk_test_unknownkey', baseUrl });
    await expectApiError(unknownKey.profile.getWallet(), 403);
    await expectApiError(lendsqr.verification.getBvn('123'), 400);
    await expectApiError(lendsqr.data.fetchCustom('/does-not-exist'), 404);
  });

  it.skipIf(!env.ADJUTOR_LIVE_BVN)('looks up a BVN (billed)', async () => {
    expect((await lendsqr.verification.getBvn(env.ADJUTOR_LIVE_BVN ?? '')).status).toBe(200);
  });

  it.skipIf(!env.ADJUTOR_LIVE_ACCOUNT_NUMBER || !env.ADJUTOR_LIVE_BANK_CODE)('resolves a bank account (billed)', async () => {
    const res = await lendsqr.verification.resolveBankAccount({
      account_number: env.ADJUTOR_LIVE_ACCOUNT_NUMBER ?? '',
      bank_code: env.ADJUTOR_LIVE_BANK_CODE ?? ''
    });
    expect(res.status).toBe(200);
  });
});
