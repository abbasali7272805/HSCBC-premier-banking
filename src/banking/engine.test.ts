import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_BANKING_STATE } from './seed';
import {
  addPayee,
  buildTransferReceipt,
  calculateTotalLiquidityGbp,
  convertCurrency,
  executeFxConversion,
  executeTransfer,
  filterTransactions,
  formatCurrency,
  generateReceiptText,
  generateStatementCsv,
  toggleCardFreeze,
  updateCardControls,
  validateTransfer,
} from './engine';

test('formatCurrency formats positive, negative, and signed values accurately', () => {
  assert.equal(formatCurrency(1250.5, 'GBP'), '£1,250.50');
  assert.equal(formatCurrency(-240.1, 'USD'), '-$240.10');
  assert.equal(formatCurrency(500, 'EUR', { signed: true }), '+€500.00');
});

test('calculateTotalLiquidityGbp sums asset accounts and subtracts credit liabilities', () => {
  const summary = calculateTotalLiquidityGbp(
    INITIAL_BANKING_STATE.accounts,
    INITIAL_BANKING_STATE.fxRatesPerGbp
  );
  const expectedUsdInGbp = convertCurrency(
    24890.6,
    'USD',
    'GBP',
    INITIAL_BANKING_STATE.fxRatesPerGbp
  );
  const expectedAssets = 48620.45 + 142500 + expectedUsdInGbp;
  assert.equal(Math.round(summary.totalAssetsGbp), Math.round(expectedAssets));
  assert.equal(summary.totalLiabilitiesGbp, 2418.9);
  assert.equal(
    Math.round(summary.netLiquidityGbp),
    Math.round(expectedAssets - 2418.9)
  );
});

test('validateTransfer rejects empty reference, zero amount, and insufficient funds', () => {
  const zeroAmount = validateTransfer(INITIAL_BANKING_STATE, {
    fromAccountId: 'acc-premier-current',
    destinationType: 'internal',
    toAccountId: 'acc-premier-savings',
    amount: 0,
    reference: 'Test',
  });
  assert.equal(zeroAmount.valid, false);

  const insufficient = validateTransfer(INITIAL_BANKING_STATE, {
    fromAccountId: 'acc-premier-current',
    destinationType: 'internal',
    toAccountId: 'acc-premier-savings',
    amount: 999999,
    reference: 'Overdraft attempt',
  });
  assert.equal(insufficient.valid, false);

  const missingRef = validateTransfer(INITIAL_BANKING_STATE, {
    fromAccountId: 'acc-premier-current',
    destinationType: 'internal',
    toAccountId: 'acc-premier-savings',
    amount: 100,
    reference: '   ',
  });
  assert.equal(missingRef.valid, false);
});

test('executeTransfer moves funds across currencies and logs debit and credit transactions', () => {
  const next = executeTransfer(
    INITIAL_BANKING_STATE,
    {
      fromAccountId: 'acc-premier-current',
      destinationType: 'internal',
      toAccountId: 'acc-global-money',
      amount: 1000,
      reference: 'US Trip Reserve',
    },
    '2026-12-06'
  );

  const src = next.accounts.find((a) => a.id === 'acc-premier-current')!;
  const dst = next.accounts.find((a) => a.id === 'acc-global-money')!;
  assert.equal(src.balance, 47620.45);
  assert.equal(dst.balance, 24890.6 + 1274.5);
  assert.equal(next.transactions[0].reference, 'US Trip Reserve');
  assert.equal(next.transactions[0].direction, 'debit');
  assert.equal(next.transactions[1].direction, 'credit');
});

test('executeFxConversion updates source and target currency wallets and prevents overdraft', () => {
  const next = executeFxConversion(
    INITIAL_BANKING_STATE,
    {
      fromCurrency: 'GBP',
      toCurrency: 'EUR',
      amount: 1000,
    },
    '2026-12-06'
  );

  const gbpWallet = next.wallets.find((w) => w.currency === 'GBP')!;
  const eurWallet = next.wallets.find((w) => w.currency === 'EUR')!;
  assert.equal(gbpWallet.balance, 11400.0);
  assert.equal(eurWallet.balance, 8450.25 + 1186.2);

  assert.throws(() =>
    executeFxConversion(INITIAL_BANKING_STATE, {
      fromCurrency: 'GBP',
      toCurrency: 'EUR',
      amount: 99999,
    })
  );
});

test('toggleCardFreeze and updateCardControls update card state immutably', () => {
  const frozenState = toggleCardFreeze(INITIAL_BANKING_STATE, 'card-premier-debit');
  const card = frozenState.cards.find((c) => c.id === 'card-premier-debit')!;
  assert.equal(card.frozen, true);

  const updatedState = updateCardControls(frozenState, 'card-premier-debit', {
    monthlyLimit: 15000,
    onlinePaymentsEnabled: false,
  });
  const updatedCard = updatedState.cards.find((c) => c.id === 'card-premier-debit')!;
  assert.equal(updatedCard.monthlyLimit, 15000);
  assert.equal(updatedCard.onlinePaymentsEnabled, false);
});

test('filterTransactions filters by search text, account, and direction', () => {
  const airways = filterTransactions(INITIAL_BANKING_STATE.transactions, {
    accountId: 'all',
    direction: 'all',
    category: 'all',
    search: 'Airways',
  });
  assert.equal(airways.length, 1);
  assert.equal(airways[0].id, 'tx-101');

  const credits = filterTransactions(INITIAL_BANKING_STATE.transactions, {
    accountId: 'acc-premier-current',
    direction: 'credit',
    category: 'all',
    search: '',
  });
  assert.equal(credits.length, 1);
  assert.equal(credits[0].merchant, 'Kensington Advisory LLP');
});

test('addPayee and generateStatementCsv produce valid outputs', () => {
  const next = addPayee(INITIAL_BANKING_STATE, {
    name: 'Liam Carter',
    bankName: 'HSBC UK',
    country: 'United Kingdom',
    currency: 'GBP',
    accountIdentifier: '40-01-10 · 12345678',
    category: 'Domestic',
  });
  assert.equal(next.payees[0].name, 'Liam Carter');

  const csv = generateStatementCsv(
    INITIAL_BANKING_STATE.accounts[0],
    INITIAL_BANKING_STATE.transactions
  );
  assert.ok(csv.startsWith('Date,Account,Merchant,Reference,Category,Direction,Amount,Currency,Status'));
  assert.ok(csv.includes('British Airways Executive'));
});

test('buildTransferReceipt and generateReceiptText format payee and FX receipt details', () => {
  const fixedDate = new Date('2026-12-06T09:45:12.345Z');
  const input = {
    fromAccountId: 'acc-premier-current',
    destinationType: 'payee' as const,
    payeeId: 'payee-sarah-hk',
    amount: 500,
    reference: 'December Allowance',
  };
  const receipt = buildTransferReceipt(INITIAL_BANKING_STATE, input, fixedDate);
  const nextState = executeTransfer(INITIAL_BANKING_STATE, input, '2026-12-06');
  const updatedSrc = nextState.accounts.find((a) => a.id === 'acc-premier-current')!;

  assert.equal(receipt.receiptReference, 'HSBC-GT-20261206-312345');
  assert.equal(receipt.paymentMethod, 'HSBC Global Transfer');
  assert.equal(receipt.sentAmount, 500);
  assert.equal(receipt.sentCurrency, 'GBP');
  assert.equal(receipt.creditedCurrency, 'HKD');
  assert.equal(receipt.creditedAmount, convertCurrency(500, 'GBP', 'HKD', INITIAL_BANKING_STATE.fxRatesPerGbp));
  assert.equal(receipt.updatedSourceBalance, 48120.45);
  assert.equal(receipt.updatedSourceBalance, updatedSrc.balance);
  assert.equal(receipt.recipientName, 'Sarah Chen');

  const beforeLiq = calculateTotalLiquidityGbp(
    INITIAL_BANKING_STATE.accounts,
    INITIAL_BANKING_STATE.fxRatesPerGbp
  );
  const afterLiq = calculateTotalLiquidityGbp(
    nextState.accounts,
    nextState.fxRatesPerGbp
  );
  assert.equal(Math.round((beforeLiq.netLiquidityGbp - afterLiq.netLiquidityGbp) * 100), 50000);

  const text = generateReceiptText(receipt);
  assert.ok(text.includes('HSBC UK - PREMIER ELECTRONIC PAYMENT RECEIPT'));
  assert.ok(text.includes('HSBC-GT-20261206-312345'));
  assert.ok(text.includes('December Allowance'));
  assert.ok(text.includes('Sarah Chen'));
});
