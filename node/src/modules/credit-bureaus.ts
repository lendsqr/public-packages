import { route } from '../transport';
import type { RequestOptions } from '../types';
import { Module } from './module';

/** Credit reports from Nigerian credit bureaus. */
export class CreditBureausModule extends Module {
  /**
   * Returns the Credit Registry report of a BVN.
   *
   * Billed. Nigeria only.
   * @param bvn - The 11-digit Bank Verification Number.
   */
  getCreditRegistry(bvn: string, options?: RequestOptions) {
    return this.send('GET', route('/credit-check/cr/:bvn', { bvn }), {}, options);
  }

  /**
   * Returns the Credit Registry report through the legacy route.
   * @deprecated Use `getCreditRegistry()`.
   */
  getCreditRegistryLegacy(bvn: string, options?: RequestOptions) {
    return this.send('GET', route('/creditbureaus/cr/:bvn', { bvn }), {}, options);
  }

  /**
   * Returns the CRC Credit Bureau report of a BVN.
   *
   * Billed. Nigeria only.
   * @param bvn - The 11-digit Bank Verification Number.
   */
  getCrc(bvn: string, options?: RequestOptions) {
    return this.send('GET', route('/credit-check/crc/:bvn', { bvn }), {}, options);
  }

  /**
   * Returns the CRC report through the legacy route.
   * @deprecated Use `getCrc()`.
   */
  getCrcLegacy(bvn: string, options?: RequestOptions) {
    return this.send('GET', route('/creditbureaus/crc/:bvn', { bvn }), {}, options);
  }

  /**
   * Returns the FirstCentral Credit Bureau report of a BVN.
   *
   * Billed. Nigeria only.
   * @param bvn - The 11-digit Bank Verification Number.
   */
  getFirstCentral(bvn: string, options?: RequestOptions) {
    return this.send('GET', route('/creditbureaus/firstcentral/:bvn', { bvn }), {}, options);
  }
}
