// Billed. Nigeria only. Looks up the name on a NUBAN account.
// Set EXAMPLE_ACCOUNT_NUMBER and EXAMPLE_BANK_CODE to a test account of your environment.
import { Lendsqr } from 'lendsqr';

const lendsqr = new Lendsqr();

const { body } = await lendsqr.verification.resolveBankAccount({
  account_number: process.env.EXAMPLE_ACCOUNT_NUMBER,
  bank_code: process.env.EXAMPLE_BANK_CODE ?? '058'
});
console.log('Account name:', body.data.account_name);
console.log('Cost:', body.meta?.cost, body.meta?.currency);
