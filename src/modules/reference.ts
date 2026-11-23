import { path } from '../transport';
import type { RequestOptions } from '../types';
import { type Id, Module } from './module';

export type ListStatesQuery = {
  /** Three-letter uppercase country code, e.g. `NGA`. */
  country?: string;
};

export class ReferenceModule extends Module {
  /** `GET /banks` */
  listBanks(options?: RequestOptions) {
    return this.send('GET', '/banks', {}, options);
  }

  /**
   * `GET /misc/banks`, a legacy alias of `GET /banks`.
   * @deprecated Use `listBanks()`.
   */
  listBanksLegacy(options?: RequestOptions) {
    return this.send('GET', '/misc/banks', {}, options);
  }

  /** `GET /states` */
  listStates(query: ListStatesQuery = {}, options?: RequestOptions) {
    return this.send('GET', '/states', { query }, options);
  }

  /** `GET /states/:state_id/lgas` */
  listLgas(stateId: Id, options?: RequestOptions) {
    return this.send('GET', path`/states/${stateId}/lgas`, {}, options);
  }
}
