import { path } from '../transport';
import type { RequestOptions } from '../types';
import { type Id, Module } from './module';

export type ScoringInput = Record<string, unknown>;

export class DecisioningModule extends Module {
  listModels(options?: RequestOptions) {
    return this.send('GET', '/decisioning/models', {}, options);
  }

  getModelSettings(modelId: Id, options?: RequestOptions) {
    return this.send('GET', path`/decisioning/models/${modelId}/settings`, {}, options);
  }

  scoreWithModel(modelId: Id, input: ScoringInput, options?: RequestOptions) {
    return this.send('POST', path`/decisioning/models/${modelId}`, { body: input }, options);
  }

  score(input: ScoringInput, options?: RequestOptions) {
    return this.send('POST', '/decisioning/scoring', { body: input }, options);
  }
}
