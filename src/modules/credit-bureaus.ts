import { path } from '../transport';
import type { RequestOptions } from '../types';
import { Module } from './module';

/** All methods take an 11-digit BVN starting with `2`. Report data is provider-defined. */
export class CreditBureausModule extends Module {
  /** `GET /credit-check/cr/:bvn`: Credit Registry report. */
  getCreditRegistry(bvn: string, options?: RequestOptions) {
    return this.send('GET', path`/credit-check/cr/${bvn}`, {}, options);
  }

  /**
   * `GET /creditbureaus/cr/:bvn`, a legacy alias.
   * @deprecated Use `getCreditRegistry()`.
   */
  getCreditRegistryLegacy(bvn: string, options?: RequestOptions) {
    return this.send('GET', path`/creditbureaus/cr/${bvn}`, {}, options);
  }

  /** `GET /credit-check/crc/:bvn`: CRC report. */
  getCrc(bvn: string, options?: RequestOptions) {
    return this.send('GET', path`/credit-check/crc/${bvn}`, {}, options);
  }

  /**
   * `GET /creditbureaus/crc/:bvn`, a legacy alias.
   * @deprecated Use `getCrc()`.
   */
  getCrcLegacy(bvn: string, options?: RequestOptions) {
    return this.send('GET', path`/creditbureaus/crc/${bvn}`, {}, options);
  }

  /** `GET /creditbureaus/firstcentral/:bvn`: FirstCentral report. */
  getFirstCentral(bvn: string, options?: RequestOptions) {
    return this.send('GET', path`/creditbureaus/firstcentral/${bvn}`, {}, options);
  }
}
