// Free. Shows the API status and the first Nigerian banks with their codes.
import { Lendsqr } from 'lendsqr';

const lendsqr = new Lendsqr();

const status = await lendsqr.system.getStatus();
console.log('API status:', status.status);

const { body } = await lendsqr.reference.listBanks();
for (const bank of body.data.slice(0, 5)) {
  console.log(bank.shortcode, bank.name);
}
