// Packs the SDK, installs the tarball into throwaway CommonJS, ESM and TypeScript
// consumers, and checks that imports, runtime behaviour and declarations work.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const run = (cmd, args, cwd) => execFileSync(cmd, args, { cwd, stdio: 'inherit' });

const packDir = join(root, '.pack');
rmSync(packDir, { recursive: true, force: true });
mkdirSync(packDir);
run('npm', ['pack', '--pack-destination', packDir, '--silent'], root);
const tarball = join(packDir, readdirSync(packDir).find(f => f.endsWith('.tgz')));

const work = mkdtempSync(join(tmpdir(), 'adjutor-sdk-consumer-'));
try {
  writeFileSync(join(work, 'package.json'), JSON.stringify({ name: 'consumer', private: true }));
  run('npm', ['install', tarball, '--no-audit', '--no-fund', '--silent'], work);

  // A stub fetch so the consumers exercise a real call without network access.
  const stub = `
    const fetch = async (url, init) => new Response(JSON.stringify({ status: 'success', message: 'ok', data: { url: String(url), auth: new Headers(init.headers).get('authorization') } }), { status: 200, headers: { 'content-type': 'application/json' } });
  `;
  const assertions = `
    const client = new AdjutorClient({ apiKey: 'sk_test', baseUrl: 'https://adjutor.test/v2', fetch });
    const res = await client.reference.listBanks();
    if (res.body.data.url !== 'https://adjutor.test/v2/banks') throw new Error('wrong url ' + res.body.data.url);
    if (res.body.data.auth !== 'Bearer sk_test') throw new Error('missing bearer auth');
    if (!(AdjutorApiError.prototype instanceof Error)) throw new Error('bad error class');
  `;

  writeFileSync(
    join(work, 'cjs.cjs'),
    `const { AdjutorClient, AdjutorApiError } = require('@lendsqr/adjutor-sdk');
     ${stub}
     (async () => { ${assertions} console.log('CommonJS consumer: ok'); })().catch(e => { console.error(e); process.exit(1); });`
  );
  writeFileSync(
    join(work, 'esm.mjs'),
    `import { AdjutorClient, AdjutorApiError } from '@lendsqr/adjutor-sdk';
     ${stub}
     ${assertions}
     console.log('ESM consumer: ok');`
  );
  // Dual-package hazard: an error thrown by the CommonJS build must pass instanceof against the ESM classes.
  writeFileSync(
    join(work, 'dual.mjs'),
    `import { createRequire } from 'node:module';
     import * as esm from '@lendsqr/adjutor-sdk';
     const cjs = createRequire(import.meta.url)('@lendsqr/adjutor-sdk');
     const fetch = async () => new Response('{"status":"error","message":"no"}', { status: 429, headers: { 'content-type': 'application/json' } });
     const error = await new cjs.AdjutorClient({ apiKey: 'k', fetch }).reference.listBanks().catch(e => e);
     for (const cls of ['AdjutorError', 'AdjutorApiError', 'AdjutorRateLimitError']) {
       if (!(error instanceof esm[cls])) throw new Error('CJS error is not instanceof ESM ' + cls);
     }
     if (error instanceof esm.AdjutorTransportError) throw new Error('wrong class match');
     console.log('Dual-package instanceof: ok');`
  );
  run('node', ['cjs.cjs'], work);
  run('node', ['esm.mjs'], work);
  run('node', ['dual.mjs'], work);

  // Type-level checks under both module systems, using NodeNext resolution like real consumers.
  const typesCheck = `
    const client = new AdjutorClient({ apiKey: 'k' });
    export async function check() {
      const res = await client.verification.getBvn('22212345678');
      const status: number = res.status;
      const message: string = res.body.message;
      const trace: string | undefined = res.traceId;
      const rows = await client.data.fetch<'/loans', { id: number }>('/loans');
      // @ts-expect-error a row type must not loosen the filter check
      await client.data.fetch<'/loans', { id: number }>('/loans', { account_number: '1' });
      const id: number | undefined = rows.body.data[0]?.id;
      try {
        await client.loans.book({ bvn: '22212345678', requested_amount: 1, proposed_tenor: 1 });
      } catch (e) {
        if (e instanceof AdjutorApiError) { const s: number = e.status; void s; }
      }
      // @ts-expect-error exactly one of bvn or user_id
      await client.loans.book({ bvn: '22212345678', user_id: 1, requested_amount: 1, proposed_tenor: 1 });
      await client.data.fetch('/loans', { user_id: 1, orderby: 'created_on' });
      // @ts-expect-error not a filter column of /loans
      await client.data.fetch('/loans', { account_number: '1' });
      // @ts-expect-error not a global definition; use fetchCustom
      await client.data.fetch('/remita/loan-products');
      // @ts-expect-error required field missing
      await client.verification.resolveBankAccount({ account_number: '0123456789' });
      const customer = await client.customers.get(1);
      const firstName: string | undefined = customer.body.data.user.first_name;
      const kinPhone: string | null | undefined = customer.body.data.user.kin?.phone_number;
      const txs = await client.wallets.listTransactions(1, 2, { page: 1 });
      const totalPages: number | undefined = txs.body.data.page_info.total_pages;
      const activated = await client.customers.activate(1);
      const nothing: null = activated.body.data;
      const loan = await client.loans.getCustomerLoan(1);
      const amount: number | undefined = loan.body.data.loan_amount;
      void firstName; void kinPhone; void totalPages; void nothing; void amount;
      const input: CreateCustomerInput | undefined = undefined;
      return { status, message, trace, id, input };
    }
  `;
  writeFileSync(join(work, 'types-esm.mts'), `import { AdjutorClient, AdjutorApiError, type CreateCustomerInput } from '@lendsqr/adjutor-sdk';\n${typesCheck}`);
  writeFileSync(join(work, 'types-cjs.cts'), `import { AdjutorClient, AdjutorApiError, type CreateCustomerInput } from '@lendsqr/adjutor-sdk';\n${typesCheck}`);
  writeFileSync(
    join(work, 'tsconfig.json'),
    JSON.stringify({
      compilerOptions: { module: 'NodeNext', moduleResolution: 'NodeNext', target: 'ES2022', strict: true, noEmit: true, lib: ['ES2022', 'DOM', 'DOM.Iterable'], types: [] },
      files: ['types-esm.mts', 'types-cjs.cts']
    })
  );
  run(join(root, 'node_modules', '.bin', 'tsc'), ['-p', 'tsconfig.json'], work);
  console.log('TypeScript consumers (ESM + CommonJS declarations): ok');
} finally {
  rmSync(work, { recursive: true, force: true });
}
