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
import { type AdjutorClientOptions, Transport } from './transport';

export class AdjutorClient {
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

  constructor(options: AdjutorClientOptions) {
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
