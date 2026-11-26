// Type-level tests. `npm run typecheck` compiles this file. Vitest does not run it, and no
// request is sent, because `typeChecks` is never called.
import { expectTypeOf } from 'vitest';
import { LendsqrApiError, LendsqrClient } from '../src';

const client = new LendsqrClient({ apiKey: 'sk_test' });

export async function typeChecks() {
  const bvn = await client.verification.getBvn('22212345678');
  expectTypeOf(bvn.status).toEqualTypeOf<number>();
  expectTypeOf(bvn.body.message).toEqualTypeOf<string>();
  expectTypeOf(bvn.traceId).toEqualTypeOf<string | undefined>();

  // @ts-expect-error account_number and bank_code are both required
  await client.verification.resolveBankAccount({ account_number: '0123456789' });

  await client.data.fetch('/loans', { user_id: 1, orderby: 'created_on' });
  // @ts-expect-error account_number is not a filter column of /loans
  await client.data.fetch('/loans', { account_number: '1' });
  // @ts-expect-error a row type does not loosen the filter check
  await client.data.fetch<'/loans', { id: number }>('/loans', { account_number: '1' });
  // @ts-expect-error /remita/loan-products is not a global path, so it needs fetchCustom
  await client.data.fetch('/remita/loan-products');

  const rows = await client.data.fetch<'/loans', { id: number }>('/loans');
  expectTypeOf(rows.body.data[0]?.id).toEqualTypeOf<number | undefined>();

  // @ts-expect-error a loan takes bvn or user_id, not both
  await client.loans.book({ bvn: '22212345678', user_id: 1, requested_amount: 1, proposed_tenor: 1 });

  const customer = await client.customers.get(1);
  expectTypeOf(customer.body.data.user.first_name).toEqualTypeOf<string | undefined>();

  const transactions = await client.wallets.listTransactions(1, 2, { page: 1 });
  expectTypeOf(transactions.body.data.page_info.total_pages).toEqualTypeOf<number | undefined>();

  const activated = await client.customers.activate(1);
  expectTypeOf(activated.body.data).toEqualTypeOf<null>();

  const loan = await client.loans.getCustomerLoan(1);
  expectTypeOf(loan.body.data.loan_amount).toEqualTypeOf<number | undefined>();

  try {
    await client.loans.repay(1, { amount: 1 });
  } catch (error) {
    if (error instanceof LendsqrApiError) expectTypeOf(error.status).toEqualTypeOf<number>();
  }
}
