# Testing the SDK

There are three levels of testing. The first needs nothing but this repo. The other two need a running Adjutor gateway.

## 1. Offline checks (no server)

```bash
npm install
npm run check
```

This runs, in order:

- the type-check
- the unit and contract tests, which use a mocked `fetch`
- the build
- `publint`
- the packed-package checks, which install the `.tgz` into throwaway CommonJS, ESM and TypeScript projects

It's what CI should run.

## 2. Against Pecunia running on your machine

This is the main way to see real responses. Pecunia serves Adjutor itself, at `/adjutor/v2`, so running the backend locally gives you the real gateway. That includes the dynamic routes, Notitia and billing.

### Start Pecunia

In `pecunia-backend` (ideally a worktree on an up-to-date `origin/dev`):

```bash
npm install
```

```bash
PORT=3000 npm run dev
```

- `npm run dev` sets `NODE_ENV=local` and loads `local.env`. That file points at the shared test MySQL and Redis, so no local database is needed. You must be able to reach those hosts; use the VPN if they're IP-restricted.
- `PORT=3000` overrides `PORT=80` in `local.env`.
- In local mode Adjutor doesn't serve mock responses. Calls go to the test providers configured in `local.env`.
- Dynamic routes and Notitia definitions come from the test database, which may differ from production. The smoke test shows any mismatch.

### Get a test API key

1. Sign in to the dev Adjutor dashboard. Its URL is `ADJUTOR_APP_DEV` in `pecunia-backend/dev.env`.
2. Use an organisation in the test environment.
3. Create an app, or open an existing one, and copy its secret key.
4. Make sure the organisation's Adjutor wallet has a balance. Priced calls fail when the wallet can't cover them.

### Run the smoke test

```bash
ADJUTOR_SECRET_KEY=<test secret key> ADJUTOR_BASE_URL=http://localhost:3000/adjutor/v2 npm run smoke
```

The smoke test builds the SDK and makes about 30 calls. All of them are read-only by default:

- status, reference data, profile, pricing and audit
- loan products, mandate banks and Notitia
- the customer → bank accounts / cards / wallets / wallet transactions / loans chain, following real IDs
- expected errors: an unknown customer (404), an unknown key (403), an invalid BVN (400) and an unknown Notitia path (404)

It prints one row per call with the status, request ID and the keys found in `data`. Use the request ID to find a call in the Pecunia logs. Compare the keys against the types in `src/records.ts`.

Optional extras:

| Variable | Effect |
| --- | --- |
| `SMOKE_ACCOUNT_NUMBER` with `SMOKE_BANK_CODE` | Also runs `verification.resolveBankAccount`. This is billed to the test wallet. |
| `SMOKE_BVN` | Also runs `verification.getBvn`. This is billed to the test wallet. |
| `SMOKE_WRITES=1` | Also runs `customers.update` on the first customer. |
| `SMOKE_ALLOW_REMOTE=1` | Allows a `lendsqr.com` base URL. Use it for a test environment only, never production. |

### Try it from your own code

```bash
npm run pack:local
```

That writes the installable tarball to `.pack/`. Install it into any Node 20+ project:

```bash
npm install /path/to/adjutor-sdk/.pack/lendsqr-adjutor-sdk-0.1.0.tgz
```

```ts
import { AdjutorClient, AdjutorApiError } from '@lendsqr/adjutor-sdk';

const adjutor = new AdjutorClient({
  apiKey: process.env.ADJUTOR_SECRET_KEY!,
  baseUrl: 'http://localhost:3000/adjutor/v2',
  onDiagnostic: event => console.debug(event) // redacted; handy while testing
});

const { body, requestId } = await adjutor.customers.list();
console.log(requestId, body.data.users?.length);
```

## 3. Against a deployed test environment

Use the same smoke command with that environment's Adjutor base URL and a key from it. Add `SMOKE_ALLOW_REMOTE=1`.

There, apps that aren't live get stored mock responses. Mock responses don't follow the SDK's types, and an unmatched route returns `{}`. So for meaningful results, use a key from a live app on the test environment.
