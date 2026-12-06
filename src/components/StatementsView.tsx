import { Download, Eye, FileText, X } from 'lucide-react';
import { useState } from 'react';
import { formatCurrency, generateStatementCsv } from '../banking/engine';
import { STATEMENT_RECORDS } from '../banking/seed';
import type { BankingState, StatementRecord } from '../banking/types';

interface StatementsViewProps {
  state: BankingState;
}

export function StatementsView({ state }: StatementsViewProps) {
  const [selectedYear, setSelectedYear] = useState<'all' | '2026' | '2025'>('all');
  const [selectedAccountId, setSelectedAccountId] = useState<string>('all');
  const [previewStmt, setPreviewStmt] = useState<StatementRecord | null>(null);

  const records = STATEMENT_RECORDS.filter((rec) => {
    if (selectedYear !== 'all' && String(rec.year) !== selectedYear) return false;
    if (selectedAccountId !== 'all' && rec.accountId !== selectedAccountId)
      return false;
    return true;
  });

  const handleDownloadStatement = (stmt: StatementRecord) => {
    const account =
      state.accounts.find((a) => a.id === stmt.accountId) ?? state.accounts[0];
    const csv = generateStatementCsv(account, state.transactions);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hsbc-statement-${stmt.periodLabel.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <section
        aria-label="Official e-Statements and tax certificates"
        className="bg-white border border-neutral-200 rounded-xl p-6 space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-200">
          <div>
            <h2 className="font-display text-lg font-semibold text-neutral-900">
              e-Statements &amp; Interest Certificates
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Download verified monthly account statements and annual tax summaries
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="stmt-account-filter" className="sr-only">
              Filter statements by account
            </label>
            <select
              id="stmt-account-filter"
              value={selectedAccountId}
              onChange={(e) => setSelectedAccountId(e.target.value)}
              className="px-3 py-2 text-xs font-medium bg-white border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
            >
              <option value="all">All Accounts</option>
              {state.accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.shortName}
                </option>
              ))}
            </select>

            <div
              role="group"
              aria-label="Filter statements by year"
              className="inline-flex items-center p-1 bg-neutral-100 rounded-lg"
            >
              {(['all', '2026', '2025'] as const).map((yr) => (
                <button
                  key={yr}
                  type="button"
                  onClick={() => setSelectedYear(yr)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    selectedYear === yr
                      ? 'bg-white text-neutral-900 shadow-xs'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  {yr === 'all' ? 'All Years' : yr}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 text-xs font-medium text-neutral-500">
                <th className="py-3 pr-4">Statement Period</th>
                <th className="py-3 pr-4">Account</th>
                <th className="py-3 pr-4">Issue Date</th>
                <th className="py-3 pr-4 text-right">Opening Balance</th>
                <th className="py-3 pr-4 text-right">Closing Balance</th>
                <th className="py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 text-sm">
              {records.map((stmt) => (
                <tr key={stmt.id} className="hover:bg-neutral-50">
                  <td className="py-3.5 pr-4 font-medium text-neutral-900">
                    <span className="inline-flex items-center gap-2">
                      <FileText className="w-4 h-4 text-[#DB0011]" aria-hidden="true" />
                      <span>{stmt.periodLabel}</span>
                    </span>
                  </td>
                  <td className="py-3.5 pr-4 text-xs text-neutral-600">
                    {stmt.accountName}
                  </td>
                  <td className="py-3.5 pr-4 font-mono text-xs text-neutral-600 tabular-nums">
                    {stmt.issueDate}
                  </td>
                  <td className="py-3.5 pr-4 text-right font-mono text-xs text-neutral-700 tabular-nums">
                    {formatCurrency(stmt.openingBalance, stmt.currency)}
                  </td>
                  <td className="py-3.5 pr-4 text-right font-mono text-xs font-semibold text-neutral-900 tabular-nums">
                    {formatCurrency(stmt.closingBalance, stmt.currency)}
                  </td>
                  <td className="py-3.5 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setPreviewStmt(stmt)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors"
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Preview</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadStatement(stmt)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#111111] hover:bg-neutral-800 rounded-lg transition-colors"
                      >
                        <Download className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Download CSV</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Inline Statement Preview Panel */}
      {previewStmt && (
        <section
          aria-label="Statement preview"
          className="bg-white border border-neutral-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-neutral-200">
            <div>
              <p className="text-xs text-neutral-500">
                Official Statement Summary · {previewStmt.issueDate}
              </p>
              <h3 className="font-display text-lg font-bold text-neutral-900 mt-0.5">
                {previewStmt.accountName} — {previewStmt.periodLabel}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setPreviewStmt(null)}
              aria-label="Close statement preview"
              className="p-2 text-neutral-500 hover:text-neutral-900 rounded-lg hover:bg-neutral-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
            <div className="p-4 bg-[#F7F7F7] rounded-lg">
              <p className="text-xs text-neutral-500">Opening Balance</p>
              <p className="mt-1 font-mono font-semibold text-neutral-900 tabular-nums">
                {formatCurrency(previewStmt.openingBalance, previewStmt.currency)}
              </p>
            </div>
            <div className="p-4 bg-[#F7F7F7] rounded-lg">
              <p className="text-xs text-neutral-500">Closing Balance</p>
              <p className="mt-1 font-mono font-semibold text-neutral-900 tabular-nums">
                {formatCurrency(previewStmt.closingBalance, previewStmt.currency)}
              </p>
            </div>
            <div className="p-4 bg-[#F7F7F7] rounded-lg">
              <p className="text-xs text-neutral-500">Net Period Change</p>
              <p className="mt-1 font-mono font-semibold text-emerald-700 tabular-nums">
                {formatCurrency(
                  previewStmt.closingBalance - previewStmt.openingBalance,
                  previewStmt.currency,
                  { signed: true }
                )}
              </p>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
