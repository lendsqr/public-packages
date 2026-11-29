import { route } from '../transport';
import type { RequestOptions } from '../types';
import { type Id, Module } from './module';

export type ListStatesQuery = {
  country?: string;
};

export class ReferenceModule extends Module {
  listBanks(options?: RequestOptions) {
    return this.send('GET', '/banks', {}, options);
  }

  /** @deprecated Use `listBanks()`. */
  listBanksLegacy(options?: RequestOptions) {
    return this.send('GET', '/misc/banks', {}, options);
  }

  listStates(query: ListStatesQuery = {}, options?: RequestOptions) {
    return this.send('GET', '/states', { query }, options);
  }

  listLgas(stateId: Id, options?: RequestOptions) {
    return this.send('GET', route('/states/:stateId/lgas', { stateId }), {}, options);
  }
}
