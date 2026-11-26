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

1. `tsc --noEmit`, which also compiles the type tests in `test/types.test-d.ts`
2. The unit tests in `test/`, with a mocked `fetch`
3. The build, with `tsup`
4. `publint --strict`, which checks the package fields
5. `attw --pack .`, which checks that the ESM and CommonJS builds and their types resolve for each kind of consumer

## Adding or changing an endpoint

Each SDK method maps to one Adjutor route. If you add or change a method, update these files in the same change:

- the module in `src/modules/`
- the operation table in `test/operations.test.ts`
- `docs/support-matrix.md`

If a public method is missing from the operation table, a test in `test/operations.test.ts` fails.

Dynamic routes come from the `adjutor.api_service_routes` table in production. Compare the method with the production row before you add it.

## Live test

`test/live.test.ts` calls a running Adjutor gateway. `npm test` skips it. The test makes read-only calls by default.

```bash
ADJUTOR_SECRET_KEY=<sk_test key> ADJUTOR_BASE_URL=<gateway URL> npm run test:live
```

The test accepts only an `sk_test_` key. Do not run it against production.

| Variable | Effect |
| --- | --- |
| `ADJUTOR_LIVE_BVN` | Also runs `verification.getBvn`. The call is billed. |
| `ADJUTOR_LIVE_ACCOUNT_NUMBER` and `ADJUTOR_LIVE_BANK_CODE` | Also run `verification.resolveBankAccount`. The call is billed. |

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
2. Update the version in `package.json`. A removed or renamed method, or a narrower type, is a major version change.
3. Log in to npmjs.com with `npm login`. Your account must be able to publish to the `@lendsqr` organization.
4. Run `npm publish`. The `prepublishOnly` script runs `npm run check` again before the upload.
5. Tag the release, for example `git tag v0.1.0`, and push the tag.
