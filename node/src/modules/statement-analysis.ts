import { route } from '../transport';
import type { RequestOptions } from '../types';
import { Module } from './module';

interface StatementAnalysisOptions {
  password?: string;
  request_id?: string;
  source_trust?: 'open_banking' | 'caller_system' | 'borrower_supplied';
  metadata?: Record<string, unknown>;
  product?: Record<string, unknown>;
  options?: Record<string, unknown>;
}

export interface StatementTransactionsInput extends StatementAnalysisOptions {
  transactions: Record<string, unknown> | unknown[];
  files?: never;
}

export interface StatementFilesInput extends StatementAnalysisOptions {
  files: Array<{ data: Blob; filename: string }>;
}

export type SubmitStatementInput = StatementTransactionsInput | StatementFilesInput;

export class StatementAnalysisModule extends Module {
  submit(input: SubmitStatementInput, options?: RequestOptions) {
    if (!input.files) return this.send('POST', '/statement-analysis', { body: input }, options);

    const { files, ...fields } = input;
    const form = new FormData();
    for (const file of files) form.append('files', file.data, file.filename);
    for (const [key, value] of Object.entries(fields)) {
      if (value !== undefined) form.append(key, typeof value === 'string' ? value : JSON.stringify(value));
    }
    return this.send('POST', '/statement-analysis', { body: form }, options);
  }

  get(analysisId: string, options?: RequestOptions) {
    return this.send('GET', route('/statement-analysis/:analysisId', { analysisId }), {}, options);
  }
}
