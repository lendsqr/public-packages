// Writes data. Works in every country. Your subscription plan covers it, so it has no charge.
// Books a loan of 50,000 over 3 months for an existing customer. It does not approve the loan, so no money moves.
// Set EXAMPLE_CUSTOMER_ID and EXAMPLE_PRODUCT_ID to a test customer and a loan product of your test environment.
import { Lendsqr } from 'lendsqr';

const lendsqr = new Lendsqr();

const { body } = await lendsqr.loans.book({
  user_id: Number(process.env.EXAMPLE_CUSTOMER_ID),
  product_id: Number(process.env.EXAMPLE_PRODUCT_ID),
  requested_amount: 50000,
  proposed_tenor: 3,
  proposed_tenor_period: 'months'
});
console.log(body.data);
