import { route } from '../transport';
import type { RequestOptions } from '../types';
import { Module } from './module';

export class CreditBureausModule extends Module {
  getCreditRegistry(bvn: string, options?: RequestOptions) {
    return this.send('GET', route('/credit-check/cr/:bvn', { bvn }), {}, options);
  }

  /** @deprecated Use `getCreditRegistry()`. */
  getCreditRegistryLegacy(bvn: string, options?: RequestOptions) {
    return this.send('GET', route('/creditbureaus/cr/:bvn', { bvn }), {}, options);
  }

  getCrc(bvn: string, options?: RequestOptions) {
    return this.send('GET', route('/credit-check/crc/:bvn', { bvn }), {}, options);
  }

  /** @deprecated Use `getCrc()`. */
  getCrcLegacy(bvn: string, options?: RequestOptions) {
    return this.send('GET', route('/creditbureaus/crc/:bvn', { bvn }), {}, options);
  }

  getFirstCentral(bvn: string, options?: RequestOptions) {
    return this.send('GET', route('/creditbureaus/firstcentral/:bvn', { bvn }), {}, options);
  }
}
