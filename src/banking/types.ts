export type CurrencyCode = 'GBP' | 'USD' | 'EUR' | 'HKD' | 'SGD';

export type AccountType = 'current' | 'savings' | 'global_money' | 'credit';

export interface Account {
  id: string;
  name: string;
  shortName: string;
  type: AccountType;
  currency: CurrencyCode;
  balance: number;
  creditLimit?: number;
  accountNumberMasked: string;
  sortCodeOrSwift: string;
  iban: string;
  interestRate?: string;
  status: 'Active' | 'Restricted';
}

export type TransactionDirection = 'credit' | 'debit';

export type TransactionCategory =
  | 'Salary & Income'
  | 'Transfers'
  | 'Global FX'
  | 'Travel & Aviation'
  | 'Dining & Lifestyle'
  | 'Investments'
  | 'Utilities & Bills';

export interface Transaction {
  id: string;
  accountId: string;
  date: string; // ISO YYYY-MM-DD
  merchant: string;
  reference: string;
  category: TransactionCategory;
  direction: TransactionDirection;
  amount: number; // Always positive magnitude
  currency: CurrencyCode;
  status: 'Settled' | 'Pending';
  location?: string;
}

export interface CardItem {
  id: string;
  accountId: string;
  name: string;
  tier: 'Premier Debit' | 'World Elite Credit';
  network: 'Visa' | 'Mastercard';
  last4: string;
  fullNumber: string;
  expiry: string;
  cvv: string;
  holderName: string;
  frozen: boolean;
  contactlessEnabled: boolean;
  onlinePaymentsEnabled: boolean;
  internationalEnabled: boolean;
  monthlyLimit: number;
  monthlySpent: number;
  currency: CurrencyCode;
}

export interface Payee {
  id: string;
  name: string;
  bankName: string;
  country: string;
  currency: CurrencyCode;
  accountIdentifier: string; // Sort Code + Account or IBAN/SWIFT
  category: 'Domestic' | 'Global HSBC' | 'International';
}

export interface StandingOrder {
  id: string;
  fromAccountId: string;
  payeeName: string;
  amount: number;
  currency: CurrencyCode;
  frequency: 'Monthly' | 'Weekly' | 'Quarterly';
  nextRunDate: string;
  reference: string;
  active: boolean;
}

export type FxRatesPerGbp = Record<CurrencyCode, number>;

export interface CurrencyWallet {
  currency: CurrencyCode;
  label: string;
  balance: number;
}

export interface BankingState {
  profileName: string;
  clientTier: 'HSBC Premier' | 'HSBC Jade';
  clientId: string;
  accounts: Account[];
  wallets: CurrencyWallet[];
  transactions: Transaction[];
  cards: CardItem[];
  payees: Payee[];
  standingOrders: StandingOrder[];
  fxRatesPerGbp: FxRatesPerGbp;
}

export interface TransferInput {
  fromAccountId: string;
  destinationType: 'internal' | 'payee';
  toAccountId?: string;
  payeeId?: string;
  amount: number;
  reference: string;
}

export interface TransferReceipt {
  receiptReference: string;
  statusLabel: string;
  timestampLabel: string;
  paymentMethod: string;
  senderName: string;
  fromAccountName: string;
  fromAccountDetails: string;
  recipientName: string;
  recipientBank: string;
  recipientDetails: string;
  sentAmount: number;
  sentCurrency: CurrencyCode;
  creditedAmount: number;
  creditedCurrency: CurrencyCode;
  fxRateUsed?: number;
  feeLabel: string;
  reference: string;
  updatedSourceBalance: number;
}

export interface FxSwapInput {
  fromCurrency: CurrencyCode;
  toCurrency: CurrencyCode;
  amount: number;
}

export interface TransactionFilters {
  accountId: string; // 'all' or specific accountId
  direction: 'all' | TransactionDirection;
  category: 'all' | TransactionCategory;
  search: string;
}

export interface StatementRecord {
  id: string;
  accountId: string;
  accountName: string;
  periodLabel: string;
  issueDate: string;
  year: number;
  openingBalance: number;
  closingBalance: number;
  currency: CurrencyCode;
}
