import { ArrowLeftRight, CheckCircle2, RefreshCw } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  convertCurrency,
  formatCurrency,
  getFxRate,
  validateFxSwap,
} from '../banking/engine';
import type { BankingState, CurrencyCode, FxSwapInput } from '../banking/types';

interface GlobalFxViewProps {
  state: BankingState;
  onExecuteFxSwap: (input: FxSwapInput) => void;
}

const CURRENCIES: CurrencyCode[] = ['GBP', 'USD', 'EUR', 'HKD', 'SGD'];

export function GlobalFxView({ state, onExecuteFxSwap }: GlobalFxViewProps) {
  const [fromCurrency, setFromCurrency] = useState<CurrencyCode>('GBP');
  const [toCurrency, setToCurrency] = useState<CurrencyCode>('USD');
  const [amountStr, setAmountStr] = useState<string>('1000');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState<string>('');

  const parsedAmount = Number.parseFloat(amountStr) || 0;
  const spotRate = getFxRate(fromCurrency, toCurrency, state.fxRatesPerGbp);
  const convertedPreview =
    parsedAmount > 0 && fromCurrency !== toCurrency
      ? convertCurrency(parsedAmount, fromCurrency, toCurrency, state.fxRatesPerGbp)
      : 0;

  const handleSwapPair = () => {
    setFromCurrency(toCurrency);
    setToCurrency(fromCurrency);
    setErrorMsg('');
    setSuccessMsg('');
  };

  const handleConvert = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const input: FxSwapInput = {
      fromCurrency,
      toCurrency,
      amount: Number.parseFloat(amountStr),
    };

    const check = validateFxSwap(state, input);
    if (!check.valid) {
      setErrorMsg(check.error);
      return;
    }

    onExecuteFxSwap(input);
    const outAmt = convertCurrency(
      input.amount,
      fromCurrency,
      toCurrency,
      state.fxRatesPerGbp
    );
    setSuccessMsg(
      `Converted ${formatCurrency(input.amount, fromCurrency)} to ${formatCurrency(
        outAmt,
        toCurrency
      )} at ${spotRate}.`
    );
  };

  return (
    <div className="space-y-6">
      {/* Multi-Currency Wallet Grid */}
      <section
        aria-label="Global Money currency wallets"
        className="bg-white border border-neutral-200 rounded-xl p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-neutral-200">
          <div>
            <h2 className="font-display text-lg font-semibold text-neutral-900">
              Global Money Multi-Currency Wallets
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              Hold, convert, and spend in five major currencies with Premier interbank pricing
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {state.wallets.map((w) => {
            const gbpVal = convertCurrency(
              w.balance,
              w.currency,
              'GBP',
              state.fxRatesPerGbp
            );
            return (
              <div
                key={w.currency}
                data-testid={`wallet-${w.currency}`}
                className="bg-[#F7F7F7] border border-neutral-200 rounded-lg p-4"
              >
                <p className="text-xs font-semibold text-neutral-900">
                  {w.currency}
                </p>
                <p className="text-[11px] text-neutral-500 truncate mt-0.5">
                  {w.label}
                </p>
                <p className="mt-3 font-mono text-xl font-bold text-neutral-900 tabular-nums">
                  {formatCurrency(w.balance, w.currency)}
                </p>
                <p className="mt-1 text-xs text-neutral-500 tabular-nums">
                  ≈ {formatCurrency(gbpVal, 'GBP')}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* FX Converter & Cross-Rate Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section
          aria-label="Instant currency conversion desk"
          className="lg:col-span-5 bg-white border border-neutral-200 rounded-xl p-6 flex flex-col justify-between"
        >
          <div>
            <h3 className="font-display text-base font-semibold text-neutral-900">
              Instant FX Conversion
            </h3>
            <p className="text-xs text-neutral-500 mt-0.5">
              Swap funds immediately between your multi-currency wallets
            </p>

            <form onSubmit={handleConvert} className="mt-5 space-y-4">
              <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
                <div>
                  <label
                    htmlFor="fx-from"
                    className="block text-xs font-medium text-neutral-700 mb-1.5"
                  >
                    Sell Currency
                  </label>
                  <select
                    id="fx-from"
                    value={fromCurrency}
                    onChange={(e) => setFromCurrency(e.target.value as CurrencyCode)}
                    className="w-full px-3 py-2.5 text-sm font-medium bg-white border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleSwapPair}
                  aria-label="Swap source and target currencies"
                  className="p-2.5 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-lg transition-colors mb-0.5"
                >
                  <RefreshCw className="w-4 h-4" aria-hidden="true" />
                </button>

                <div>
                  <label
                    htmlFor="fx-to"
                    className="block text-xs font-medium text-neutral-700 mb-1.5"
                  >
                    Buy Currency
                  </label>
                  <select
                    id="fx-to"
                    value={toCurrency}
                    onChange={(e) => setToCurrency(e.target.value as CurrencyCode)}
                    className="w-full px-3 py-2.5 text-sm font-medium bg-white border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="fx-amount"
                  className="block text-xs font-medium text-neutral-700 mb-1.5"
                >
                  Amount to Convert ({fromCurrency})
                </label>
                <input
                  id="fx-amount"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={amountStr}
                  onChange={(e) => setAmountStr(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm font-mono tabular-nums bg-white border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
                />
              </div>

              <div className="p-4 bg-[#F7F7F7] border border-neutral-200 rounded-lg space-y-1.5">
                <div className="flex justify-between text-xs text-neutral-600">
                  <span>Premier Spot Rate</span>
                  <span className="font-mono font-semibold text-neutral-900 tabular-nums">
                    1 {fromCurrency} = {spotRate} {toCurrency}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-semibold text-neutral-900 pt-1 border-t border-neutral-200">
                  <span>You Receive</span>
                  <span
                    data-testid="fx-preview-output"
                    className="font-mono text-[#DB0011] tabular-nums"
                  >
                    {formatCurrency(convertedPreview, toCurrency)}
                  </span>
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
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#DB0011] hover:bg-[#B8000E] rounded-lg transition-colors"
              >
                <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
                <span>Execute FX Conversion</span>
              </button>
            </form>
          </div>
        </section>

        {/* Cross-Rate Reference Matrix */}
        <section
          aria-label="Live reference exchange rates"
          className="lg:col-span-7 bg-white border border-neutral-200 rounded-xl p-6 flex flex-col justify-between"
        >
          <div>
            <h3 className="font-display text-base font-semibold text-neutral-900">
              Premier Cross-Rate Matrix
            </h3>
            <p className="text-xs text-neutral-500 mt-0.5">
              1 unit of row currency expressed in column currency
            </p>

            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-neutral-200 text-xs font-medium text-neutral-500">
                    <th className="py-2.5 pr-4">Base</th>
                    {CURRENCIES.map((col) => (
                      <th key={col} className="py-2.5 px-3 text-right font-mono">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 text-sm">
                  {CURRENCIES.map((row) => (
                    <tr key={row} className="hover:bg-neutral-50">
                      <td className="py-3.5 pr-4 font-mono font-semibold text-neutral-900">
                        {row}
                      </td>
                      {CURRENCIES.map((col) => (
                        <td
                          key={col}
                          className={`py-3.5 px-3 text-right font-mono text-xs tabular-nums ${
                            row === col ? 'text-neutral-400' : 'text-neutral-800'
                          }`}
                        >
                          {row === col
                            ? '1.0000'
                            : getFxRate(row, col, state.fxRatesPerGbp).toFixed(4)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <p className="mt-6 pt-4 border-t border-neutral-200 text-xs text-neutral-500">
            HSBC Premier clients enjoy zero FX conversion commissions on Global Money wallets up to £50,000 per month.
          </p>
        </section>
      </div>
    </div>
  );
}
