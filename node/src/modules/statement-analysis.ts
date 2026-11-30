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

/** A statement to analyze, as transactions in JSON. */
export interface StatementTransactionsInput extends StatementAnalysisOptions {
  transactions: Record<string, unknown> | unknown[];
  files?: never;
}

/** A statement to analyze, as files such as PDFs. The SDK sends them as multipart form data. */
export interface StatementFilesInput extends StatementAnalysisOptions {
  files: Array<{ data: Blob; filename: string }>;
}

/** The input of `statementAnalysis.submit()`: transactions or files. */
export type SubmitStatementInput = StatementTransactionsInput | StatementFilesInput;

/** Bank statement analysis. */
export class StatementAnalysisModule extends Module {
  /**
   * Submits a bank statement for analysis. Adjutor returns HTTP 202 and an analysis ID.
   *
   * Billed. Global. The price depends on your country.
   *
   * Send either `transactions` as JSON or `files` such as PDFs. The SDK sends files as multipart form data.
   * @param input - `transactions` or `files`, with optional `password`, `request_id`, `source_trust`, `metadata`, `product` and `options`.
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

  /**
   * Returns the result of a statement analysis.
   *
   * Free. Global.
   * @param analysisId - The ID that `submit()` returned.
   */
  get(analysisId: string, options?: RequestOptions) {
    return this.send('GET', route('/statement-analysis/:analysisId', { analysisId }), {}, options);
  }
}
