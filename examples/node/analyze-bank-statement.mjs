// Billed. Works in every country. The price depends on the country of your organization.
// Sends a PDF bank statement for analysis and reads the status of the analysis.
// Set EXAMPLE_STATEMENT_PATH to a test statement. Never use a real customer's statement.
import { openAsBlob } from 'node:fs';
import { basename } from 'node:path';
import { Lendsqr } from 'lendsqr';

const lendsqr = new Lendsqr();
const path = process.env.EXAMPLE_STATEMENT_PATH;

const { body } = await lendsqr.statementAnalysis.submit({
  files: [{ data: await openAsBlob(path), filename: basename(path) }]
});
const analysisId = body.data.analysis_id;
console.log('Analysis ID:', analysisId);

const { body: analysis } = await lendsqr.statementAnalysis.get(analysisId);
console.log('Status:', analysis.data.status);
