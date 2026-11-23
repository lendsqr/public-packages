import { path } from '../transport';
import type { RequestOptions } from '../types';
import { type Id, Module } from './module';

/**
 * Scoring inputs are defined by each decision model's settings
 * (see `getModelSettings`), so the SDK passes them through unchanged.
 */
export type ScoringInput = Record<string, unknown>;

export class DecisioningModule extends Module {
  /** `GET /decisioning/models` */
  listModels(options?: RequestOptions) {
    return this.send('GET', '/decisioning/models', {}, options);
  }

  /** `GET /decisioning/models/:id/settings`: the inputs a model expects. */
  getModelSettings(modelId: Id, options?: RequestOptions) {
    return this.send('GET', path`/decisioning/models/${modelId}/settings`, {}, options);
  }

  /** `POST /decisioning/models/:id`: score a borrower with a specific model. The body must not be empty. */
  scoreWithModel(modelId: Id, input: ScoringInput, options?: RequestOptions) {
    return this.send('POST', path`/decisioning/models/${modelId}`, { body: input }, options);
  }

  /** `POST /decisioning/scoring`: score with the organization's default model. */
  score(input: ScoringInput, options?: RequestOptions) {
    return this.send('POST', '/decisioning/scoring', { body: input }, options);
  }
}
