// Read only. Works in every country. Your subscription plan covers it, so it has no charge. Lists your loan products.
import { Lendsqr } from 'lendsqr';

const lendsqr = new Lendsqr();

const { body } = await lendsqr.loans.listProducts();
console.log(body.data);
