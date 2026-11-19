# Release checklist

This checklist is for internal use and is not published with the package.

## Every release

1. Run `npm run check`. It runs the type check, unit and contract tests, the build, `publint`, and the packed-tarball consumer checks for CommonJS, ESM and TypeScript.
2. Run the queries in [verification-queries.sql](verification-queries.sql) against production and compare the results with `docs/support-matrix.md`.
   - If a route was added, removed or changed, update the module, `test/operations.test.ts` and the matrix in the same change.
   - If a route's `request_params` now forwards `{{query.*}}`, add those query options to its method.
3. Bump the version in `package.json` and add an entry to `CHANGELOG.md`.
   - Removing or renaming a method, or narrowing a type, is a major version change.
4. Publish with `npm publish`. The registry comes from `publishConfig`. The token needs `write:packages` on the `lendsqr` organisation.

## Open items for 0.1.0

These need Product or Engineering sign-off.

- [ ] **Licence.** `package.json` currently says `UNLICENSED` (proprietary). Set the real licence before external distribution.
- [ ] **Registry.** The package publishes to GitHub Packages, like the other `@lendsqr` packages. External lenders cannot install from it without a GitHub token. A public SDK would need public npm instead.
- [ ] **Default base URL.** The default is `https://adjutor.lendsqr.com/v2`. Confirm it is the authoritative public host now that Adjutor runs inside Pecunia. The gateway also mounts `/pecunia/adjutor/v2`.
- [ ] **Notitia catalogue.** Approve the 15 global paths in `DataDefinitions` (`src/modules/data.ts`).
  - Production has 26 global definitions. The ticket's figure of 24 is out of date.
  - Left out of the catalogue as internal or partner-specific: `/lenders`, `/lenders/loans`, `/lenders/top-offers`, `/gpt-loans`, `/gpt-organizations`, `/gpt-transactions`, `/gpt-users`, `/merchants`, `/ntb`, `/essential-finance-ippis`, `/loans/gamma-transactions`.
  - The one organisation-specific definition (`/remita/loan-products`, org 28) is reached through `data.fetchCustom`.
- [ ] **Webhook event names.**
  - `PATCH /customers/:id/cards/:cardId` (route 22) is configured with `event_type = customer.activate`, which looks like a copy-paste mistake for a card event.
  - Routes 28, 29 and 30 have an event type set but `webhook_event = false`.
  - The SDK doesn't publish event-name constants until these are confirmed.

## Production check, 2026-11-14

- There are 36 active dynamic routes, not the 35 in the implementation plan.
  - New since the plan: route 41, `POST /loans/:loan_id/repayments/:transaction_id/reverse`. It is now `loans.reverseRepayment`.
  - Route 26 (wallet transfer) stays out. Its upstream path is `/admin/wallets/{{params.id}}/transactions`, so it passes the customer ID where a wallet ID is expected.
- Only route 25 (wallet transactions) forwards public query values: `page`, `limit`, and `since`, which becomes `start_date` upstream. These are exposed on `wallets.listTransactions`.
- Ten routes have global response schemas: 1, 2, 3, 4, 5, 6, 16, 21, 24 and 25. Their `data` is filtered to the schema's fields.
  - These are now typed in `src/records.ts`. Field lists come from the full schema values, and value types from the Pecunia models.
  - Over the wire, dates are ISO strings, DECIMALs are numbers, and TINYINT flags are `0 | 1`.
  - If a schema changes, update `src/records.ts`.
- Behaviour observed in production:
  - `GET /customers` drops the upstream `page_info`, because the schema only keeps `users`. Callers get one page and no way to page further.
  - `PUT /customers/:id/activate` returns `data: null`, because the upstream returns null.
  - `GET /customers/:id/wallets/:walletId/transactions` checks that the wallet belongs to the customer, then returns all of the customer's transactions. The upstream filters by `user_id`, not by wallet.
  - `GET /customers/loans/:id` returns a loan-request shape, not a loan, when the ID matches a failed or abandoned request.

## Backend findings (out of scope for this SDK-only ticket; each needs its own ticket)

- [ ] **Possible cross-tenant reads through `/data/*`.** Adjutor scopes Notitia data by adding `org_id` to the query. That only takes effect when `org_id` is in a definition's `filter_columns`, or in its `default_filter_columns` as `{{org_id}}`.
  - Several global definitions do neither, so any organisation's API key can query them:
    - `/gpt-users`, filtered by email
    - `/gpt-loans`, by id
    - `/gpt-organizations`, by id
    - `/gpt-transactions`, by reference
    - `/ntb`, by user_id
    - `/essential-finance-ippis`, by IPPIS number
    - `/merchants`, which is hard-wired to org 292
  - Check each definition's `object_name` (re-run query 3) before deciding the severity.
- [ ] **Paid dynamic calls may not be charged.** `DynamicRouteController` reads `res.locals.payment` before `checkPrep` populates it.
- [ ] **Debit reference.** It is derived from the caller-supplied `X-Request-ID`.
- [ ] **Admin API leaks secrets.** `GET /admin/user/:id/transactions` attaches the full `user` row to every transaction without `userDto`, so the response includes password and PIN hashes and the unmasked BVN. Adjutor's response schema strips these, but the admin API itself returns them.
- [ ] **`/data/users` and `/data/cards` use `select *`.** If `object_name` is the raw table, these could return password, PIN or card authorization fields to API callers. Check `object_name` and the columns before promoting these paths.
