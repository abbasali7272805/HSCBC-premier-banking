import { Check, Copy, Download, RotateCcw, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  filterTransactions,
  formatCurrency,
  generateStatementCsv,
  getAvailableBalance,
} from '../banking/engine';
import type { BankingState, TransactionCategory } from '../banking/types';

interface AccountsViewProps {
  state: BankingState;
  selectedAccountId: string;
  onSelectAccount: (accountId: string) => void;
}

const CATEGORIES: ('all' | TransactionCategory)[] = [
  'all',
  'Salary & Income',
  'Transfers',
  'Global FX',
  'Travel & Aviation',
  'Dining & Lifestyle',
  'Investments',
  'Utilities & Bills',
];

export function AccountsView({
  state,
  selectedAccountId,
  onSelectAccount,
}: AccountsViewProps) {
  const [direction, setDirection] = useState<'all' | 'credit' | 'debit'>('all');
  const [category, setCategory] = useState<'all' | TransactionCategory>('all');
  const [search, setSearch] = useState<string>('');
  const [copiedIban, setCopiedIban] = useState<boolean>(false);

  const selectedAccount =
    selectedAccountId === 'all'
      ? null
      : state.accounts.find((a) => a.id === selectedAccountId) ?? null;

  const filtered = useMemo(
    () =>
      filterTransactions(state.transactions, {
        accountId: selectedAccountId,
        direction,
        category,
        search,
      }),
    [state.transactions, selectedAccountId, direction, category, search]
  );

  const handleCopyIban = async (iban: string) => {
    try {
      await navigator.clipboard.writeText(iban);
      setCopiedIban(true);
      setTimeout(() => setCopiedIban(false), 2000);
    } catch {
      setCopiedIban(false);
    }
  };

  const handleExportCsv = () => {
    const targetAcc = selectedAccount ?? state.accounts[0];
    const txs =
      selectedAccount === null ? state.transactions : filtered;
    const csv = generateStatementCsv(targetAcc, txs);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hsbc-ledger-${selectedAccount ? selectedAccount.shortName.toLowerCase().replace(/\s+/g, '-') : 'all-accounts'}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleResetFilters = () => {
    setDirection('all');
    setCategory('all');
    setSearch('');
  };

  return (
    <div className="space-y-6">
      {/* Account Selector Tabs */}
      <div
        role="tablist"
        aria-label="Filter ledger by account"
        className="flex flex-wrap items-center gap-2 border-b border-neutral-200 pb-3"
      >
        <button
          type="button"
          role="tab"
          aria-selected={selectedAccountId === 'all'}
          onClick={() => onSelectAccount('all')}
          className={`px-3.5 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#DB0011] ${
            selectedAccountId === 'all'
              ? 'bg-[#111111] text-white'
              : 'bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-100'
          }`}
        >
          All Accounts
        </button>
        {state.accounts.map((acc) => {
          const isSelected = selectedAccountId === acc.id;
          return (
            <button
              key={acc.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => onSelectAccount(acc.id)}
              className={`px-3.5 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#DB0011] ${
                isSelected
                  ? 'bg-[#111111] text-white'
                  : 'bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-100'
              }`}
            >
              {acc.shortName} · {acc.accountNumberMasked}
            </button>
          );
        })}
      </div>

      {/* Selected Account Details Strip */}
      {selectedAccount && (
        <section
          aria-label="Selected account details"
          className="bg-white border border-neutral-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
        >
          <div>
            <p className="text-xs text-neutral-500">
              {selectedAccount.sortCodeOrSwift} · Status: {selectedAccount.status}
            </p>
            <h2 className="mt-1 font-display text-xl font-bold text-neutral-900">
              {selectedAccount.name}
            </h2>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-neutral-600">
              <span className="font-mono">{selectedAccount.iban}</span>
              <button
                type="button"
                onClick={() => handleCopyIban(selectedAccount.iban)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 font-medium text-neutral-800 bg-neutral-100 hover:bg-neutral-200 rounded transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#DB0011]"
              >
                {copiedIban ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy IBAN</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-8">
            <div>
              <p className="text-xs text-neutral-500">Current Balance</p>
              <p className="mt-1 font-mono text-2xl font-bold text-neutral-900 tabular-nums">
                {formatCurrency(selectedAccount.balance, selectedAccount.currency)}
              </p>
            </div>
            <div>
              <p className="text-xs text-neutral-500">
                {selectedAccount.type === 'credit' ? 'Available Credit' : 'Available Balance'}
              </p>
              <p className="mt-1 font-mono text-lg font-semibold text-neutral-700 tabular-nums">
                {formatCurrency(
                  getAvailableBalance(selectedAccount),
                  selectedAccount.currency
                )}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Filter Toolbar & Ledger Table */}
      <section
        aria-label="Transaction ledger"
        className="bg-white border border-neutral-200 rounded-xl p-6 space-y-5"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 flex-1">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search
                className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <label htmlFor="ledger-search" className="sr-only">
                Search transactions by merchant or reference
              </label>
              <input
                id="ledger-search"
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search merchant, reference, or location..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
              />
            </div>

            {/* Direction Segmented Control */}
            <div
              role="group"
              aria-label="Filter by transaction direction"
              className="inline-flex items-center p-1 bg-neutral-100 rounded-lg"
            >
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'credit', label: 'Inflows' },
                  { id: 'debit', label: 'Outflows' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDirection(opt.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#DB0011] ${
                    direction === opt.id
                      ? 'bg-white text-neutral-900 shadow-xs'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Category Select */}
            <div>
              <label htmlFor="ledger-category" className="sr-only">
                Filter by category
              </label>
              <select
                id="ledger-category"
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as 'all' | TransactionCategory)
                }
                className="px-3 py-2 text-xs font-medium bg-white border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat === 'all' ? 'All Categories' : cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-neutral-800 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#DB0011]"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>

        <div className="flex items-center justify-between text-xs text-neutral-500">
          <span data-testid="ledger-count">
            Showing {filtered.length} {filtered.length === 1 ? 'transaction' : 'transactions'}
          </span>
          {(search || direction !== 'all' || category !== 'all') && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#DB0011] hover:underline whitespace-nowrap"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Clear filters</span>
            </button>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="py-12 text-center border border-dashed border-neutral-300 rounded-lg">
            <p className="text-sm font-medium text-neutral-900">
              No transactions match your current filters
            </p>
            <p className="mt-1 text-xs text-neutral-500">
              Try clearing your search query or switching to All Accounts.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#111111] hover:bg-neutral-800 rounded-lg transition-colors"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 text-xs font-medium text-neutral-500">
                  <th className="py-3 pr-4">Date</th>
                  <th className="py-3 pr-4">Merchant &amp; Reference</th>
                  <th className="py-3 pr-4">Account</th>
                  <th className="py-3 pr-4">Category</th>
                  <th className="py-3 pr-4">Status</th>
                  <th className="py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 text-sm">
                {filtered.map((tx) => {
                  const acc = state.accounts.find((a) => a.id === tx.accountId);
                  return (
                    <tr key={tx.id} className="hover:bg-neutral-50 transition-colors">
                      <td className="py-3.5 pr-4 font-mono text-xs text-neutral-600 tabular-nums whitespace-nowrap">
                        {tx.date}
                      </td>
                      <td className="py-3.5 pr-4">
                        <p className="font-medium text-neutral-900">{tx.merchant}</p>
                        <p className="text-xs text-neutral-500">
                          {tx.reference}
                          {tx.location ? ` · ${tx.location}` : ''}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-neutral-600 whitespace-nowrap">
                        {acc?.shortName ?? tx.accountId}
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-neutral-600 whitespace-nowrap">
                        {tx.category}
                      </td>
                      <td className="py-3.5 pr-4 text-xs text-neutral-600 whitespace-nowrap">
                        {tx.status}
                      </td>
                      <td
                        className={`py-3.5 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                          tx.direction === 'credit'
                            ? 'text-emerald-700'
                            : 'text-neutral-900'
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
        )}
      </section>
    </div>
  );
}
