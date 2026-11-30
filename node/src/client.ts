import { BankStatementsModule } from './modules/bank-statements';
import { CreditBureausModule } from './modules/credit-bureaus';
import { CustomersModule } from './modules/customers';
import { DataModule } from './modules/data';
import { DecisioningModule } from './modules/decisioning';
import { DirectDebitModule } from './modules/direct-debit';
import { LoansModule } from './modules/loans';
import { ProfileModule } from './modules/profile';
import { ReferenceModule } from './modules/reference';
import { SmsModule } from './modules/sms';
import { StatementAnalysisModule } from './modules/statement-analysis';
import { SystemModule } from './modules/system';
import { VerificationModule } from './modules/verification';
import { WalletsModule } from './modules/wallets';
import type { LendsqrConfigError } from './errors';
import { type LendsqrClientOptions, Transport } from './transport';

/**
 * The Lendsqr API client.
 *
 * Create it once and share it. Use it on a server only, because the secret key authorizes billed calls against
 * your organization's wallet.
 *
 * @example
 * ```ts
 * import { Lendsqr } from 'lendsqr';
 *
 * const lendsqr = new Lendsqr({ apiKey: process.env.LENDSQR_SECRET_KEY });
 * const { body } = await lendsqr.loans.listForCustomer(1024);
 * ```
 */
export class Lendsqr {
  readonly system: SystemModule;
  readonly reference: ReferenceModule;
  readonly verification: VerificationModule;
  readonly creditBureaus: CreditBureausModule;
  readonly decisioning: DecisioningModule;
  readonly profile: ProfileModule;
  readonly bankStatements: BankStatementsModule;
  readonly statementAnalysis: StatementAnalysisModule;
  readonly sms: SmsModule;
  readonly data: DataModule;
  readonly customers: CustomersModule;
  readonly wallets: WalletsModule;
  readonly loans: LoansModule;
  readonly directDebit: DirectDebitModule;

  /**
   * @param options - Client options. With no `apiKey`, the client reads `LENDSQR_SECRET_KEY`.
   * @throws {@link LendsqrConfigError} The key is missing or not a valid header value, the base URL is not valid,
   * or the timeout is out of range.
   */
  constructor(options: LendsqrClientOptions = {}) {
    const transport = new Transport(options);
    this.system = new SystemModule(transport);
    this.reference = new ReferenceModule(transport);
    this.verification = new VerificationModule(transport);
    this.creditBureaus = new CreditBureausModule(transport);
    this.decisioning = new DecisioningModule(transport);
    this.profile = new ProfileModule(transport);
    this.bankStatements = new BankStatementsModule(transport);
    this.statementAnalysis = new StatementAnalysisModule(transport);
    this.sms = new SmsModule(transport);
    this.data = new DataModule(transport);
    this.customers = new CustomersModule(transport);
    this.wallets = new WalletsModule(transport);
    this.loans = new LoansModule(transport);
    this.directDebit = new DirectDebitModule(transport);
  }
}
