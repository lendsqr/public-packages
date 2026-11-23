import { path } from '../transport';
import type { RequestOptions } from '../types';
import { Module } from './module';

interface StatementAnalysisOptions {
  /** Password for encrypted statement files. */
  password?: string;
  /** Your own reference for this analysis. */
  request_id?: string;
  source_trust?: 'open_banking' | 'caller_system' | 'borrower_supplied';
  metadata?: Record<string, unknown>;
  product?: Record<string, unknown>;
  options?: Record<string, unknown>;
}

export interface StatementTransactionsInput extends StatementAnalysisOptions {
  /** Transactions in the format your source system produces. */
  transactions: Record<string, unknown> | unknown[];
  files?: never;
}

export interface StatementFilesInput extends StatementAnalysisOptions {
  /** Statement files (PDF/CSV/XLSX), sent as multipart `files`. */
  files: Array<{ data: Blob; filename: string }>;
}

export type SubmitStatementInput = StatementTransactionsInput | StatementFilesInput;

export class StatementAnalysisModule extends Module {
  /**
   * `POST /statement-analysis`: start an analysis. Answers HTTP 202; poll `get()` with the
   * returned analysis ID.
   */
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

  /** `GET /statement-analysis/:analysis_id` */
  get(analysisId: string, options?: RequestOptions) {
    return this.send('GET', path`/statement-analysis/${analysisId}`, {}, options);
  }
}
