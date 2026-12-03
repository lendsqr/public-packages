// Read only. Works in every country. The price depends on your plan. Lists your loan products.
import { Lendsqr } from 'lendsqr';

const lendsqr = new Lendsqr();

const { body } = await lendsqr.loans.listProducts();
console.log(body.data);
