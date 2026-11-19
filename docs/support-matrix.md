# Support matrix

This matrix covers SDK version 0.1.0. The dynamic routes were checked against the production `adjutor.api_service_routes` table on 2026-11-14. Every path is relative to the base URL, which defaults to `https://adjutor.lendsqr.com/v2`.

## Statuses

| Status | Meaning |
| --- | --- |
| **Typed** | Both the request and the response `data` are typed. The response types are built from Adjutor's configured response schema and the Pecunia models behind it. |
| **Typed request** | The request is typed from Adjutor's own validation. The response `data` is `unknown`. |
| **Pass-through** | The request body is defined by a provider or a model, so the SDK forwards it unchanged as `Record<string, unknown>`. The response `data` is `unknown`. |
| **Alias** | A legacy route that still works. Its method is marked `@deprecated` in favour of the canonical method. |
| **Dynamic** | A route that is configured in the database rather than in code. Adjutor forwards query parameters only where the route is configured to; the SDK exposes exactly those. |

## Static operations

| SDK method | Route | Status |
| --- | --- | --- |
| `system.getStatus()` | `GET /status` | Typed |
| `reference.listBanks()` | `GET /banks` | Typed request |
| `reference.listBanksLegacy()` | `GET /misc/banks` | Alias of `listBanks` |
| `reference.listStates({ country? })` | `GET /states` | Typed request |
| `reference.listLgas(stateId)` | `GET /states/:state_id/lgas` | Typed request |
| `verification.resolveBankAccount(input)` | `POST /verification/bankaccount` | Typed request |
| `verification.resolveBankAccountWithBvn(input)` | `POST /verification/bankaccount/bvn` | Typed request |
| `verification.getBvn(bvn)` | `GET /verification/bvn/:bvn` | Typed request |
| `verification.startBvnConsent(bvn, { contact })` | `POST /verification/bvn/:bvn` | Typed request |
| `verification.completeBvnConsent(bvn, { otp })` | `PUT /verification/bvn/:bvn` | Typed request |
| `verification.startBvnAccountsConsent(bvn, { contact })` | `POST /verification/bvn/:bvn/accounts` | Typed request |
| `verification.completeBvnAccountsConsent(bvn, { otp })` | `PUT /verification/bvn/:bvn/accounts` | Typed request |
| `verification.compareBvnSelfie(bvn, { image })` | `POST /verification/bvn/:bvn/selfies` | Typed request |
| `verification.getNin(nin)` | `GET /verification/nin/:nin` | Typed request |
| `verification.getEcosystem(bvn)` | `GET /verification/ecosystem/:bvn` | Typed request |
| `verification.getKarma(identity)` | `GET /verification/karma/:identity` | Typed request; "not found" is HTTP 404 |
| `creditBureaus.getCreditRegistry(bvn)` | `GET /credit-check/cr/:bvn` | Typed request |
| `creditBureaus.getCreditRegistryLegacy(bvn)` | `GET /creditbureaus/cr/:bvn` | Alias of `getCreditRegistry` |
| `creditBureaus.getCrc(bvn)` | `GET /credit-check/crc/:bvn` | Typed request |
| `creditBureaus.getCrcLegacy(bvn)` | `GET /creditbureaus/crc/:bvn` | Alias of `getCrc` |
| `creditBureaus.getFirstCentral(bvn)` | `GET /creditbureaus/firstcentral/:bvn` | Typed request |
| `decisioning.listModels()` | `GET /decisioning/models` | Typed request |
| `decisioning.getModelSettings(id)` | `GET /decisioning/models/:id/settings` | Typed request |
| `decisioning.scoreWithModel(id, input)` | `POST /decisioning/models/:id` | Pass-through |
| `decisioning.score(input)` | `POST /decisioning/scoring` | Pass-through |
| `profile.getWallet()` | `GET /profile/wallet` | Typed request |
| `profile.listPricing()` | `GET /profile/pricing` | Typed request |
| `profile.listAudit({ page?, limit? })` | `GET /profile/audit` | Typed request; paginated |
| `bankStatements.listBanks()` | `GET /bank-statements/mbs/banks` | Typed request |
| `bankStatements.requestStatement(input)` | `POST /bank-statements/mbs/request` | Typed request |
| `bankStatements.getStatement(input)` | `POST /bank-statements/mbs/statement` | Typed request |
| `statementAnalysis.submit(input)` | `POST /statement-analysis` (JSON or multipart) | Typed request; HTTP 202 |
| `statementAnalysis.get(analysisId)` | `GET /statement-analysis/:analysis_id` | Typed request |
| `sms.listEntityAccounts(identifier)` | `GET /oraculi/sms/entities/:identifier/accounts` | Typed request |
| `sms.listAccountTransactions(accountUuid)` | `GET /oraculi/sms/accounts/:account_uuid/transactions` | Typed request |
| `sms.listSessionAccounts(sessionId)` | `GET /oraculi/sms/:session_id/accounts` | Alias (legacy session route) |
| `sms.listSessionTransactions(sessionId)` | `GET /oraculi/sms/:session_id/transactions` | Alias (legacy session route) |
| `sms.listSessionAccountTransactions(sessionId, sender, accountNumber)` | `GET /oraculi/sms/:session_id/accounts/:sender/:account_number/transactions` | Alias (legacy session route) |
| `directDebit.lookupBalance(input)` | `POST /direct-debit/banks/balance-lookup` | Pass-through |
| `data.fetch(path, query?)` | `GET /data/<global path>` | Typed envelope, paths, filters and sort columns; paginated (see below) |
| `data.listOptions()` | `GET /data/options` | Typed rows (`name`, `description`, `path`) |
| `data.fetchCustom(path, query?)` | `GET /data/<organisation-specific path>` | Typed envelope; untyped path and filters |

## Dynamic operations

The **Webhook** column marks routes that can trigger a webhook when your app has a webhook URL configured. The webhook is sent even when the write fails.

| SDK method | Route | Status | Webhook |
| --- | --- | --- | --- |
| `customers.list()` | `GET /customers` | Dynamic, typed (`{ users }`); first page only, no page info | |
| `customers.get(id)` | `GET /customers/:id` | Dynamic, typed (`{ user }` with kin, guarantors and virtual accounts) | |
| `customers.create(input)` | `POST /customers` | Dynamic, typed (`{ user }`) | ✓ |
| `customers.getOrCreate(input)` | `POST /customers/get-or-create` | Dynamic, typed request | ✓ |
| `customers.onboard(input)` | `POST /onboard/customer` | Dynamic, typed request; extra fields are allowed | |
| `customers.update(id, input)` | `PATCH /customers/:id` | Dynamic, typed (`{ user }`) | ✓ |
| `customers.activate(id)` | `PUT /customers/:id/activate` | Dynamic, typed (`data` is `null`) | ✓ |
| `customers.listBankAccounts(id)` | `GET /customers/:id/bank-accounts` | Dynamic, typed (`{ banks }`) | |
| `customers.addBankAccount(id, input)` | `POST /customers/:id/bank-accounts` | Dynamic, typed request | ✓ |
| `customers.deleteBankAccount(id, bankAccountId)` | `DELETE /customers/:id/bank-accounts/:bankAccountId` | Dynamic | ✓ |
| `customers.listCards(id)` | `GET /customers/:id/cards` | Dynamic, typed (`{ cards }`) | |
| `customers.deactivateCard(id, cardId, { disabled? })` | `PATCH /customers/:id/cards/:cardId` | Dynamic, typed request | ✓ |
| `customers.deleteCard(id, cardId)` | `DELETE /customers/:id/cards/:cardId` | Dynamic | ✓ |
| `customers.listLogs(id)` | `GET /customers/:id/logs` | Dynamic | |
| `wallets.listForCustomer(id)` | `GET /customers/:id/wallets` | Dynamic, typed (`{ wallets }`) | |
| `wallets.listTransactions(id, walletId, { page?, limit?, since? })` | `GET /customers/:id/wallets/:walletId/transactions` | Dynamic, typed (`{ transactions, page_info }`). It is the only dynamic route that forwards query values, and it returns all of the customer's transactions, not just this wallet's. | |
| `loans.listProducts()` | `GET /loan-products` | Dynamic | |
| `loans.listProductsLegacy()` | `GET /loans/products` | Dynamic, alias of `listProducts` | |
| `loans.scoreCustomer(input)` | `POST /customers/loans/score` | Dynamic, typed request | ✓ |
| `loans.getOffers(input)` | `POST /customers/loan-offers` | Dynamic, pass-through | |
| `loans.request(input)` | `POST /customers/loans-request` | Dynamic, typed request | |
| `loans.book(input)` | `POST /customers/loans` | Dynamic, typed request | ✓ |
| `loans.getCustomerLoan(loanId)` | `GET /customers/loans/:id` | Dynamic, typed (the loan record) | |
| `loans.listForCustomer(customerId)` | `GET /customers/:id/loans` | Dynamic | |
| `loans.approve(loanId, input?)` | `PUT /customers/loans/:id` | Dynamic, typed request | ✓ |
| `loans.repay(loanId, input)` | `POST /customers/loans/:id/repay` | Dynamic, typed request | ✓ |
| `loans.reverseRepayment(loanId, transactionId, input)` | `POST /loans/:loan_id/repayments/:transaction_id/reverse` | Dynamic, typed request | |
| `loans.terminate(loanId, { reason })` | `POST /loans/:id/terminate` | Dynamic, typed request | |
| `directDebit.listMandateBanks()` | `GET /direct-debit-mandates/banks` | Dynamic | |
| `directDebit.createMandate(input)` | `POST /direct-debit-mandates` | Dynamic, typed request (three variants) | ✓ |
| `directDebit.getMandate(id)` | `GET /direct-debit-mandates/:id` | Dynamic | |
| `directDebit.debitMandate(id, input)` | `POST /direct-debit-mandates/:id/debit` | Dynamic, typed request | ✓ |
| `directDebit.activateMandate(id, input?)` | `PATCH /direct-debit-mandates/:id/activate` | Dynamic, pass-through | ✓ |
| `directDebit.deactivateMandate(id, input?)` | `PATCH /direct-debit-mandates/:id/deactivate` | Dynamic, pass-through | ✓ |
| `directDebit.cancelMandate(id, input?)` | `PATCH /direct-debit-mandates/:id/cancel` | Dynamic, pass-through | ✓ |

## Not in the SDK

| Route | Reason |
| --- | --- |
| `POST /loans/initialize`, `POST /payments/initialize` | They return HTTP 410 (removed). |
| `POST /customers/:id/wallets/:walletId/transactions` (wallet transfer) | Held back: the route sends the customer ID where the upstream path expects a wallet ID (`/admin/wallets/{{params.id}}/transactions`). |
| Other global Notitia definitions (`/lenders*`, `/gpt-*`, `/merchants`, `/ntb`, `/essential-finance-ippis`, `/loans/gamma-transactions`) | Internal or partner-specific. They are not part of the public catalogue. |

## Notitia data paths (`data.fetch`)

These are the global data definitions exposed through `data.fetch`. Adjutor always restricts the rows to your organisation, so `org_id` is not a filter you pass.

| Path | Filters | Sort (`orderby`) |
| --- | --- | --- |
| `/analytics/loans` | `month` | `month` |
| `/bank-accounts` | `user_id`, `account_number`, `bank_code`, `created_on`, `modified_on` | `created_on` |
| `/cards` | `user_id`, `card_type` | none (rows are ordered by ID) |
| `/direct-debit-mandates` | none | `created_on` |
| `/disbursements/accounts` | none | `created_on` |
| `/disbursements/transactions` | `transaction_date` | `transaction_date` |
| `/documents` | none | `created_on` |
| `/loan-requests` | `loan_id`, `user_id`, `created_on`, `modified_on` | `created_on` |
| `/loans` | `id`, `user_id`, `approved_on`, `status` | `user_id`, `created_on` |
| `/loans/schedules` | `loan_id`, `user_id`, `created_on`, `modified_on` | `user_id`, `created_on` |
| `/loans/transactions` | `loan_id`, `user_id`, `product_id`, `created_on`, `modified_on`, `transaction_date` | `user_id`, `created_on` |
| `/options` | none | `name` |
| `/transactions` | `user_id`, `created_on`, `modified_on` | `user_id`, `created_on` |
| `/users` | `created_on`, `age`, `phone_number`, `modified_on` | `created_on`, `bvn` |
| `/wallets` | `created_on`, `account_balance`, `modified_on` | `created_on` |

Definitions published to a single organisation, such as `/remita/loan-products`, go through `data.fetchCustom` instead.
