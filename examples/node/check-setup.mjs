// Free. Works in every country. Shows the API status, your API wallet and the number of priced services.
import { Lendsqr } from 'lendsqr';

const lendsqr = new Lendsqr();

const status = await lendsqr.system.getStatus();
console.log('API status:', status.status);

const { body: wallet } = await lendsqr.profile.getWallet();
console.log('Wallet:', wallet.data);

const { body: pricing } = await lendsqr.profile.listPricing();
console.log('Priced services:', pricing.data.length);
