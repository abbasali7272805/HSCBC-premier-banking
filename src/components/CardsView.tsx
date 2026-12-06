import { Eye, EyeOff, Lock, Unlock, Wifi } from 'lucide-react';
import { useState } from 'react';
import { formatCurrency } from '../banking/engine';
import type { BankingState, CardItem } from '../banking/types';
import { HsbcMark } from './HsbcMark';

interface CardsViewProps {
  state: BankingState;
  onToggleFreeze: (cardId: string) => void;
  onUpdateCardControls: (
    cardId: string,
    updates: Partial<
      Pick<
        CardItem,
        'contactlessEnabled' | 'onlinePaymentsEnabled' | 'internationalEnabled' | 'monthlyLimit'
      >
    >
  ) => void;
}

export function CardsView({
  state,
  onToggleFreeze,
  onUpdateCardControls,
}: CardsViewProps) {
  const [selectedCardId, setSelectedCardId] = useState<string>(
    state.cards[0]?.id ?? ''
  );
  const [revealSecrets, setRevealSecrets] = useState<boolean>(false);

  const selectedCard =
    state.cards.find((c) => c.id === selectedCardId) ?? state.cards[0];

  if (!selectedCard) return null;

  const spendPct = Math.min(
    100,
    Math.round((selectedCard.monthlySpent / selectedCard.monthlyLimit) * 100)
  );

  const maskedNumber = `••••  ••••  ••••  ${selectedCard.last4}`;

  return (
    <div className="space-y-6">
      {/* Card Selector Tabs */}
      <div
        role="tablist"
        aria-label="Select HSBC payment card"
        className="flex flex-wrap items-center gap-2"
      >
        {state.cards.map((card) => (
          <button
            key={card.id}
            type="button"
            role="tab"
            aria-selected={card.id === selectedCard.id}
            onClick={() => {
              setSelectedCardId(card.id);
              setRevealSecrets(false);
            }}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#DB0011] ${
              card.id === selectedCard.id
                ? 'bg-[#111111] text-white'
                : 'bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-100'
            }`}
          >
            {card.name} · •••• {card.last4}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Visual Card & Quick Actions */}
        <section
          aria-label="Card preview and security actions"
          className="lg:col-span-5 bg-white border border-neutral-200 rounded-xl p-6 space-y-6"
        >
          {/* Realistic Premier Card Surface */}
          <div
            data-testid="visual-card-surface"
            className={`relative rounded-xl p-6 text-white overflow-hidden transition-opacity border ${
              selectedCard.tier === 'World Elite Credit'
                ? 'bg-gradient-to-br from-[#141414] via-[#262626] to-[#111111] border-neutral-800'
                : 'bg-gradient-to-br from-[#1F242D] via-[#15181E] to-[#0D0F13] border-neutral-800'
            } ${selectedCard.frozen ? 'opacity-75' : 'opacity-100'}`}
          >
            {/* Geometric HSBC Lion-inspired diagonal lines */}
            <div
              className="absolute -right-8 -top-8 w-44 h-44 rounded-full border border-white/10 pointer-events-none"
              aria-hidden="true"
            />
            <div
              className="absolute -right-2 -top-2 w-28 h-28 rounded-full border border-[#DB0011]/30 pointer-events-none"
              aria-hidden="true"
            />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <HsbcMark size={28} />
                <span className="font-display text-sm font-bold tracking-wide">
                  HSBC {selectedCard.tier}
                </span>
              </div>
              <Wifi className="w-5 h-5 text-neutral-400 rotate-90" aria-hidden="true" />
            </div>

            <div className="mt-8">
              <p className="text-[11px] uppercase tracking-widest text-neutral-400">
                Card Number
              </p>
              <p
                data-testid="card-number-display"
                className="mt-1 font-mono text-lg sm:text-xl tracking-wider tabular-nums"
              >
                {revealSecrets ? selectedCard.fullNumber : maskedNumber}
              </p>
            </div>

            <div className="mt-6 flex items-end justify-between gap-4">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-neutral-400">
                  Cardholder
                </p>
                <p className="text-xs font-medium tracking-wide mt-0.5">
                  {selectedCard.holderName}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-neutral-400">
                  Expires
                </p>
                <p className="font-mono text-xs mt-0.5 tabular-nums">
                  {selectedCard.expiry}
                </p>
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wider text-neutral-400">
                  CVV
                </p>
                <p
                  data-testid="card-cvv-display"
                  className="font-mono text-xs mt-0.5 tabular-nums"
                >
                  {revealSecrets ? selectedCard.cvv : '•••'}
                </p>
              </div>
              <span className="font-display text-sm font-bold tracking-tight text-neutral-200">
                {selectedCard.network}
              </span>
            </div>

            {selectedCard.frozen && (
              <div className="mt-4 pt-3 border-t border-white/15 flex items-center gap-2 text-xs font-semibold text-amber-300">
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Card Frozen — New purchases temporarily blocked</span>
              </div>
            )}
          </div>

          {/* Primary Card Actions */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onToggleFreeze(selectedCard.id)}
              className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#DB0011] ${
                selectedCard.frozen
                  ? 'bg-[#DB0011] text-white hover:bg-[#B8000E]'
                  : 'bg-[#111111] text-white hover:bg-neutral-800'
              }`}
            >
              {selectedCard.frozen ? (
                <>
                  <Unlock className="w-4 h-4" aria-hidden="true" />
                  <span>Unfreeze Card</span>
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4" aria-hidden="true" />
                  <span>Freeze Card</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setRevealSecrets((v) => !v)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-neutral-800 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#DB0011]"
            >
              {revealSecrets ? (
                <>
                  <EyeOff className="w-4 h-4" aria-hidden="true" />
                  <span>Hide Details</span>
                </>
              ) : (
                <>
                  <Eye className="w-4 h-4" aria-hidden="true" />
                  <span>Show Details</span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* Spending Limits & Channel Controls */}
        <section
          aria-label="Spending limits and security controls"
          className="lg:col-span-7 bg-white border border-neutral-200 rounded-xl p-6 space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-neutral-200">
            <div>
              <h2 className="font-display text-lg font-semibold text-neutral-900">
                Card Controls &amp; Spend Limit
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                Status:{' '}
                <span
                  data-testid="card-status-text"
                  className={`font-semibold ${
                    selectedCard.frozen ? 'text-amber-700' : 'text-emerald-700'
                  }`}
                >
                  {selectedCard.frozen ? 'Frozen' : 'Active'}
                </span>{' '}
                · Network: {selectedCard.network}
              </p>
            </div>
          </div>

          {/* Monthly Spend Limit Slider */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-4">
              <label
                htmlFor="monthly-limit-slider"
                className="text-sm font-medium text-neutral-900"
              >
                Monthly Spending Limit
              </label>
              <span className="font-mono text-base font-semibold text-neutral-900 tabular-nums">
                {formatCurrency(selectedCard.monthlyLimit, selectedCard.currency)}
              </span>
            </div>

            <input
              id="monthly-limit-slider"
              type="range"
              min={1000}
              max={30000}
              step={500}
              value={selectedCard.monthlyLimit}
              onChange={(e) =>
                onUpdateCardControls(selectedCard.id, {
                  monthlyLimit: Number(e.target.value),
                })
              }
              className="w-full accent-[#DB0011] cursor-pointer"
            />

            <div className="pt-3 space-y-2">
              <div className="flex justify-between text-xs text-neutral-600 tabular-nums">
                <span>
                  Cycle utilization:{' '}
                  <strong className="text-neutral-900 font-mono">
                    {formatCurrency(selectedCard.monthlySpent, selectedCard.currency)}
                  </strong>
                </span>
                <span className="font-medium text-neutral-900">{spendPct}% of limit</span>
              </div>
              <div className="h-2 w-full bg-neutral-100 rounded-full overflow-hidden">
                <div
                  style={{ width: `${spendPct}%` }}
                  className="h-full bg-[#111111] transition-all"
                />
              </div>
            </div>
          </div>

          {/* Channel Security Switches */}
          <div className="pt-4 border-t border-neutral-200 divide-y divide-neutral-200">
            {(
              [
                {
                  key: 'contactlessEnabled',
                  label: 'Contactless & Apple/Google Pay',
                  desc: 'Tap-to-pay terminals and mobile wallet transactions',
                  value: selectedCard.contactlessEnabled,
                },
                {
                  key: 'onlinePaymentsEnabled',
                  label: 'Online & E-Commerce Payments',
                  desc: 'Card-not-present digital purchases and subscriptions',
                  value: selectedCard.onlinePaymentsEnabled,
                },
                {
                  key: 'internationalEnabled',
                  label: 'International & Overseas ATM Usage',
                  desc: 'Allow point-of-sale and ATM withdrawals outside the UK',
                  value: selectedCard.internationalEnabled,
                },
              ] as const
            ).map((toggle) => (
              <div
                key={toggle.key}
                className="py-4 flex items-center justify-between gap-4"
              >
                <div>
                  <p className="text-sm font-medium text-neutral-900">
                    {toggle.label}
                  </p>
                  <p className="text-xs text-neutral-500 mt-0.5">{toggle.desc}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={toggle.value}
                  aria-label={toggle.label}
                  onClick={() =>
                    onUpdateCardControls(selectedCard.id, {
                      [toggle.key]: !toggle.value,
                    })
                  }
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors focus-visible:outline-2 focus-visible:outline-[#DB0011] ${
                    toggle.value ? 'bg-[#DB0011]' : 'bg-neutral-300'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                      toggle.value ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
