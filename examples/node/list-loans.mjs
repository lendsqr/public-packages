// Free. Works in every country. Reads the newest page of your organization's loans.
import { Lendsqr } from 'lendsqr';

const lendsqr = new Lendsqr();

const { body } = await lendsqr.data.fetch('/loans', { orderby: 'created_on', orderdir: 'desc', page: 1, limit: 5 });
console.log(`Page ${body.meta.page} of ${body.meta.total_pages}, ${body.meta.total} loans in all`);
