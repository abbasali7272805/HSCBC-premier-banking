import {
  ArrowLeftRight,
  CreditCard,
  FileText,
  Globe,
  LayoutDashboard,
  ListOrdered,
  LogOut,
  RotateCcw,
  X,
} from 'lucide-react';
import avatarClientImg from '../assets/images/avatar_client_profile_1796576123593.jpg';
import { HsbcMark } from './HsbcMark';

export type NavSection =
  | 'overview'
  | 'accounts'
  | 'transfers'
  | 'cards'
  | 'global_fx'
  | 'statements';

interface SidebarProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  profileName: string;
  clientTier: string;
  clientId: string;
  onResetDemo: () => void;
  onSignOut: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'accounts', label: 'Accounts & Ledger', icon: ListOrdered },
  { id: 'transfers', label: 'Move Money', icon: ArrowLeftRight },
  { id: 'cards', label: 'Cards', icon: CreditCard },
  { id: 'global_fx', label: 'Global FX & Wealth', icon: Globe },
  { id: 'statements', label: 'Statements', icon: FileText },
];

export function Sidebar({
  activeSection,
  onNavigate,
  profileName,
  clientTier,
  clientId,
  onResetDemo,
  onSignOut,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const handleSelect = (id: NavSection) => {
    onNavigate(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white border-r border-neutral-200">
      <div>
        {/* Brand Lockup */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-neutral-200">
          <div className="flex items-center gap-3">
            <HsbcMark size={34} />
            <span className="font-display text-lg font-bold tracking-tight text-neutral-900 whitespace-nowrap">
              HSBC
            </span>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 text-neutral-600 hover:text-neutral-900 rounded focus-visible:outline-2 focus-visible:outline-[#DB0011]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Primary banking navigation" className="px-3 py-5 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#DB0011] ${
                  isActive
                    ? 'bg-[#111111] text-white'
                    : 'text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-[#DB0011]' : 'text-neutral-500'
                  }`}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Profile & Demo Reset Footer */}
      <div className="p-4 border-t border-neutral-200 space-y-3">
        <div className="flex items-center gap-3 px-2 py-1.5">
          <div className="relative w-10 h-10 rounded-full overflow-hidden bg-neutral-200 shrink-0 border border-neutral-200">
            <img
              src={avatarClientImg}
              alt={`${profileName} profile portrait`}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-neutral-900 truncate">
              {profileName}
            </p>
            <p className="text-[11px] text-neutral-600 truncate">
              {clientTier}
            </p>
            <p className="text-[11px] font-mono text-neutral-500 truncate">
              {clientId}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onResetDemo}
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#DB0011]"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Reset Data</span>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-medium text-neutral-800 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#DB0011]"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>

        <p className="px-2 text-[11px] leading-relaxed text-neutral-500">
          Interactive banking simulation. Balances and actions persist locally in your browser.
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-[256px] shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>

      {/* Mobile drawer overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-[272px] max-w-[85vw] h-full z-10">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
