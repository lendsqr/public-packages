import { route } from '../transport';
import type { RequestOptions } from '../types';
import { type Id, Module } from './module';

/** The query of `reference.listStates()`. `country` is an ISO 3166-1 alpha-3 code. Nigeria is the default. */
export type ListStatesQuery = {
  country?: string;
};

/** Banks, states and local government areas. */
export class ReferenceModule extends Module {
  /**
   * Lists the Nigerian banks and their bank codes.
   *
   * Free. Nigeria only.
   */
  listBanks(options?: RequestOptions) {
    return this.send('GET', '/banks', {}, options);
  }

  /**
   * Lists the Nigerian banks through the legacy route.
   * @deprecated Use `listBanks()`.
   */
  listBanksLegacy(options?: RequestOptions) {
    return this.send('GET', '/misc/banks', {}, options);
  }

  /**
   * Lists the states of a country.
   *
   * Free. Global.
   * @param query - `country` is the ISO 3166-1 alpha-3 code, for example `"NGA"`. Nigeria is the default.
   */
  listStates(query: ListStatesQuery = {}, options?: RequestOptions) {
    return this.send('GET', '/states', { query }, options);
  }

  /**
   * Lists the local government areas of a state.
   *
   * Free. Global.
   * @param stateId - The state ID from `listStates()`.
   */
  listLgas(stateId: Id, options?: RequestOptions) {
    return this.send('GET', route('/states/:stateId/lgas', { stateId }), {}, options);
  }
}
