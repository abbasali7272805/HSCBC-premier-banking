import { ArrowRight, ArrowUpRight, CheckCircle2, ChevronRight } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  calculateTotalLiquidityGbp,
  convertCurrency,
  formatCurrency,
  getAvailableBalance,
  validateTransfer,
} from '../banking/engine';
import { MONTHLY_CASHFLOW_SERIES } from '../banking/seed';
import type { Account, BankingState, TransferInput } from '../banking/types';
import canaryWharfImg from '../assets/images/wealth_canary_wharf_1796576124039.jpg';
import type { NavSection } from './Sidebar';

interface OverviewViewProps {
  state: BankingState;
  onSelectAccount: (accountId: string) => void;
  onNavigate: (section: NavSection) => void;
  onExecuteTransfer: (input: TransferInput) => void;
}

export function OverviewView({
  state,
  onSelectAccount,
  onNavigate,
  onExecuteTransfer,
}: OverviewViewProps) {
  const liquidity = calculateTotalLiquidityGbp(state.accounts, state.fxRatesPerGbp);
  const recentTransactions = state.transactions.slice(0, 6);

  // Quick Transfer form state
  const [fromId, setFromId] = useState<string>(state.accounts[0]?.id ?? '');
  const [toPayeeId, setToPayeeId] = useState<string>(state.payees[0]?.id ?? '');
  const [amountStr, setAmountStr] = useState<string>('');
  const [reference, setReference] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState<string>('');
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);

  const maxSeriesVal = Math.max(
    ...MONTHLY_CASHFLOW_SERIES.flatMap((m) => [m.inflows, m.outflows])
  );

  const handleQuickTransfer = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const parsedAmount = Number.parseFloat(amountStr);
    const input: TransferInput = {
      fromAccountId: fromId,
      destinationType: 'payee',
      payeeId: toPayeeId,
      amount: parsedAmount,
      reference,
    };

    const check = validateTransfer(state, input);
    if (!check.valid) {
      setErrorMsg(check.error);
      return;
    }

    onExecuteTransfer(input);
    const payeeName = state.payees.find((p) => p.id === toPayeeId)?.name ?? 'recipient';
    const srcAcc = state.accounts.find((a) => a.id === fromId);
    setSuccessMsg(
      `Sent ${formatCurrency(parsedAmount, srcAcc?.currency ?? 'GBP')} to ${payeeName}.`
    );
    setAmountStr('');
    setReference('');
  };

  const renderAccountBalanceNote = (account: Account) => {
    if (account.type === 'credit') {
      const available = getAvailableBalance(account);
      return `Available credit ${formatCurrency(available, account.currency)}`;
    }
    if (account.interestRate) {
      return `${account.interestRate} · Instant access`;
    }
    if (account.currency !== 'GBP') {
      const gbpEq = convertCurrency(
        account.balance,
        account.currency,
        'GBP',
        state.fxRatesPerGbp
      );
      return `Approx. ${formatCurrency(gbpEq, 'GBP')} equivalent`;
    }
    return account.sortCodeOrSwift;
  };

  return (
    <div className="space-y-8">
      {/* Portfolio Net Liquidity Summary Strip */}
      <section
        aria-label="Portfolio liquidity summary"
        className="bg-white border border-neutral-200 rounded-xl p-6 lg:p-7"
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-neutral-200">
          <div>
            <p className="text-xs font-medium text-neutral-500">
              Total Consolidated Net Position · GBP Equivalent
            </p>
            <h2
              data-testid="net-liquidity-value"
              className="mt-1.5 font-display text-3xl sm:text-4xl font-bold tracking-tight text-neutral-900 tabular-nums"
            >
              {formatCurrency(liquidity.netLiquidityGbp, 'GBP')}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-8">
            <div>
              <p className="text-xs text-neutral-500">Total Cash &amp; Savings</p>
              <p className="mt-1 font-mono text-base font-semibold text-neutral-900 tabular-nums">
                {formatCurrency(liquidity.totalAssetsGbp, 'GBP')}
              </p>
            </div>
            <div>
              <p className="text-xs text-neutral-500">Card Liabilities</p>
              <p className="mt-1 font-mono text-base font-semibold text-neutral-900 tabular-nums">
                {formatCurrency(liquidity.totalLiabilitiesGbp, 'GBP')}
              </p>
            </div>
            <div>
              <p className="text-xs text-neutral-500">Multi-Currency Wallets</p>
              <p className="mt-1 font-mono text-base font-semibold text-neutral-900 tabular-nums">
                5 Currencies
              </p>
            </div>
          </div>
        </div>

        {/* 4-Account Grid */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {state.accounts.map((acc) => (
            <button
              key={acc.id}
              type="button"
              onClick={() => onSelectAccount(acc.id)}
              className="group text-left bg-[#F7F7F7] hover:bg-white border border-neutral-200 hover:border-neutral-400 rounded-lg p-4 transition-colors focus-visible:outline-2 focus-visible:outline-[#DB0011]"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-medium text-neutral-500">
                  {acc.shortName} · {acc.accountNumberMasked}
                </span>
                <ChevronRight
                  className="w-4 h-4 text-neutral-400 group-hover:text-[#DB0011] transition-colors shrink-0"
                  aria-hidden="true"
                />
              </div>
              <p
                data-testid={`account-balance-${acc.id}`}
                className="mt-3 font-mono text-xl font-semibold text-neutral-900 tabular-nums"
              >
                {formatCurrency(acc.balance, acc.currency)}
              </p>
              <p className="mt-1.5 text-xs text-neutral-600 truncate">
                {renderAccountBalanceNote(acc)}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Balanced 2-Column Middle Grid: Cashflow Chart & Quick Pay / Premier Wealth */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Cashflow & Premier Canary Wharf Insight */}
        <section
          aria-label="Monthly cashflow and global wealth overview"
          className="lg:col-span-7 bg-white border border-neutral-200 rounded-xl p-6 flex flex-col justify-between"
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-semibold text-neutral-900">
                  6-Month Cashflow Summary
                </h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Consolidated GBP inflows and outflows across Premier accounts
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs text-neutral-600">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-[#111111] rounded-xs inline-block" aria-hidden="true" />
                  Inflows
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 bg-[#DB0011] rounded-xs inline-block" aria-hidden="true" />
                  Outflows
                </span>
              </div>
            </div>

            {/* Grouped Vertical Bar Chart */}
            <div className="mt-6 grid grid-cols-6 gap-3 items-end h-44 pt-4 border-b border-neutral-200 pb-2">
              {MONTHLY_CASHFLOW_SERIES.map((item) => {
                const inPct = Math.round((item.inflows / maxSeriesVal) * 100);
                const outPct = Math.round((item.outflows / maxSeriesVal) * 100);
                const isHovered = hoveredMonth === item.month;
                return (
                  <button
                    key={item.month}
                    type="button"
                    onMouseEnter={() => setHoveredMonth(item.month)}
                    onMouseLeave={() => setHoveredMonth(null)}
                    onFocus={() => setHoveredMonth(item.month)}
                    onBlur={() => setHoveredMonth(null)}
                    aria-label={`${item.month}: Inflows ${formatCurrency(
                      item.inflows,
                      'GBP'
                    )}, Outflows ${formatCurrency(item.outflows, 'GBP')}`}
                    className="h-full flex flex-col justify-end items-center gap-2 group focus-visible:outline-2 focus-visible:outline-[#DB0011] rounded"
                  >
                    <div className="w-full flex-1 flex items-end justify-center gap-1.5">
                      <div
                        style={{ height: `${inPct}%` }}
                        className={`w-3.5 sm:w-4 rounded-t transition-opacity ${
                          isHovered ? 'bg-[#111111]' : 'bg-[#222222]/85'
                        }`}
                      />
                      <div
                        style={{ height: `${outPct}%` }}
                        className={`w-3.5 sm:w-4 rounded-t transition-opacity ${
                          isHovered ? 'bg-[#DB0011]' : 'bg-[#DB0011]/80'
                        }`}
                      />
                    </div>
                    <span className="text-xs font-medium text-neutral-600">
                      {item.month}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Interactive Readout Row */}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-600 tabular-nums">
              {hoveredMonth ? (
                (() => {
                  const found = MONTHLY_CASHFLOW_SERIES.find(
                    (m) => m.month === hoveredMonth
                  )!;
                  return (
                    <>
                      <span className="font-medium text-neutral-900">
                        {found.month} 2026 Breakdown
                      </span>
                      <span>
                        Inflows {formatCurrency(found.inflows, 'GBP')} · Outflows{' '}
                        {formatCurrency(found.outflows, 'GBP')} · Net{' '}
                        {formatCurrency(found.inflows - found.outflows, 'GBP', {
                          signed: true,
                        })}
                      </span>
                    </>
                  );
                })()
              ) : (
                <>
                  <span>December MTD Net Surplus</span>
                  <span className="font-mono font-medium text-emerald-700">
                    +{formatCurrency(11762 - 3305, 'GBP')}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Canary Wharf Global Hub Editorial Strip */}
          <div className="mt-6 relative rounded-lg overflow-hidden h-36 border border-neutral-200 bg-neutral-900">
            <img
              src={canaryWharfImg}
              alt="HSBC Canary Wharf London Global Headquarters"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-4 flex items-end justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-neutral-300">
                  HSBC Global FX &amp; Multi-Currency Desk
                </p>
                <p className="text-sm font-semibold text-white mt-0.5">
                  Zero-fee instant conversions across GBP, USD, EUR, HKD &amp; SGD
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('global_fx')}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white text-neutral-900 hover:bg-neutral-100 rounded transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-white"
              >
                <span>Open FX Desk</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        {/* Quick Payment Card */}
        <section
          aria-label="Quick payment"
          className="lg:col-span-5 bg-white border border-neutral-200 rounded-xl p-6 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-semibold text-neutral-900">
                  Quick Payment
                </h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Send to a verified domestic or global payee
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('transfers')}
                className="text-xs font-medium text-[#DB0011] hover:underline whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#DB0011]"
              >
                Full Transfer Desk
              </button>
            </div>

            <form onSubmit={handleQuickTransfer} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="quick-from-account"
                  className="block text-xs font-medium text-neutral-700 mb-1.5"
                >
                  From Account
                </label>
                <select
                  id="quick-from-account"
                  value={fromId}
                  onChange={(e) => setFromId(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
                >
                  {state.accounts
                    .filter((a) => a.type !== 'credit')
                    .map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.shortName} · {acc.accountNumberMasked} ·{' '}
                        {formatCurrency(acc.balance, acc.currency)}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="quick-payee"
                  className="block text-xs font-medium text-neutral-700 mb-1.5"
                >
                  Payee
                </label>
                <select
                  id="quick-payee"
                  value={toPayeeId}
                  onChange={(e) => setToPayeeId(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
                >
                  {state.payees.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} · {p.bankName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="quick-amount"
                    className="block text-xs font-medium text-neutral-700 mb-1.5"
                  >
                    Amount ({state.accounts.find((a) => a.id === fromId)?.currency ?? 'GBP'})
                  </label>
                  <input
                    id="quick-amount"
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
                    htmlFor="quick-reference"
                    className="block text-xs font-medium text-neutral-700 mb-1.5"
                  >
                    Reference
                  </label>
                  <input
                    id="quick-reference"
                    type="text"
                    placeholder="e.g. Invoice 402"
                    value={reference}
                    onChange={(e) => setReference(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
                  />
                </div>
              </div>

              {errorMsg && (
                <p
                  role="alert"
                  className="text-xs font-medium text-[#B91C1C] bg-red-50 border border-red-200 rounded-lg px-3 py-2"
                >
                  {errorMsg}
                </p>
              )}

              {successMsg && (
                <p
                  role="status"
                  className="flex items-center gap-2 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{successMsg}</span>
                </p>
              )}

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#DB0011] hover:bg-[#B8000E] rounded-lg transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#111111]"
              >
                <span>Send Payment</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </form>
          </div>

          <p className="mt-4 pt-3 border-t border-neutral-200 text-xs text-neutral-500">
            Faster Payments &amp; HSBC Global Transfers settle immediately with zero Premier wire fee.
          </p>
        </section>
      </div>

      {/* Recent Transactions Table */}
      <section
        aria-label="Recent transactions"
        className="bg-white border border-neutral-200 rounded-xl p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-neutral-200">
          <div>
            <h3 className="font-display text-lg font-semibold text-neutral-900">
              Recent Activity
            </h3>
            <p className="text-xs text-neutral-500 mt-0.5">
              Latest settled and pending transactions across your accounts
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('accounts')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#DB0011] hover:underline whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#DB0011]"
          >
            <span>View Full Ledger</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 text-xs font-medium text-neutral-500">
                <th className="py-3 pr-4">Date</th>
                <th className="py-3 pr-4">Merchant &amp; Reference</th>
                <th className="py-3 pr-4">Account</th>
                <th className="py-3 pr-4">Category</th>
                <th className="py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 text-sm">
              {recentTransactions.map((tx) => {
                const account = state.accounts.find((a) => a.id === tx.accountId);
                return (
                  <tr key={tx.id} className="hover:bg-neutral-50 transition-colors">
                    <td className="py-3 pr-4 font-mono text-xs text-neutral-600 tabular-nums whitespace-nowrap">
                      {tx.date}
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-neutral-900">{tx.merchant}</p>
                      <p className="text-xs text-neutral-500">
                        {tx.reference} · {tx.status}
                      </p>
                    </td>
                    <td className="py-3 pr-4 text-xs text-neutral-600 whitespace-nowrap">
                      {account?.shortName ?? tx.accountId}
                    </td>
                    <td className="py-3 pr-4 text-xs text-neutral-600 whitespace-nowrap">
                      {tx.category}
                    </td>
                    <td
                      className={`py-3 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                        tx.direction === 'credit' ? 'text-emerald-700' : 'text-neutral-900'
                      }`}
                    >
                      {formatCurrency(
                        tx.direction === 'credit' ? tx.amount : -tx.amount,
                        tx.currency,
                        { signed: true }
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
