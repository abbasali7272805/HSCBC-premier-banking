import type {
  Account,
  BankingState,
  CardItem,
  CurrencyCode,
  FxRatesPerGbp,
  FxSwapInput,
  Payee,
  StandingOrder,
  Transaction,
  TransactionFilters,
  TransferInput,
  TransferReceipt,
} from './types';

const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  GBP: '£',
  USD: '$',
  EUR: '€',
  HKD: 'HK$',
  SGD: 'S$',
};

export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatCurrency(
  amount: number,
  currency: CurrencyCode,
  options?: { signed?: boolean; compact?: boolean }
): string {
  const symbol = CURRENCY_SYMBOLS[currency] ?? `${currency} `;
  const absVal = Math.abs(amount);
  const formatted = absVal.toLocaleString('en-GB', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  if (options?.signed) {
    if (amount > 0) return `+${symbol}${formatted}`;
    if (amount < 0) return `-${symbol}${formatted}`;
  } else if (amount < 0) {
    return `-${symbol}${formatted}`;
  }
  return `${symbol}${formatted}`;
}

export function convertCurrency(
  amount: number,
  fromCurrency: CurrencyCode,
  toCurrency: CurrencyCode,
  ratesPerGbp: FxRatesPerGbp
): number {
  if (fromCurrency === toCurrency) return roundMoney(amount);
  const fromRate = ratesPerGbp[fromCurrency];
  const toRate = ratesPerGbp[toCurrency];
  if (!fromRate || !toRate) {
    throw new Error(`Unsupported currency conversion: ${fromCurrency} -> ${toCurrency}`);
  }
  const amountInGbp = amount / fromRate;
  return roundMoney(amountInGbp * toRate);
}

export function getFxRate(
  fromCurrency: CurrencyCode,
  toCurrency: CurrencyCode,
  ratesPerGbp: FxRatesPerGbp
): number {
  if (fromCurrency === toCurrency) return 1;
  return Number((ratesPerGbp[toCurrency] / ratesPerGbp[fromCurrency]).toFixed(4));
}

export function calculateTotalLiquidityGbp(
  accounts: Account[],
  ratesPerGbp: FxRatesPerGbp
): { netLiquidityGbp: number; totalAssetsGbp: number; totalLiabilitiesGbp: number } {
  let totalAssetsGbp = 0;
  let totalLiabilitiesGbp = 0;

  for (const acc of accounts) {
    const gbpVal = convertCurrency(acc.balance, acc.currency, 'GBP', ratesPerGbp);
    if (gbpVal >= 0) {
      totalAssetsGbp += gbpVal;
    } else {
      totalLiabilitiesGbp += Math.abs(gbpVal);
    }
  }

  return {
    netLiquidityGbp: roundMoney(totalAssetsGbp - totalLiabilitiesGbp),
    totalAssetsGbp: roundMoney(totalAssetsGbp),
    totalLiabilitiesGbp: roundMoney(totalLiabilitiesGbp),
  };
}

export function getAvailableBalance(account: Account): number {
  if (account.type === 'credit') {
    const limit = account.creditLimit ?? 0;
    return roundMoney(limit + account.balance);
  }
  return roundMoney(account.balance);
}

export function validateTransfer(
  state: BankingState,
  input: TransferInput
): { valid: true } | { valid: false; error: string } {
  const fromAccount = state.accounts.find((a) => a.id === input.fromAccountId);
  if (!fromAccount) {
    return { valid: false, error: 'Select a valid source account.' };
  }

  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    return { valid: false, error: 'Enter a transfer amount greater than 0.00.' };
  }

  const available = getAvailableBalance(fromAccount);
  if (input.amount > available) {
    return {
      valid: false,
      error: `Insufficient funds in ${fromAccount.shortName}. Available: ${formatCurrency(
        available,
        fromAccount.currency
      )}.`,
    };
  }

  if (!input.reference.trim()) {
    return { valid: false, error: 'Enter a payment reference for your records.' };
  }

  if (input.destinationType === 'internal') {
    if (!input.toAccountId) {
      return { valid: false, error: 'Select a destination account.' };
    }
    if (input.toAccountId === input.fromAccountId) {
      return { valid: false, error: 'Source and destination accounts must be different.' };
    }
    const toAccount = state.accounts.find((a) => a.id === input.toAccountId);
    if (!toAccount) {
      return { valid: false, error: 'Select a valid destination account.' };
    }
  } else {
    if (!input.payeeId) {
      return { valid: false, error: 'Select a saved payee.' };
    }
    const payee = state.payees.find((p) => p.id === input.payeeId);
    if (!payee) {
      return { valid: false, error: 'Selected payee was not found.' };
    }
  }

  return { valid: true };
}

export function executeTransfer(
  state: BankingState,
  input: TransferInput,
  isoDate = new Date().toISOString().slice(0, 10)
): BankingState {
  const check = validateTransfer(state, input);
  if (!check.valid) {
    throw new Error(check.error);
  }

  const fromAccount = state.accounts.find((a) => a.id === input.fromAccountId)!;
  const amount = roundMoney(input.amount);
  const ref = input.reference.trim();
  const txBaseId = `tx-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

  if (input.destinationType === 'internal') {
    const toAccount = state.accounts.find((a) => a.id === input.toAccountId)!;
    const creditedAmount = convertCurrency(
      amount,
      fromAccount.currency,
      toAccount.currency,
      state.fxRatesPerGbp
    );

    const updatedAccounts = state.accounts.map((acc) => {
      if (acc.id === fromAccount.id) {
        return { ...acc, balance: roundMoney(acc.balance - amount) };
      }
      if (acc.id === toAccount.id) {
        return { ...acc, balance: roundMoney(acc.balance + creditedAmount) };
      }
      return acc;
    });

    // Keep global_money USD wallet aligned when transferring to/from acc-global-money
    const updatedWallets = state.wallets.map((w) => {
      if (fromAccount.id === 'acc-global-money' && w.currency === fromAccount.currency) {
        return { ...w, balance: roundMoney(Math.max(0, w.balance - amount)) };
      }
      if (toAccount.id === 'acc-global-money' && w.currency === toAccount.currency) {
        return { ...w, balance: roundMoney(w.balance + creditedAmount) };
      }
      return w;
    });

    const debitTx: Transaction = {
      id: `${txBaseId}-d`,
      accountId: fromAccount.id,
      date: isoDate,
      merchant: `Transfer to ${toAccount.shortName}`,
      reference: ref,
      category: 'Transfers',
      direction: 'debit',
      amount,
      currency: fromAccount.currency,
      status: 'Settled',
      location: 'HSBC Internal',
    };

    const creditTx: Transaction = {
      id: `${txBaseId}-c`,
      accountId: toAccount.id,
      date: isoDate,
      merchant: `Transfer from ${fromAccount.shortName}`,
      reference: ref,
      category: 'Transfers',
      direction: 'credit',
      amount: creditedAmount,
      currency: toAccount.currency,
      status: 'Settled',
      location: 'HSBC Internal',
    };

    return {
      ...state,
      accounts: updatedAccounts,
      wallets: updatedWallets,
      transactions: [debitTx, creditTx, ...state.transactions],
    };
  }

  // External / Payee transfer
  const payee = state.payees.find((p) => p.id === input.payeeId)!;
  const updatedAccounts = state.accounts.map((acc) =>
    acc.id === fromAccount.id ? { ...acc, balance: roundMoney(acc.balance - amount) } : acc
  );

  const updatedWallets = state.wallets.map((w) =>
    fromAccount.id === 'acc-global-money' && w.currency === fromAccount.currency
      ? { ...w, balance: roundMoney(Math.max(0, w.balance - amount)) }
      : w
  );

  const payeeTx: Transaction = {
    id: `${txBaseId}-p`,
    accountId: fromAccount.id,
    date: isoDate,
    merchant: payee.name,
    reference: `${ref} · ${payee.bankName}`,
    category: payee.category === 'Domestic' ? 'Transfers' : 'Global FX',
    direction: 'debit',
    amount,
    currency: fromAccount.currency,
    status: 'Settled',
    location: payee.country,
  };

  return {
    ...state,
    accounts: updatedAccounts,
    wallets: updatedWallets,
    transactions: [payeeTx, ...state.transactions],
  };
}

export function validateFxSwap(
  state: BankingState,
  input: FxSwapInput
): { valid: true } | { valid: false; error: string } {
  if (input.fromCurrency === input.toCurrency) {
    return { valid: false, error: 'Choose two different currencies to convert.' };
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    return { valid: false, error: 'Enter a valid conversion amount above 0.00.' };
  }
  const sourceWallet = state.wallets.find((w) => w.currency === input.fromCurrency);
  if (!sourceWallet) {
    return { valid: false, error: 'Source currency wallet not found.' };
  }
  if (input.amount > sourceWallet.balance) {
    return {
      valid: false,
      error: `Insufficient ${sourceWallet.currency} wallet balance (${formatCurrency(
        sourceWallet.balance,
        sourceWallet.currency
      )} available).`,
    };
  }
  return { valid: true };
}

export function executeFxConversion(
  state: BankingState,
  input: FxSwapInput,
  isoDate = new Date().toISOString().slice(0, 10)
): BankingState {
  const check = validateFxSwap(state, input);
  if (!check.valid) {
    throw new Error(check.error);
  }

  const amount = roundMoney(input.amount);
  const convertedAmount = convertCurrency(
    amount,
    input.fromCurrency,
    input.toCurrency,
    state.fxRatesPerGbp
  );
  const spotRate = getFxRate(input.fromCurrency, input.toCurrency, state.fxRatesPerGbp);

  const updatedWallets = state.wallets.map((w) => {
    if (w.currency === input.fromCurrency) {
      return { ...w, balance: roundMoney(w.balance - amount) };
    }
    if (w.currency === input.toCurrency) {
      return { ...w, balance: roundMoney(w.balance + convertedAmount) };
    }
    return w;
  });

  // Keep Global Money USD primary account aligned with USD wallet
  const usdWallet = updatedWallets.find((w) => w.currency === 'USD');
  const updatedAccounts = state.accounts.map((acc) => {
    if (acc.id === 'acc-global-money' && usdWallet) {
      return { ...acc, balance: usdWallet.balance };
    }
    return acc;
  });

  const fxTx: Transaction = {
    id: `tx-fx-${Date.now()}`,
    accountId: 'acc-global-money',
    date: isoDate,
    merchant: `FX Conversion ${input.fromCurrency} → ${input.toCurrency}`,
    reference: `Spot ${spotRate} · Credited ${formatCurrency(convertedAmount, input.toCurrency)}`,
    category: 'Global FX',
    direction: input.toCurrency === 'USD' ? 'credit' : 'debit',
    amount: input.toCurrency === 'USD' ? convertedAmount : amount,
    currency: input.toCurrency === 'USD' ? 'USD' : input.fromCurrency,
    status: 'Settled',
    location: 'HSBC Global FX Desk',
  };

  return {
    ...state,
    wallets: updatedWallets,
    accounts: updatedAccounts,
    transactions: [fxTx, ...state.transactions],
  };
}

export function toggleCardFreeze(state: BankingState, cardId: string): BankingState {
  return {
    ...state,
    cards: state.cards.map((card) =>
      card.id === cardId ? { ...card, frozen: !card.frozen } : card
    ),
  };
}

export function updateCardControls(
  state: BankingState,
  cardId: string,
  updates: Partial<
    Pick<
      CardItem,
      'contactlessEnabled' | 'onlinePaymentsEnabled' | 'internationalEnabled' | 'monthlyLimit'
    >
  >
): BankingState {
  return {
    ...state,
    cards: state.cards.map((card) =>
      card.id === cardId ? { ...card, ...updates } : card
    ),
  };
}

export function addPayee(
  state: BankingState,
  payee: Omit<Payee, 'id'>
): BankingState {
  const trimmedName = payee.name.trim();
  const trimmedBank = payee.bankName.trim();
  const trimmedId = payee.accountIdentifier.trim();
  if (!trimmedName || !trimmedBank || !trimmedId) {
    throw new Error('Payee name, bank name, and account identifier are required.');
  }
  const newPayee: Payee = {
    ...payee,
    id: `payee-${Date.now()}`,
    name: trimmedName,
    bankName: trimmedBank,
    accountIdentifier: trimmedId,
  };
  return {
    ...state,
    payees: [newPayee, ...state.payees],
  };
}

export function deletePayee(state: BankingState, payeeId: string): BankingState {
  return {
    ...state,
    payees: state.payees.filter((p) => p.id !== payeeId),
  };
}

export function addStandingOrder(
  state: BankingState,
  order: Omit<StandingOrder, 'id' | 'active'>
): BankingState {
  if (!order.payeeName.trim() || order.amount <= 0) {
    throw new Error('Standing order requires a recipient and positive amount.');
  }
  const created: StandingOrder = {
    ...order,
    id: `so-${Date.now()}`,
    amount: roundMoney(order.amount),
    active: true,
  };
  return {
    ...state,
    standingOrders: [created, ...state.standingOrders],
  };
}

export function toggleStandingOrder(state: BankingState, orderId: string): BankingState {
  return {
    ...state,
    standingOrders: state.standingOrders.map((o) =>
      o.id === orderId ? { ...o, active: !o.active } : o
    ),
  };
}

export function filterTransactions(
  transactions: Transaction[],
  filters: TransactionFilters
): Transaction[] {
  const query = filters.search.trim().toLowerCase();

  return transactions.filter((tx) => {
    if (filters.accountId !== 'all' && tx.accountId !== filters.accountId) {
      return false;
    }
    if (filters.direction !== 'all' && tx.direction !== filters.direction) {
      return false;
    }
    if (filters.category !== 'all' && tx.category !== filters.category) {
      return false;
    }
    if (query) {
      const hay = `${tx.merchant} ${tx.reference} ${tx.category} ${tx.location ?? ''}`.toLowerCase();
      if (!hay.includes(query)) {
        return false;
      }
    }
    return true;
  });
}

function escapeCsvCell(value: string): string {
  if (/[",\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function generateStatementCsv(account: Account, transactions: Transaction[]): string {
  const rows = [
    ['Date', 'Account', 'Merchant', 'Reference', 'Category', 'Direction', 'Amount', 'Currency', 'Status'],
    ...transactions
      .filter((t) => t.accountId === account.id)
      .map((t) => [
        t.date,
        account.name,
        t.merchant,
        t.reference,
        t.category,
        t.direction === 'credit' ? 'Credit' : 'Debit',
        t.direction === 'credit' ? t.amount.toFixed(2) : (-t.amount).toFixed(2),
        t.currency,
        t.status,
      ]),
  ];
  return rows.map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}

function formatReceiptTimestamp(date: Date): string {
  const datePart = date.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timePart = date.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  return `${datePart}, ${timePart}`;
}

export function buildTransferReceipt(
  state: BankingState,
  input: TransferInput,
  now: Date = new Date()
): TransferReceipt {
  const check = validateTransfer(state, input);
  if (!check.valid) {
    throw new Error(check.error);
  }

  const fromAccount = state.accounts.find((a) => a.id === input.fromAccountId)!;
  const sentAmount = roundMoney(input.amount);
  const ref = input.reference.trim();
  const updatedSourceBalance = roundMoney(fromAccount.balance - sentAmount);
  const stampDate = now.toISOString().slice(0, 10).replace(/-/g, '');
  const suffix = String(now.getTime()).slice(-6);

  if (input.destinationType === 'internal') {
    const toAccount = state.accounts.find((a) => a.id === input.toAccountId)!;
    const isCrossCurrency = fromAccount.currency !== toAccount.currency;
    const creditedAmount = convertCurrency(
      sentAmount,
      fromAccount.currency,
      toAccount.currency,
      state.fxRatesPerGbp
    );
    const fxRateUsed = isCrossCurrency
      ? getFxRate(fromAccount.currency, toAccount.currency, state.fxRatesPerGbp)
      : undefined;

    return {
      receiptReference: `HSBC-INT-${stampDate}-${suffix}`,
      statusLabel: 'Payment Sent Successfully',
      timestampLabel: formatReceiptTimestamp(now),
      paymentMethod: 'HSBC Internal Account Transfer',
      senderName: state.profileName,
      fromAccountName: `${fromAccount.shortName} · ${fromAccount.accountNumberMasked}`,
      fromAccountDetails: fromAccount.sortCodeOrSwift,
      recipientName: toAccount.name,
      recipientBank: 'HSBC UK Bank plc',
      recipientDetails: `${toAccount.sortCodeOrSwift} · ${toAccount.accountNumberMasked}`,
      sentAmount,
      sentCurrency: fromAccount.currency,
      creditedAmount,
      creditedCurrency: toAccount.currency,
      fxRateUsed,
      feeLabel: '£0.00 (Premier)',
      reference: ref,
      updatedSourceBalance,
    };
  }

  const payee = state.payees.find((p) => p.id === input.payeeId)!;
  const isCrossCurrency = fromAccount.currency !== payee.currency;
  const creditedAmount = convertCurrency(
    sentAmount,
    fromAccount.currency,
    payee.currency,
    state.fxRatesPerGbp
  );
  const fxRateUsed = isCrossCurrency
    ? getFxRate(fromAccount.currency, payee.currency, state.fxRatesPerGbp)
    : undefined;

  const prefix =
    payee.category === 'Domestic'
      ? 'FP'
      : payee.category === 'Global HSBC'
        ? 'GT'
        : 'SW';

  const paymentMethod =
    payee.category === 'Domestic'
      ? 'UK Faster Payments Service'
      : payee.category === 'Global HSBC'
        ? 'HSBC Global Transfer'
        : 'International Wire (SWIFT)';

  return {
    receiptReference: `HSBC-${prefix}-${stampDate}-${suffix}`,
    statusLabel: 'Payment Sent Successfully',
    timestampLabel: formatReceiptTimestamp(now),
    paymentMethod,
    senderName: state.profileName,
    fromAccountName: `${fromAccount.shortName} · ${fromAccount.accountNumberMasked}`,
    fromAccountDetails: fromAccount.sortCodeOrSwift,
    recipientName: payee.name,
    recipientBank: payee.bankName,
    recipientDetails: `${payee.accountIdentifier} · ${payee.country}`,
    sentAmount,
    sentCurrency: fromAccount.currency,
    creditedAmount,
    creditedCurrency: payee.currency,
    fxRateUsed,
    feeLabel: '£0.00 (Premier)',
    reference: ref,
    updatedSourceBalance,
  };
}

export function generateReceiptText(receipt: TransferReceipt): string {
  const lines = [
    'HSBC UK - PREMIER ELECTRONIC PAYMENT RECEIPT',
    '================================================',
    `Status:             ${receipt.statusLabel}`,
    `Receipt Reference:  ${receipt.receiptReference}`,
    `Date & Time:        ${receipt.timestampLabel}`,
    `Payment Method:     ${receipt.paymentMethod}`,
    '------------------------------------------------',
    `Amount Sent:        ${formatCurrency(receipt.sentAmount, receipt.sentCurrency)}`,
  ];

  if (receipt.sentCurrency !== receipt.creditedCurrency) {
    lines.push(
      `Recipient Credited: ${formatCurrency(receipt.creditedAmount, receipt.creditedCurrency)}`
    );
    if (receipt.fxRateUsed !== undefined) {
      lines.push(
        `Applied FX Rate:    1 ${receipt.sentCurrency} = ${receipt.fxRateUsed} ${receipt.creditedCurrency}`
      );
    }
  }

  lines.push(
    `Transfer Fee:       ${receipt.feeLabel}`,
    '------------------------------------------------',
    `From Account:       ${receipt.fromAccountName}`,
    `Account Details:    ${receipt.senderName} (${receipt.fromAccountDetails})`,
    `To Recipient:       ${receipt.recipientName}`,
    `Recipient Bank:     ${receipt.recipientBank}`,
    `Recipient Details:  ${receipt.recipientDetails}`,
    `Payment Reference:  ${receipt.reference}`,
    `Remaining Balance:  ${formatCurrency(receipt.updatedSourceBalance, receipt.sentCurrency)}`,
    '================================================',
    'Client-side HSBC Premier UI simulation receipt.'
  );

  return lines.join('\n');
}
