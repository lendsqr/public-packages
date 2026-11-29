import { route } from '../transport';
import type { RequestOptions } from '../types';
import { type Id, Module } from './module';

/** The fields that a decision model needs. `decisioning.getModelSettings()` lists them. */
export type ScoringInput = Record<string, unknown>;

/** Decision models and scoring. */
export class DecisioningModule extends Module {
  /**
   * Lists your organization's decision models.
   *
   * Free. Global.
   */
  listModels(options?: RequestOptions) {
    return this.send('GET', '/decisioning/models', {}, options);
  }

  /**
   * Returns the settings of a decision model, including the fields that scoring needs.
   *
   * Free. Global.
   * @param modelId - The decision model ID from `listModels()`.
   */
  getModelSettings(modelId: Id, options?: RequestOptions) {
    return this.send('GET', route('/decisioning/models/:modelId/settings', { modelId }), {}, options);
  }

  /**
   * Scores a customer with a decision model.
   *
   * Billed. Global.
   * @param modelId - The decision model ID.
   * @param input - The fields that the model needs. `getModelSettings()` lists them. The SDK sends them unchanged.
   */
  scoreWithModel(modelId: Id, input: ScoringInput, options?: RequestOptions) {
    return this.send('POST', route('/decisioning/models/:modelId', { modelId }), { body: input }, options);
  }

  /**
   * Scores a customer with your organization's default decision model.
   *
   * Billed. Global.
   * @param input - The fields that the model needs. The SDK sends them unchanged.
   */
  score(input: ScoringInput, options?: RequestOptions) {
    return this.send('POST', '/decisioning/scoring', { body: input }, options);
  }
}
