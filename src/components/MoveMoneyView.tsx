import { ArrowRight, CheckCircle2, FileText, Plus, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  buildTransferReceipt,
  calculateTotalLiquidityGbp,
  convertCurrency,
  formatCurrency,
  getFxRate,
  roundMoney,
  validateTransfer,
} from '../banking/engine';
import type {
  BankingState,
  CurrencyCode,
  Payee,
  StandingOrder,
  TransferInput,
  TransferReceipt,
} from '../banking/types';
import { PaymentReceiptModal, TransferProcessingModal } from './PaymentReceiptModal';

const TRANSFER_PROCESSING_MS = 7000;

interface MoveMoneyViewProps {
  state: BankingState;
  onExecuteTransfer: (input: TransferInput) => void;
  onAddPayee: (payee: Omit<Payee, 'id'>) => void;
  onDeletePayee: (payeeId: string) => void;
  onAddStandingOrder: (order: Omit<StandingOrder, 'id' | 'active'>) => void;
  onToggleStandingOrder: (orderId: string) => void;
  onViewLedger: () => void;
}

type MoveTab = 'transfer' | 'payees' | 'standing_orders';

export function MoveMoneyView({
  state,
  onExecuteTransfer,
  onAddPayee,
  onDeletePayee,
  onAddStandingOrder,
  onToggleStandingOrder,
  onViewLedger,
}: MoveMoneyViewProps) {
  const [activeTab, setActiveTab] = useState<MoveTab>('transfer');

  // Transfer Form
  const [destType, setDestType] = useState<'internal' | 'payee'>('internal');
  const [fromId, setFromId] = useState<string>(state.accounts[0]?.id ?? '');
  const [toAccountId, setToAccountId] = useState<string>(state.accounts[1]?.id ?? '');
  const [payeeId, setPayeeId] = useState<string>(state.payees[0]?.id ?? '');
  const [amountStr, setAmountStr] = useState<string>('');
  const [reference, setReference] = useState<string>('');
  const [transferError, setTransferError] = useState<string>('');
  const [transferReceipt, setTransferReceipt] = useState<string>('');
  const [lastReceipt, setLastReceipt] = useState<TransferReceipt | null>(null);
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState<boolean>(false);
  const [pendingTransfer, setPendingTransfer] = useState<{
    amount: number;
    currency: CurrencyCode;
    recipientName: string;
  } | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  // Add Payee Form
  const [newPayeeName, setNewPayeeName] = useState('');
  const [newPayeeBank, setNewPayeeBank] = useState('');
  const [newPayeeCountry, setNewPayeeCountry] = useState('United Kingdom');
  const [newPayeeCurrency, setNewPayeeCurrency] = useState<CurrencyCode>('GBP');
  const [newPayeeIdent, setNewPayeeIdent] = useState('');
  const [newPayeeCat, setNewPayeeCat] = useState<Payee['category']>('Domestic');
  const [payeeError, setPayeeError] = useState('');

  // Standing Order Form
  const [soFromId, setSoFromId] = useState(state.accounts[0]?.id ?? '');
  const [soRecipient, setSoRecipient] = useState('');
  const [soAmount, setSoAmount] = useState('');
  const [soFreq, setSoFreq] = useState<StandingOrder['frequency']>('Monthly');
  const [soNextDate, setSoNextDate] = useState('2026-12-28');
  const [soRef, setSoRef] = useState('');
  const [soError, setSoError] = useState('');

  const sourceAccounts = state.accounts.filter((a) => a.type !== 'credit');
  const fromAcc = sourceAccounts.find((a) => a.id === fromId) ?? sourceAccounts[0];
  const toAcc = state.accounts.find((a) => a.id === toAccountId);
  const selectedPayee = state.payees.find((p) => p.id === payeeId);
  const parsedAmount = Number.parseFloat(amountStr) || 0;
  const liquidity = calculateTotalLiquidityGbp(state.accounts, state.fxRatesPerGbp);
  const projectedRemaining = fromAcc
    ? roundMoney(fromAcc.balance - (parsedAmount > 0 ? parsedAmount : 0))
    : 0;

  const targetCurrency: CurrencyCode =
    destType === 'internal'
      ? toAcc?.currency ?? 'GBP'
      : selectedPayee?.currency ?? 'GBP';

  const needsFxPreview =
    fromAcc && parsedAmount > 0 && fromAcc.currency !== targetCurrency;

  const handleSubmitTransfer = (e: FormEvent) => {
    e.preventDefault();
    if (pendingTransfer) return;
    setTransferError('');
    setTransferReceipt('');

    const input: TransferInput = {
      fromAccountId: fromId,
      destinationType: destType,
      toAccountId: destType === 'internal' ? toAccountId : undefined,
      payeeId: destType === 'payee' ? payeeId : undefined,
      amount: Number.parseFloat(amountStr),
      reference,
    };

    const check = validateTransfer(state, input);
    if (!check.valid) {
      setTransferError(check.error);
      return;
    }

    const targetName =
      destType === 'internal'
        ? toAcc?.shortName ?? 'Destination Account'
        : selectedPayee?.name ?? 'Payee';
    const sourceCurrency = fromAcc?.currency ?? 'GBP';

    setPendingTransfer({
      amount: input.amount,
      currency: sourceCurrency,
      recipientName: targetName,
    });

    timerRef.current = window.setTimeout(() => {
      const receipt = buildTransferReceipt(state, input);
      onExecuteTransfer(input);
      setTransferReceipt(
        `Transfer of ${formatCurrency(
          input.amount,
          sourceCurrency
        )} to ${targetName} completed.`
      );
      setLastReceipt(receipt);
      setPendingTransfer(null);
      setIsReceiptModalOpen(true);
      setAmountStr('');
      setReference('');
    }, TRANSFER_PROCESSING_MS);
  };

  const handleAddPayeeSubmit = (e: FormEvent) => {
    e.preventDefault();
    setPayeeError('');
    if (!newPayeeName.trim() || !newPayeeBank.trim() || !newPayeeIdent.trim()) {
      setPayeeError('Enter payee name, bank name, and sort code or IBAN.');
      return;
    }
    onAddPayee({
      name: newPayeeName,
      bankName: newPayeeBank,
      country: newPayeeCountry,
      currency: newPayeeCurrency,
      accountIdentifier: newPayeeIdent,
      category: newPayeeCat,
    });
    setNewPayeeName('');
    setNewPayeeBank('');
    setNewPayeeIdent('');
  };

  const handleAddStandingOrderSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSoError('');
    const amt = Number.parseFloat(soAmount);
    if (!soRecipient.trim() || !Number.isFinite(amt) || amt <= 0) {
      setSoError('Enter a recipient name and valid amount greater than 0.00.');
      return;
    }
    const acc = state.accounts.find((a) => a.id === soFromId);
    onAddStandingOrder({
      fromAccountId: soFromId,
      payeeName: soRecipient.trim(),
      amount: amt,
      currency: acc?.currency ?? 'GBP',
      frequency: soFreq,
      nextRunDate: soNextDate,
      reference: soRef.trim() || 'Standing Order',
    });
    setSoRecipient('');
    setSoAmount('');
    setSoRef('');
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation Tabs */}
      <div
        role="tablist"
        aria-label="Move money sections"
        className="inline-flex items-center p-1 bg-neutral-200/70 rounded-lg"
      >
        {(
          [
            { id: 'transfer', label: 'Pay & Transfer' },
            { id: 'payees', label: `Saved Payees (${state.payees.length})` },
            {
              id: 'standing_orders',
              label: `Standing Orders (${state.standingOrders.length})`,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#DB0011] ${
              activeTab === tab.id
                ? 'bg-white text-neutral-900 shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Pay & Transfer */}
      {activeTab === 'transfer' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section
            aria-label="Transfer funds form"
            className="lg:col-span-7 bg-white border border-neutral-200 rounded-xl p-6"
          >
            <h2 className="font-display text-lg font-semibold text-neutral-900">
              Initiate Payment or Internal Transfer
            </h2>
            <p className="text-xs text-neutral-500 mt-1">
              Instant settlement between your HSBC accounts or global Faster Payments
            </p>

            {/* Destination Type Switcher */}
            <div className="mt-5 inline-flex items-center p-1 bg-neutral-100 rounded-lg">
              <button
                type="button"
                onClick={() => {
                  setDestType('internal');
                  setTransferError('');
                }}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  destType === 'internal'
                    ? 'bg-white text-neutral-900 shadow-xs'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                Between My Accounts
              </button>
              <button
                type="button"
                onClick={() => {
                  setDestType('payee');
                  setTransferError('');
                }}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  destType === 'payee'
                    ? 'bg-white text-neutral-900 shadow-xs'
                    : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                To a Saved Payee
              </button>
            </div>

            <form onSubmit={handleSubmitTransfer} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="tx-from"
                  className="block text-xs font-medium text-neutral-700 mb-1.5"
                >
                  From Account
                </label>
                <select
                  id="tx-from"
                  value={fromId}
                  onChange={(e) => setFromId(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
                >
                  {sourceAccounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.shortName} · {acc.accountNumberMasked} ·{' '}
                      {formatCurrency(acc.balance, acc.currency)}
                    </option>
                  ))}
                </select>
                {fromAcc && (
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-600 tabular-nums">
                    <span>
                      Dashboard balance:{' '}
                      <span className="font-mono font-semibold text-neutral-900">
                        {formatCurrency(fromAcc.balance, fromAcc.currency)}
                      </span>
                    </span>
                    {parsedAmount > 0 && (
                      <span>
                        After transfer:{' '}
                        <span
                          className={`font-mono font-semibold ${
                            projectedRemaining < 0 ? 'text-[#B91C1C]' : 'text-neutral-900'
                          }`}
                        >
                          {formatCurrency(projectedRemaining, fromAcc.currency)}
                        </span>
                      </span>
                    )}
                  </div>
                )}
              </div>

              {destType === 'internal' ? (
                <div>
                  <label
                    htmlFor="tx-to-account"
                    className="block text-xs font-medium text-neutral-700 mb-1.5"
                  >
                    To Account
                  </label>
                  <select
                    id="tx-to-account"
                    value={toAccountId}
                    onChange={(e) => setToAccountId(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
                  >
                    {state.accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.shortName} · {acc.accountNumberMasked} ·{' '}
                        {formatCurrency(acc.balance, acc.currency)}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label
                    htmlFor="tx-to-payee"
                    className="block text-xs font-medium text-neutral-700 mb-1.5"
                  >
                    Select Payee
                  </label>
                  <select
                    id="tx-to-payee"
                    value={payeeId}
                    onChange={(e) => setPayeeId(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
                  >
                    {state.payees.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} · {p.bankName} ({p.currency})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="tx-amount"
                    className="block text-xs font-medium text-neutral-700 mb-1.5"
                  >
                    Amount ({fromAcc?.currency ?? 'GBP'})
                  </label>
                  <input
                    id="tx-amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="0.00"
                    value={amountStr}
                    onChange={(e) => setAmountStr(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm font-mono tabular-nums bg-white border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="tx-reference"
                    className="block text-xs font-medium text-neutral-700 mb-1.5"
                  >
                    Payment Reference
                  </label>
                  <input
                    id="tx-reference"
                    type="text"
                    placeholder="e.g. Monthly savings"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
                  />
                </div>
              </div>

              {needsFxPreview && fromAcc && (
                <div className="p-3.5 bg-[#F7F7F7] border border-neutral-200 rounded-lg flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-neutral-600">
                    Indicative Spot Rate: 1 {fromAcc.currency} ={' '}
                    <span className="font-mono font-medium text-neutral-900">
                      {getFxRate(fromAcc.currency, targetCurrency, state.fxRatesPerGbp)}
                    </span>{' '}
                    {targetCurrency}
                  </span>
                  <span className="font-mono font-semibold text-neutral-900 tabular-nums">
                    Recipient receives{' '}
                    {formatCurrency(
                      convertCurrency(
                        parsedAmount,
                        fromAcc.currency,
                        targetCurrency,
                        state.fxRatesPerGbp
                      ),
                      targetCurrency
                    )}
                  </span>
                </div>
              )}

              {transferError && (
                <p
                  role="alert"
                  className="text-xs font-medium text-[#B91C1C] bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5"
                >
                  {transferError}
                </p>
              )}

              {transferReceipt && (
                <div
                  role="status"
                  className="flex flex-wrap items-center justify-between gap-3 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5"
                >
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{transferReceipt}</span>
                  </span>
                  <div className="flex items-center gap-3 shrink-0">
                    {lastReceipt && (
                      <button
                        type="button"
                        onClick={() => setIsReceiptModalOpen(true)}
                        className="inline-flex items-center gap-1 font-semibold underline hover:text-emerald-950"
                      >
                        <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>View Receipt Slip</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onViewLedger}
                      className="font-semibold underline hover:text-emerald-950"
                    >
                      View in Ledger
                    </button>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={pendingTransfer !== null}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#DB0011] hover:bg-[#B8000E] disabled:opacity-60 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#111111]"
              >
                <span>
                  {pendingTransfer ? 'Processing Payment...' : 'Confirm & Send Payment'}
                </span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          </section>

          {/* Live Balance & Transfer Guidance Summary */}
          <aside className="lg:col-span-5 bg-white border border-neutral-200 rounded-xl p-6 space-y-5">
            <div>
              <h3 className="font-display text-base font-semibold text-neutral-900">
                Account &amp; Dashboard Balance
              </h3>
              <dl className="mt-3 divide-y divide-neutral-200 text-sm">
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-neutral-600">
                    {fromAcc
                      ? `${fromAcc.shortName} · ${fromAcc.accountNumberMasked}`
                      : 'From Account Balance'}
                  </dt>
                  <dd
                    data-testid="move-money-from-balance"
                    className="font-mono font-semibold text-neutral-900 tabular-nums"
                  >
                    {fromAcc ? formatCurrency(fromAcc.balance, fromAcc.currency) : '£0.00'}
                  </dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-neutral-600">Remaining After Transfer</dt>
                  <dd
                    data-testid="move-money-projected-remaining"
                    className={`font-mono font-semibold tabular-nums ${
                      projectedRemaining < 0 ? 'text-[#B91C1C]' : 'text-neutral-900'
                    }`}
                  >
                    {fromAcc
                      ? formatCurrency(projectedRemaining, fromAcc.currency)
                      : '£0.00'}
                  </dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-neutral-600">Dashboard Net Position (GBP)</dt>
                  <dd
                    data-testid="move-money-net-liquidity"
                    className="font-mono font-semibold text-neutral-900 tabular-nums"
                  >
                    {formatCurrency(liquidity.netLiquidityGbp, 'GBP')}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="pt-2 border-t border-neutral-200">
              <h4 className="font-display text-sm font-semibold text-neutral-900">
                Premier Transfer Limits &amp; Clearing
              </h4>
              <dl className="mt-2 divide-y divide-neutral-200 text-sm">
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-neutral-600">UK Faster Payments Limit</dt>
                  <dd className="font-mono font-semibold text-neutral-900 tabular-nums">
                    £100,000 / day
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-neutral-600">HSBC Global Transfer Fee</dt>
                  <dd className="font-mono font-semibold text-emerald-700 tabular-nums">
                    £0.00 Premier
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-neutral-600">Clearing Window</dt>
                  <dd className="font-medium text-neutral-900">Instant (24/7)</dd>
                </div>
              </dl>
            </div>
          </aside>
        </div>
      )}

      {/* Tab 2: Saved Payees */}
      {activeTab === 'payees' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section
            aria-label="Saved payees list"
            className="lg:col-span-7 bg-white border border-neutral-200 rounded-xl p-6"
          >
            <h2 className="font-display text-lg font-semibold text-neutral-900">
              Verified Payees
            </h2>
            <p className="text-xs text-neutral-500 mt-1">
              Select a payee to initiate an immediate transfer or remove obsolete recipients
            </p>

            <div className="mt-5 divide-y divide-neutral-200">
              {state.payees.map((payee) => (
                <div
                  key={payee.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-neutral-900">
                      {payee.name}
                    </p>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      {payee.bankName} · {payee.country} · {payee.category}
                    </p>
                    <p className="text-xs font-mono text-neutral-600 mt-1">
                      {payee.accountIdentifier} · {payee.currency}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setDestType('payee');
                        setPayeeId(payee.id);
                        setActiveTab('transfer');
                      }}
                      className="px-3 py-1.5 text-xs font-medium text-white bg-[#111111] hover:bg-neutral-800 rounded-lg transition-colors whitespace-nowrap"
                    >
                      Pay
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePayee(payee.id)}
                      aria-label={`Remove payee ${payee.name}`}
                      className="p-2 text-neutral-500 hover:text-[#B91C1C] hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
              {state.payees.length === 0 && (
                <p className="py-8 text-center text-sm text-neutral-500">
                  No saved payees yet. Add a domestic or international payee on the right.
                </p>
              )}
            </div>
          </section>

          <section
            aria-label="Add new payee"
            className="lg:col-span-5 bg-white border border-neutral-200 rounded-xl p-6"
          >
            <h3 className="font-display text-base font-semibold text-neutral-900">
              Add New Payee
            </h3>
            <form onSubmit={handleAddPayeeSubmit} className="mt-4 space-y-3.5">
              <div>
                <label
                  htmlFor="payee-name"
                  className="block text-xs font-medium text-neutral-700 mb-1"
                >
                  Recipient Name
                </label>
                <input
                  id="payee-name"
                  type="text"
                  value={newPayeeName}
                  onChange={(e) => setNewPayeeName(e.target.value)}
                  placeholder="e.g. Elena Vance"
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
                />
              </div>
              <div>
                <label
                  htmlFor="payee-bank"
                  className="block text-xs font-medium text-neutral-700 mb-1"
                >
                  Bank Name
                </label>
                <input
                  id="payee-bank"
                  type="text"
                  value={newPayeeBank}
                  onChange={(e) => setNewPayeeBank(e.target.value)}
                  placeholder="e.g. HSBC UK"
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="payee-country"
                    className="block text-xs font-medium text-neutral-700 mb-1"
                  >
                    Country
                  </label>
                  <input
                    id="payee-country"
                    type="text"
                    value={newPayeeCountry}
                    onChange={(e) => setNewPayeeCountry(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="payee-currency"
                    className="block text-xs font-medium text-neutral-700 mb-1"
                  >
                    Currency
                  </label>
                  <select
                    id="payee-currency"
                    value={newPayeeCurrency}
                    onChange={(e) => setNewPayeeCurrency(e.target.value as CurrencyCode)}
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
                  >
                    <option value="GBP">GBP</option>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                    <option value="HKD">HKD</option>
                    <option value="SGD">SGD</option>
                  </select>
                </div>
              </div>
              <div>
                <label
                  htmlFor="payee-ident"
                  className="block text-xs font-medium text-neutral-700 mb-1"
                >
                  Sort Code &amp; Account / IBAN
                </label>
                <input
                  id="payee-ident"
                  type="text"
                  value={newPayeeIdent}
                  onChange={(e) => setNewPayeeIdent(e.target.value)}
                  placeholder="e.g. 40-05-30 · 55192041"
                  className="w-full px-3 py-2 text-sm font-mono border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
                />
              </div>
              <div>
                <label
                  htmlFor="payee-cat"
                  className="block text-xs font-medium text-neutral-700 mb-1"
                >
                  Routing Type
                </label>
                <select
                  id="payee-cat"
                  value={newPayeeCat}
                  onChange={(e) => setNewPayeeCat(e.target.value as Payee['category'])}
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
                >
                  <option value="Domestic">Domestic</option>
                  <option value="Global HSBC">Global HSBC</option>
                  <option value="International">International</option>
                </select>
              </div>
              {payeeError && (
                <p role="alert" className="text-xs font-medium text-[#B91C1C]">
                  {payeeError}
                </p>
              )}
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#DB0011] hover:bg-[#B8000E] rounded-lg transition-colors"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Save Payee</span>
              </button>
            </form>
          </section>
        </div>
      )}

      {/* Tab 3: Standing Orders */}
      {activeTab === 'standing_orders' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section
            aria-label="Standing orders list"
            className="lg:col-span-7 bg-white border border-neutral-200 rounded-xl p-6"
          >
            <h2 className="font-display text-lg font-semibold text-neutral-900">
              Scheduled Standing Orders
            </h2>
            <p className="text-xs text-neutral-500 mt-1">
              Manage recurring transfers and automated savings allocations
            </p>

            <div className="mt-5 divide-y divide-neutral-200">
              {state.standingOrders.map((order) => (
                <div
                  key={order.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-neutral-900">
                      {order.payeeName}
                    </p>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      {order.frequency} · Next run {order.nextRunDate} · {order.reference}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="font-mono text-sm font-semibold text-neutral-900 tabular-nums">
                      {formatCurrency(order.amount, order.currency)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onToggleStandingOrder(order.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                        order.active
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100'
                          : 'bg-neutral-100 border-neutral-200 text-neutral-600 hover:bg-neutral-200'
                      }`}
                    >
                      {order.active ? 'Active · Pause' : 'Paused · Resume'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section
            aria-label="Schedule standing order"
            className="lg:col-span-5 bg-white border border-neutral-200 rounded-xl p-6"
          >
            <h3 className="font-display text-base font-semibold text-neutral-900">
              Schedule Recurring Payment
            </h3>
            <form onSubmit={handleAddStandingOrderSubmit} className="mt-4 space-y-3.5">
              <div>
                <label
                  htmlFor="so-from"
                  className="block text-xs font-medium text-neutral-700 mb-1"
                >
                  From Account
                </label>
                <select
                  id="so-from"
                  value={soFromId}
                  onChange={(e) => setSoFromId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
                >
                  {state.accounts
                    .filter((a) => a.type !== 'credit')
                    .map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.shortName} ({acc.currency})
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="so-recipient"
                  className="block text-xs font-medium text-neutral-700 mb-1"
                >
                  Recipient Name
                </label>
                <input
                  id="so-recipient"
                  type="text"
                  value={soRecipient}
                  onChange={(e) => setSoRecipient(e.target.value)}
                  placeholder="e.g. Premier Savings Goal"
                  className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="so-amount"
                    className="block text-xs font-medium text-neutral-700 mb-1"
                  >
                    Amount
                  </label>
                  <input
                    id="so-amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={soAmount}
                    onChange={(e) => setSoAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="so-freq"
                    className="block text-xs font-medium text-neutral-700 mb-1"
                  >
                    Frequency
                  </label>
                  <select
                    id="so-freq"
                    value={soFreq}
                    onChange={(e) =>
                      setSoFreq(e.target.value as StandingOrder['frequency'])
                    }
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
                  >
                    <option value="Weekly">Weekly</option>
                    <option value="Monthly">Monthly</option>
                    <option value="Quarterly">Quarterly</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="so-date"
                    className="block text-xs font-medium text-neutral-700 mb-1"
                  >
                    First Payment Date
                  </label>
                  <input
                    id="so-date"
                    type="date"
                    value={soNextDate}
                    onChange={(e) => setSoNextDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="so-ref"
                    className="block text-xs font-medium text-neutral-700 mb-1"
                  >
                    Reference
                  </label>
                  <input
                    id="so-ref"
                    type="text"
                    value={soRef}
                    onChange={(e) => setSoRef(e.target.value)}
                    placeholder="e.g. Rent"
                    className="w-full px-3 py-2 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
                  />
                </div>
              </div>
              {soError && (
                <p role="alert" className="text-xs font-medium text-[#B91C1C]">
                  {soError}
                </p>
              )}
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#DB0011] hover:bg-[#B8000E] rounded-lg transition-colors"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Create Standing Order</span>
              </button>
            </form>
          </section>
        </div>
      )}
      {pendingTransfer && (
        <TransferProcessingModal
          amount={pendingTransfer.amount}
          currency={pendingTransfer.currency}
          recipientName={pendingTransfer.recipientName}
        />
      )}
      {isReceiptModalOpen && lastReceipt && (
        <PaymentReceiptModal
          receipt={lastReceipt}
          onClose={() => setIsReceiptModalOpen(false)}
          onViewLedger={onViewLedger}
        />
      )}
    </div>
  );
}
