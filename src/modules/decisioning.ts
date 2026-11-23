import { path } from '../transport';
import type { RequestOptions } from '../types';
import { type Id, Module } from './module';

/** The fields come from the model's settings. See `getModelSettings`. */
export type ScoringInput = Record<string, unknown>;

export class DecisioningModule extends Module {
  listModels(options?: RequestOptions) {
    return this.send('GET', '/decisioning/models', {}, options);
  }

  /** The inputs a model expects. */
  getModelSettings(modelId: Id, options?: RequestOptions) {
    return this.send('GET', path`/decisioning/models/${modelId}/settings`, {}, options);
  }

  /** Score a borrower with a specific model. The body must not be empty. */
  scoreWithModel(modelId: Id, input: ScoringInput, options?: RequestOptions) {
    return this.send('POST', path`/decisioning/models/${modelId}`, { body: input }, options);
  }

  /** Score with the organization's default model. */
  score(input: ScoringInput, options?: RequestOptions) {
    return this.send('POST', '/decisioning/scoring', { body: input }, options);
  }
}
