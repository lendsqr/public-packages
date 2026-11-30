// Free. Shows the balance of your organization's Adjutor wallet.
import { Lendsqr } from 'lendsqr';

const lendsqr = new Lendsqr();

const { body, requestId } = await lendsqr.profile.getWallet();
console.log('Wallet:', body.data);
console.log('Request ID:', requestId);
