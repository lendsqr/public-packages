# Support matrix

This matrix covers version 0.2.0 of the Node and Python SDKs. The dynamic routes were checked against the production `adjutor.api_service_routes` table on 2026-11-14. Every path is relative to the base URL, which defaults to `https://adjutor.lendsqr.com/v2`.

## Statuses

| Status | Meaning |
| --- | --- |
| Typed | Both the request and the response `data` are typed. The response types come from the Adjutor response schema and the Pecunia models. |
| Typed request | The request is typed from Adjutor's own validation. The response `data` is `unknown`. |
| Pass-through | A provider or a decision model defines the request body, so the SDK sends it unchanged as `Record<string, unknown>`. The response `data` is `unknown`. |
| Alias | A legacy route that still works. Its method is marked `@deprecated`. Use the current method instead. |
| Dynamic | A route that is set in the database, not in code. Adjutor forwards query values only on routes set up to do so. The SDK accepts query values only on those routes. |

## Billing and country

| Value | Meaning |
| --- | --- |
| Billed | Adjutor charges your organization's wallet after a successful call. The price is on `profile.listPricing()`. |
| Billed on a match | When Adjutor finds the identity, it charges. A 404 is free. |
| Price by country | The price depends on the country of your organization. Some countries pay nothing. |
| Depends on your plan | The route is dynamic, so its price is set for your organization. Ask Lendsqr for the price. |
| Free | Adjutor does not charge. Your organization still needs an Adjutor wallet. |
| Nigeria only | The call needs Nigerian data, for example a BVN, a NUBAN account or a Nigerian bank. |
| Global | The call works for organizations in any country. |
| Not confirmed | Lendsqr did not yet publish the countries for this call. |

## Static operations

| Node method | Python method | Route | Status | Billed | Country |
| --- | --- | --- | --- | --- | --- |
| `system.getStatus()` | `system.get_status()` | `GET /status` | Typed | Free | Global |
| `reference.listBanks()` | `reference.list_banks()` | `GET /banks` | Typed request | Free | Nigeria only |
| `reference.listBanksLegacy()` | `reference.list_banks_legacy()` | `GET /misc/banks` | Alias of `listBanks` | Free | Nigeria only |
| `reference.listStates({ country? })` | `reference.list_states()` | `GET /states` | Typed request | Free | Global |
| `reference.listLgas(stateId)` | `reference.list_lgas()` | `GET /states/:state_id/lgas` | Typed request | Free | Global |
| `verification.resolveBankAccount(input)` | `verification.resolve_bank_account()` | `POST /verification/bankaccount` | Typed request | Billed | Nigeria only |
| `verification.resolveBankAccountWithBvn(input)` | `verification.resolve_bank_account_with_bvn()` | `POST /verification/bankaccount/bvn` | Typed request | Billed | Nigeria only |
| `verification.getBvn(bvn)` | `verification.get_bvn()` | `GET /verification/bvn/:bvn` | Typed request | Billed | Nigeria only |
| `verification.startBvnConsent(bvn, { contact })` | `verification.start_bvn_consent()` | `POST /verification/bvn/:bvn` | Typed request | Billed | Nigeria only |
| `verification.completeBvnConsent(bvn, { otp })` | `verification.complete_bvn_consent()` | `PUT /verification/bvn/:bvn` | Typed request | Billed | Nigeria only |
| `verification.startBvnAccountsConsent(bvn, { contact })` | `verification.start_bvn_accounts_consent()` | `POST /verification/bvn/:bvn/accounts` | Typed request | Billed | Nigeria only |
| `verification.completeBvnAccountsConsent(bvn, { otp })` | `verification.complete_bvn_accounts_consent()` | `PUT /verification/bvn/:bvn/accounts` | Typed request | Billed | Nigeria only |
| `verification.compareBvnSelfie(bvn, { image })` | `verification.compare_bvn_selfie()` | `POST /verification/bvn/:bvn/selfies` | Typed request | Billed | Nigeria only |
| `verification.getNin(nin)` | `verification.get_nin()` | `GET /verification/nin/:nin` | Typed request | Billed | Nigeria only |
| `verification.getEcosystem(bvn)` | `verification.get_ecosystem()` | `GET /verification/ecosystem/:bvn` | Typed request | Billed on a match | Nigeria only |
| `verification.getKarma(identity)` | `verification.get_karma()` | `GET /verification/karma/:identity` | Typed request. "Not found" is HTTP 404. | Billed on a match | Global |
| `creditBureaus.getCreditRegistry(bvn)` | `credit_bureaus.get_credit_registry()` | `GET /credit-check/cr/:bvn` | Typed request | Billed | Nigeria only |
| `creditBureaus.getCreditRegistryLegacy(bvn)` | `credit_bureaus.get_credit_registry_legacy()` | `GET /creditbureaus/cr/:bvn` | Alias of `getCreditRegistry` | Billed | Nigeria only |
| `creditBureaus.getCrc(bvn)` | `credit_bureaus.get_crc()` | `GET /credit-check/crc/:bvn` | Typed request | Billed | Nigeria only |
| `creditBureaus.getCrcLegacy(bvn)` | `credit_bureaus.get_crc_legacy()` | `GET /creditbureaus/crc/:bvn` | Alias of `getCrc` | Billed | Nigeria only |
| `creditBureaus.getFirstCentral(bvn)` | `credit_bureaus.get_first_central()` | `GET /creditbureaus/firstcentral/:bvn` | Typed request | Billed | Nigeria only |
| `decisioning.listModels()` | `decisioning.list_models()` | `GET /decisioning/models` | Typed request | Free | Global |
| `decisioning.getModelSettings(id)` | `decisioning.get_model_settings()` | `GET /decisioning/models/:id/settings` | Typed request | Free | Global |
| `decisioning.scoreWithModel(id, input)` | `decisioning.score_with_model()` | `POST /decisioning/models/:id` | Pass-through | Billed | Not confirmed |
| `decisioning.score(input)` | `decisioning.score()` | `POST /decisioning/scoring` | Pass-through | Billed | Not confirmed |
| `profile.getWallet()` | `profile.get_wallet()` | `GET /profile/wallet` | Typed request | Free | Global |
| `profile.listPricing()` | `profile.list_pricing()` | `GET /profile/pricing` | Typed request | Free | Global |
| `profile.listAudit({ page?, limit? })` | `profile.list_audit()` | `GET /profile/audit` | Typed request, paginated | Free | Global |
| `bankStatements.listBanks()` | `bank_statements.list_banks()` | `GET /bank-statements/mbs/banks` | Typed request | Free | Nigeria only |
| `bankStatements.requestStatement(input)` | `bank_statements.request_statement()` | `POST /bank-statements/mbs/request` | Typed request | Free | Nigeria only |
| `bankStatements.getStatement(input)` | `bank_statements.get_statement()` | `POST /bank-statements/mbs/statement` | Typed request | Billed | Nigeria only |
| `statementAnalysis.submit(input)` | `statement_analysis.submit()` | `POST /statement-analysis` (JSON or multipart) | Typed request, HTTP 202 | Price by country | Global |
| `statementAnalysis.get(analysisId)` | `statement_analysis.get()` | `GET /statement-analysis/:analysis_id` | Typed request | Free | Global |
| `sms.listEntityAccounts(identifier)` | `sms.list_entity_accounts()` | `GET /oraculi/sms/entities/:identifier/accounts` | Typed request | Billed | Not confirmed |
| `sms.listAccountTransactions(accountUuid)` | `sms.list_account_transactions()` | `GET /oraculi/sms/accounts/:account_uuid/transactions` | Typed request | Billed | Not confirmed |
| `sms.listSessionAccounts(sessionId)` | `sms.list_session_accounts()` | `GET /oraculi/sms/:session_id/accounts` | Alias (legacy session route) | Billed | Not confirmed |
| `sms.listSessionTransactions(sessionId)` | `sms.list_session_transactions()` | `GET /oraculi/sms/:session_id/transactions` | Alias (legacy session route) | Billed | Not confirmed |
| `sms.listSessionAccountTransactions(sessionId, sender, accountNumber)` | `sms.list_session_account_transactions()` | `GET /oraculi/sms/:session_id/accounts/:sender/:account_number/transactions` | Alias (legacy session route) | Billed | Not confirmed |
| `directDebit.lookupBalance(input)` | `direct_debit.lookup_balance()` | `POST /direct-debit/banks/balance-lookup` | Pass-through | Billed | Nigeria only |
| `data.fetch(path, query?)` | `data.fetch()` | `GET /data/<global path>` | Typed envelope, paths, filters and sort columns, paginated (see below) | Free | Global |
| `data.listOptions()` | `data.list_options()` | `GET /data/options` | Typed rows (`name`, `description`, `path`) | Free | Global |
| `data.fetchCustom(path, query?)` | `data.fetch_custom()` | `GET /data/<organization path>` | Typed envelope, untyped path and filters | Free | Global |

## Dynamic operations

The Webhook column marks routes that send a webhook. When your app has a webhook URL, Adjutor sends the webhook for each write, also for a write that fails.

| Node method | Python method | Route | Status | Webhook | Billed | Country |
| --- | --- | --- | --- | --- | --- | --- |
| `customers.list()` | `customers.list()` | `GET /customers` | Dynamic, typed (`{ users }`), first page only, no page info |  | Depends on your plan | Not confirmed |
| `customers.get(id)` | `customers.get()` | `GET /customers/:id` | Dynamic, typed (`{ user }` with kin, guarantors and virtual accounts) |  | Depends on your plan | Not confirmed |
| `customers.create(input)` | `customers.create()` | `POST /customers` | Dynamic, typed (`{ user }`) | ✓ | Depends on your plan | Nigeria only |
| `customers.getOrCreate(input)` | `customers.get_or_create()` | `POST /customers/get-or-create` | Dynamic, typed request | ✓ | Depends on your plan | Nigeria only |
| `customers.onboard(input)` | `customers.onboard()` | `POST /onboard/customer` | Dynamic, typed request, extra fields allowed |  | Depends on your plan | Not confirmed |
| `customers.update(id, input)` | `customers.update()` | `PATCH /customers/:id` | Dynamic, typed (`{ user }`) | ✓ | Depends on your plan | Not confirmed |
| `customers.activate(id)` | `customers.activate()` | `PUT /customers/:id/activate` | Dynamic, typed (`data` is `null`) | ✓ | Depends on your plan | Not confirmed |
| `customers.listBankAccounts(id)` | `customers.list_bank_accounts()` | `GET /customers/:id/bank-accounts` | Dynamic, typed (`{ banks }`) |  | Depends on your plan | Not confirmed |
| `customers.addBankAccount(id, input)` | `customers.add_bank_account()` | `POST /customers/:id/bank-accounts` | Dynamic, typed request | ✓ | Depends on your plan | Not confirmed |
| `customers.deleteBankAccount(id, bankAccountId)` | `customers.delete_bank_account()` | `DELETE /customers/:id/bank-accounts/:bankAccountId` | Dynamic | ✓ | Depends on your plan | Not confirmed |
| `customers.listCards(id)` | `customers.list_cards()` | `GET /customers/:id/cards` | Dynamic, typed (`{ cards }`) |  | Depends on your plan | Not confirmed |
| `customers.deactivateCard(id, cardId, { disabled? })` | `customers.deactivate_card()` | `PATCH /customers/:id/cards/:cardId` | Dynamic, typed request | ✓ | Depends on your plan | Not confirmed |
| `customers.deleteCard(id, cardId)` | `customers.delete_card()` | `DELETE /customers/:id/cards/:cardId` | Dynamic | ✓ | Depends on your plan | Not confirmed |
| `customers.listLogs(id)` | `customers.list_logs()` | `GET /customers/:id/logs` | Dynamic |  | Depends on your plan | Not confirmed |
| `wallets.listForCustomer(id)` | `wallets.list_for_customer()` | `GET /customers/:id/wallets` | Dynamic, typed (`{ wallets }`) |  | Depends on your plan | Not confirmed |
| `wallets.listTransactions(id, walletId, { page?, limit?, since? })` | `wallets.list_transactions()` | `GET /customers/:id/wallets/:walletId/transactions` | Dynamic, typed (`{ transactions, page_info }`). The only dynamic route that forwards query values. Returns all of the customer's transactions, for any wallet ID. |  | Depends on your plan | Not confirmed |
| `loans.listProducts()` | `loans.list_products()` | `GET /loan-products` | Dynamic |  | Depends on your plan | Not confirmed |
| `loans.listProductsLegacy()` | `loans.list_products_legacy()` | `GET /loans/products` | Dynamic, alias of `listProducts` |  | Depends on your plan | Not confirmed |
| `loans.scoreCustomer(input)` | `loans.score_customer()` | `POST /customers/loans/score` | Dynamic, typed request | ✓ | Depends on your plan | Nigeria only |
| `loans.getOffers(input)` | `loans.get_offers()` | `POST /customers/loan-offers` | Dynamic, pass-through |  | Depends on your plan | Not confirmed |
| `loans.request(input)` | `loans.request()` | `POST /customers/loans-request` | Dynamic, typed request |  | Depends on your plan | Not confirmed |
| `loans.book(input)` | `loans.book()` | `POST /customers/loans` | Dynamic, typed request | ✓ | Depends on your plan | Not confirmed |
| `loans.getCustomerLoan(loanId)` | `loans.get_customer_loan()` | `GET /customers/loans/:id` | Dynamic, typed (the loan record) |  | Depends on your plan | Not confirmed |
| `loans.listForCustomer(customerId)` | `loans.list_for_customer()` | `GET /customers/:id/loans` | Dynamic |  | Depends on your plan | Not confirmed |
| `loans.approve(loanId, input?)` | `loans.approve()` | `PUT /customers/loans/:id` | Dynamic, typed request | ✓ | Depends on your plan | Not confirmed |
| `loans.repay(loanId, input)` | `loans.repay()` | `POST /customers/loans/:id/repay` | Dynamic, typed request | ✓ | Depends on your plan | Not confirmed |
| `loans.reverseRepayment(loanId, transactionId, input)` | `loans.reverse_repayment()` | `POST /loans/:loan_id/repayments/:transaction_id/reverse` | Dynamic, typed request |  | Depends on your plan | Not confirmed |
| `loans.terminate(loanId, { reason })` | `loans.terminate()` | `POST /loans/:id/terminate` | Dynamic, typed request |  | Depends on your plan | Not confirmed |
| `directDebit.listMandateBanks()` | `direct_debit.list_mandate_banks()` | `GET /direct-debit-mandates/banks` | Dynamic |  | Depends on your plan | Nigeria only |
| `directDebit.createMandate(input)` | `direct_debit.create_mandate()` | `POST /direct-debit-mandates` | Dynamic, typed request (three variants) | ✓ | Depends on your plan | Nigeria only |
| `directDebit.getMandate(id)` | `direct_debit.get_mandate()` | `GET /direct-debit-mandates/:id` | Dynamic |  | Depends on your plan | Nigeria only |
| `directDebit.debitMandate(id, input)` | `direct_debit.debit_mandate()` | `POST /direct-debit-mandates/:id/debit` | Dynamic, typed request | ✓ | Depends on your plan | Nigeria only |
| `directDebit.activateMandate(id, input?)` | `direct_debit.activate_mandate()` | `PATCH /direct-debit-mandates/:id/activate` | Dynamic, pass-through | ✓ | Depends on your plan | Nigeria only |
| `directDebit.deactivateMandate(id, input?)` | `direct_debit.deactivate_mandate()` | `PATCH /direct-debit-mandates/:id/deactivate` | Dynamic, pass-through | ✓ | Depends on your plan | Nigeria only |
| `directDebit.cancelMandate(id, input?)` | `direct_debit.cancel_mandate()` | `PATCH /direct-debit-mandates/:id/cancel` | Dynamic, pass-through | ✓ | Depends on your plan | Nigeria only |

## Not in the SDK

| Route | Reason |
| --- | --- |
| `POST /loans/initialize`, `POST /payments/initialize` | They return HTTP 410. |
| `POST /customers/:id/wallets/:walletId/transactions` (wallet transfer) | The route sends the customer ID where the upstream path expects a wallet ID (`/admin/wallets/{{params.id}}/transactions`). |
| Other global Notitia definitions (`/lenders*`, `/gpt-*`, `/merchants`, `/ntb`, `/essential-finance-ippis`, `/loans/gamma-transactions`) | Internal or for one partner. They are not public. |

## Notitia data paths (`data.fetch`)

`data.fetch` accepts these global data paths. Adjutor returns only the rows of your organization, so `org_id` is not a filter.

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

For paths that exist only for one organization, such as `/remita/loan-products`, use `data.fetchCustom`.
