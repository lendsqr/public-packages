# Contributing

## Setup

Use Node.js 20 or later.

```bash
npm install
```

## Checks

Run all checks before you open a pull request:

```bash
npm run check
```

The command runs these steps in order:

1. `tsc --noEmit`
2. The unit tests in `test/`, with a mocked `fetch`
3. The build, with `tsup`
4. `publint --strict` on the package
5. `scripts/consumer-check.mjs`, which installs the packed tarball into new CommonJS, ESM and TypeScript projects

CI runs the same command.

## Adding or changing an endpoint

Each SDK method maps to one Adjutor route. If you add or change a method, update these files in the same change:

- the module in `src/modules/`
- the operation table in `test/operations.test.ts`
- `docs/support-matrix.md`

If a public method is missing from the operation table, a test in `test/operations.test.ts` fails.

Dynamic routes come from the `adjutor.api_service_routes` table in production. Compare the method with the production row before you add it.

## Live smoke test

`scripts/smoke.mjs` calls a running Adjutor gateway with the built SDK. It makes read-only calls by default.

```bash
ADJUTOR_SECRET_KEY=<sk_test key> ADJUTOR_BASE_URL=<gateway URL> npm run smoke
```

The script refuses a `lendsqr.com` host unless you set `SMOKE_ALLOW_REMOTE=1`. Do not run it against production with a live key.

| Variable | Effect |
| --- | --- |
| `SMOKE_BVN` | Also runs `verification.getBvn`. The call is billed. |
| `SMOKE_ACCOUNT_NUMBER` and `SMOKE_BANK_CODE` | Also runs `verification.resolveBankAccount`. The call is billed. |
| `SMOKE_WRITES=1` | Also runs `customers.update` on the first customer. |

### Gateways

| Environment | Base URL |
| --- | --- |
| Local Pecunia | `http://localhost:3000/adjutor/v2` |
| Dev | `https://vigil-test.lendsqr.com/pecunia/adjutor/v2` |
| Production | `https://adjutor.lendsqr.com/v2` |

Get a test key from the dev Adjutor dashboard. The organization's Adjutor wallet must have a balance, because priced calls fail without one.

### Local Pecunia

Start the backend from `pecunia-backend` with Node.js 24:

```bash
PORT=3000 npm run dev
```

- `SECRET_KEY` in `local.env` must hold the value of the AWS SSM parameter `pecunia.dev.SECRET_KEY`. If it does not, every `sk_` key fails.
- If you cannot reach `redis.obscudo.com`, start a local Redis and add `REDIS_HOST=127.0.0.1 REDIS_PASSWORD= REDIS_USERNAME=` to the command.
- Pecunia reads dynamic routes once, at startup. If you add a route to the database, restart the server.
- Dynamic routes forward to the Pecunia admin API on `vigil-test.lendsqr.com`, not to your local server.

## Releases

1. Run `npm run check`.
2. Update the version in `package.json` and add an entry to `CHANGELOG.md`. A removed or renamed method, or a narrower type, is a major version change.
3. Run `npm publish`. The token needs `write:packages` on the `lendsqr` organization.
