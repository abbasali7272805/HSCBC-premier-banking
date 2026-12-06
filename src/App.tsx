import { ArrowLeftRight, Menu } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  addPayee,
  addStandingOrder,
  deletePayee,
  executeFxConversion,
  executeTransfer,
  toggleCardFreeze,
  toggleStandingOrder,
  updateCardControls,
} from './banking/engine';
import { INITIAL_BANKING_STATE } from './banking/seed';
import type {
  BankingState,
  CardItem,
  FxSwapInput,
  Payee,
  StandingOrder,
  TransferInput,
} from './banking/types';
import { AccountsView } from './components/AccountsView';
import { CardsView } from './components/CardsView';
import { GlobalFxView } from './components/GlobalFxView';
import { HsbcMark } from './components/HsbcMark';
import { LoginView } from './components/LoginView';
import { MoveMoneyView } from './components/MoveMoneyView';
import { OverviewView } from './components/OverviewView';
import { Sidebar, type NavSection } from './components/Sidebar';
import { StatementsView } from './components/StatementsView';

const STORAGE_KEY = 'hsbc_premier_banking_state_v1';

const SECTION_META: Record<
  NavSection,
  { title: string; shortTitle: string; subtitle: string }
> = {
  overview: {
    title: 'Premier Portfolio Overview',
    shortTitle: 'Portfolio',
    subtitle: 'Consolidated balances, cashflow, and quick global payments',
  },
  accounts: {
    title: 'Accounts & Transaction Ledger',
    shortTitle: 'Accounts',
    subtitle: 'Inspect IBAN details, filter entries, and export statements',
  },
  transfers: {
    title: 'Move Money & Payees',
    shortTitle: 'Move Money',
    subtitle: 'Internal transfers, global Faster Payments, and standing orders',
  },
  cards: {
    title: 'Payment Cards & Security',
    shortTitle: 'Cards',
    subtitle: 'Freeze cards, reveal credentials, and manage spending limits',
  },
  global_fx: {
    title: 'Global Money & FX Desk',
    shortTitle: 'Global FX',
    subtitle: 'Multi-currency wallets and instant spot currency conversions',
  },
  statements: {
    title: 'e-Statements & Certificates',
    shortTitle: 'Statements',
    subtitle: 'Monthly account statements and annual interest documents',
  },
};

function loadInitialState(): BankingState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_BANKING_STATE;
    const parsed = JSON.parse(raw) as BankingState;
    if (
      Array.isArray(parsed.accounts) &&
      Array.isArray(parsed.transactions) &&
      Array.isArray(parsed.cards) &&
      Array.isArray(parsed.wallets)
    ) {
      return parsed;
    }
  } catch {
    // Fall back to seed data
  }
  return INITIAL_BANKING_STATE;
}

function shouldAutostart(): boolean {
  try {
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  } catch {
    return false;
  }
}

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(shouldAutostart);
  const [state, setState] = useState<BankingState>(loadInitialState);
  const [activeSection, setActiveSection] = useState<NavSection>('overview');
  const [selectedAccountId, setSelectedAccountId] = useState<string>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  const handleSelectAccountFromOverview = (accountId: string) => {
    setSelectedAccountId(accountId);
    setActiveSection('accounts');
  };

  const handleExecuteTransfer = (input: TransferInput) => {
    setState((prev) => executeTransfer(prev, input));
  };

  const handleExecuteFxSwap = (input: FxSwapInput) => {
    setState((prev) => executeFxConversion(prev, input));
  };

  const handleToggleFreeze = (cardId: string) => {
    setState((prev) => toggleCardFreeze(prev, cardId));
  };

  const handleUpdateCardControls = (
    cardId: string,
    updates: Partial<
      Pick<
        CardItem,
        | 'contactlessEnabled'
        | 'onlinePaymentsEnabled'
        | 'internationalEnabled'
        | 'monthlyLimit'
      >
    >
  ) => {
    setState((prev) => updateCardControls(prev, cardId, updates));
  };

  const handleAddPayee = (payee: Omit<Payee, 'id'>) => {
    setState((prev) => addPayee(prev, payee));
  };

  const handleDeletePayee = (payeeId: string) => {
    setState((prev) => deletePayee(prev, payeeId));
  };

  const handleAddStandingOrder = (order: Omit<StandingOrder, 'id' | 'active'>) => {
    setState((prev) => addStandingOrder(prev, order));
  };

  const handleToggleStandingOrder = (orderId: string) => {
    setState((prev) => toggleStandingOrder(prev, orderId));
  };

  const handleResetDemo = () => {
    setState(INITIAL_BANKING_STATE);
    window.localStorage.removeItem(STORAGE_KEY);
    setSelectedAccountId('all');
    setActiveSection('overview');
  };

  const handleSignOut = () => {
    setIsAuthenticated(false);
    setMobileMenuOpen(false);
    setActiveSection('overview');
  };

  if (!isAuthenticated) {
    return <LoginView onLoginSuccess={() => setIsAuthenticated(true)} />;
  }

  const meta = SECTION_META[activeSection];

  return (
    <div className="min-h-screen flex bg-[#F7F7F7] text-[#111111]">
      <Sidebar
        activeSection={activeSection}
        onNavigate={setActiveSection}
        profileName={state.profileName}
        clientTier={state.clientTier}
        clientId={state.clientId}
        onResetDemo={handleResetDemo}
        onSignOut={handleSignOut}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Workspace Header */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-neutral-200 px-4 sm:px-8 py-3.5 sm:py-4 flex items-center justify-between gap-4 sm:gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 -ml-1.5 text-neutral-700 hover:bg-neutral-100 rounded-lg focus-visible:outline-2 focus-visible:outline-[#DB0011]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <HsbcMark size={26} className="lg:hidden shrink-0" />
            <div className="min-w-0">
              <h1 className="font-display text-base sm:text-xl font-bold text-neutral-900 truncate">
                <span className="sm:hidden">{meta.shortTitle}</span>
                <span className="hidden sm:inline">{meta.title}</span>
              </h1>
              <p className="hidden sm:block text-xs text-neutral-500 truncate">
                {meta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activeSection !== 'transfers' && (
              <button
                type="button"
                onClick={() => setActiveSection('transfers')}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#DB0011] hover:bg-[#B8000E] rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#111111]"
              >
                <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />
                <span>Move Money</span>
              </button>
            )}
          </div>
        </header>

        {/* Main Workspace Content */}
        <main className="flex-1 px-5 sm:px-8 py-6 lg:py-8 max-w-[1220px] w-full mx-auto">
          {activeSection === 'overview' && (
            <OverviewView
              state={state}
              onSelectAccount={handleSelectAccountFromOverview}
              onNavigate={setActiveSection}
              onExecuteTransfer={handleExecuteTransfer}
            />
          )}

          {activeSection === 'accounts' && (
            <AccountsView
              state={state}
              selectedAccountId={selectedAccountId}
              onSelectAccount={setSelectedAccountId}
            />
          )}

          {activeSection === 'transfers' && (
            <MoveMoneyView
              state={state}
              onExecuteTransfer={handleExecuteTransfer}
              onAddPayee={handleAddPayee}
              onDeletePayee={handleDeletePayee}
              onAddStandingOrder={handleAddStandingOrder}
              onToggleStandingOrder={handleToggleStandingOrder}
              onViewLedger={() => {
                setSelectedAccountId('all');
                setActiveSection('accounts');
              }}
            />
          )}

          {activeSection === 'cards' && (
            <CardsView
              state={state}
              onToggleFreeze={handleToggleFreeze}
              onUpdateCardControls={handleUpdateCardControls}
            />
          )}

          {activeSection === 'global_fx' && (
            <GlobalFxView
              state={state}
              onExecuteFxSwap={handleExecuteFxSwap}
            />
          )}

          {activeSection === 'statements' && <StatementsView state={state} />}
        </main>
      </div>
    </div>
  );
}
