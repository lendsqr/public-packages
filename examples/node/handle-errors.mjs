// Free. Works in every country. Asks for a data path that does not exist and shows the typed error.
import { Lendsqr, LendsqrApiError } from 'lendsqr';

const lendsqr = new Lendsqr();

try {
  await lendsqr.data.fetchCustom('/no-such-path');
} catch (error) {
  if (!(error instanceof LendsqrApiError)) throw error;
  console.log('Status:', error.status);
  console.log('Message:', error.message);
  console.log('Route:', error.route);
  console.log('Request ID:', error.requestId);
}
