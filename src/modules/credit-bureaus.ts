import { path } from '../transport';
import type { RequestOptions } from '../types';
import { Module } from './module';

/** All methods take an 11-digit BVN starting with `2`. Report data is provider-defined. */
export class CreditBureausModule extends Module {
  getCreditRegistry(bvn: string, options?: RequestOptions) {
    return this.send('GET', path`/credit-check/cr/${bvn}`, {}, options);
  }

  /** @deprecated Use `getCreditRegistry()`. */
  getCreditRegistryLegacy(bvn: string, options?: RequestOptions) {
    return this.send('GET', path`/creditbureaus/cr/${bvn}`, {}, options);
  }

  getCrc(bvn: string, options?: RequestOptions) {
    return this.send('GET', path`/credit-check/crc/${bvn}`, {}, options);
  }

  /** @deprecated Use `getCrc()`. */
  getCrcLegacy(bvn: string, options?: RequestOptions) {
    return this.send('GET', path`/creditbureaus/crc/${bvn}`, {}, options);
  }

  getFirstCentral(bvn: string, options?: RequestOptions) {
    return this.send('GET', path`/creditbureaus/firstcentral/${bvn}`, {}, options);
  }
}
