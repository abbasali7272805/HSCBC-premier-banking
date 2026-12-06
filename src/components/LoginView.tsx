import { ArrowRight, Eye, EyeOff, Loader2, Lock, ShieldCheck } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import canaryWharfImg from '../assets/images/wealth_canary_wharf_1796576124039.jpg';
import { authenticateUser } from '../banking/auth';
import { HsbcMark } from './HsbcMark';

interface LoginViewProps {
  onLoginSuccess: () => void;
}

const LOGIN_LOADING_MS = 3000;

export function LoginView({ onLoginSuccess }: LoginViewProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSigningIn, setIsSigningIn] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (isSigningIn) return;
    setErrorMsg('');

    const result = authenticateUser(username, password);
    if (!result.valid) {
      setErrorMsg(result.error ?? 'Authentication failed.');
      return;
    }

    setIsSigningIn(true);
    timerRef.current = window.setTimeout(() => {
      onLoginSuccess();
    }, LOGIN_LOADING_MS);
  };

  return (
    <div className="min-h-screen bg-[#F7F7F7] flex flex-col justify-between">
      {/* Clean Top Bar */}
      <header className="bg-white border-b border-neutral-200 px-6 sm:px-10 py-4 flex items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <HsbcMark size={34} />
          <span className="font-display text-lg font-bold tracking-tight text-neutral-900 whitespace-nowrap">
            HSBC Premier
          </span>
        </div>
        <span className="text-xs font-medium text-neutral-500 whitespace-nowrap">
          Online Banking Portal · Simulation
        </span>
      </header>

      {/* Main Centered Split Frame */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-8 py-10">
        <div className="w-full max-w-[1040px] bg-white border border-neutral-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left Architectural Editorial Column */}
          <div className="lg:col-span-6 relative min-h-[260px] lg:min-h-[540px] bg-neutral-900 flex flex-col justify-end p-7 sm:p-9">
            <img
              src={canaryWharfImg}
              alt="HSBC Canary Wharf London Global Headquarters"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/65 to-black/25" />

            <div className="relative z-10 space-y-4">
              <p className="text-xs font-medium text-neutral-200">
                Global Wealth &amp; Multi-Currency Access
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight text-balance">
                Manage your Premier accounts across borders
              </h1>
              <p className="text-sm text-neutral-200 leading-relaxed max-w-md">
                View consolidated GBP, USD, EUR, HKD, and SGD balances, manage payment cards, and execute instant FX transfers.
              </p>

              <div className="pt-3 border-t border-white/20 flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-white/90">
                <span>5-Currency Global Wallet</span>
                <span aria-hidden="true">·</span>
                <span>Zero Premier FX Markup</span>
                <span aria-hidden="true">·</span>
                <span>Instant Card Freeze</span>
              </div>
            </div>
          </div>

          {/* Right Sign-In Form Column */}
          <div className="lg:col-span-6 p-7 sm:p-10 flex flex-col justify-between">
            {isSigningIn ? (
              <div
                role="status"
                aria-live="polite"
                data-testid="login-loading"
                className="flex-1 flex flex-col items-center justify-center text-center py-12 space-y-5"
              >
                <div className="w-14 h-14 rounded-full bg-[#F7F7F7] border border-neutral-200 flex items-center justify-center">
                  <Loader2
                    className="w-7 h-7 text-[#DB0011] animate-spin"
                    aria-hidden="true"
                  />
                </div>
                <div className="space-y-1.5">
                  <h2 className="font-display text-xl font-bold text-neutral-900">
                    Signing in to HSBC Premier
                  </h2>
                  <p className="text-sm text-neutral-600">
                    Loading your accounts and multi-currency balances...
                  </p>
                </div>
                <div className="w-full max-w-xs h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                  <div className="w-full h-full bg-[#DB0011] rounded-full origin-left animate-login-progress" />
                </div>
              </div>
            ) : (
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-neutral-500">
                  <Lock className="w-3.5 h-3.5 text-[#DB0011]" aria-hidden="true" />
                  <span>Log on to Digital Banking</span>
                </div>

                <h2 className="mt-2 font-display text-2xl font-bold text-neutral-900">
                  Sign in to your account
                </h2>
                <p className="mt-1 text-sm text-neutral-600">
                  Enter your assigned username and password to access the portal.
                </p>

                <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
                  <div>
                    <label
                      htmlFor="login-username"
                      className="block text-xs font-semibold text-neutral-700 mb-1.5"
                    >
                      Username
                    </label>
                    <input
                      id="login-username"
                      name="username"
                      type="text"
                      autoComplete="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Enter username"
                      className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="login-password"
                      className="block text-xs font-semibold text-neutral-700 mb-1.5"
                    >
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="login-password"
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter password"
                        className="w-full pl-3.5 pr-11 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:border-[#111111]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-neutral-500 hover:text-neutral-900 rounded focus-visible:outline-2 focus-visible:outline-[#DB0011]"
                      >
                        {showPassword ? (
                          <EyeOff className="w-4 h-4" aria-hidden="true" />
                        ) : (
                          <Eye className="w-4 h-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  {errorMsg && (
                    <p
                      role="alert"
                      data-testid="login-error"
                      className="text-xs font-medium text-[#B91C1C] bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5"
                    >
                      {errorMsg}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#DB0011] hover:bg-[#B8000E] rounded-lg transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#111111]"
                  >
                    <span>Sign In</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </form>
              </div>
            )}

            <div className="mt-8 pt-5 border-t border-neutral-200 flex items-start gap-2.5 text-xs text-neutral-500 leading-relaxed">
              <ShieldCheck className="w-4 h-4 text-neutral-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Interactive Banking UI Simulation. Not affiliated with HSBC Group. Data stays locally in your browser; do not enter real bank credentials.
              </span>
            </div>
          </div>
        </div>
      </main>

      <footer className="px-6 sm:px-10 py-4 border-t border-neutral-200 bg-white text-xs text-neutral-500 flex flex-wrap items-center justify-between gap-2">
        <span>HSBC Premier Portal Prototype</span>
        <span>Client-Side Simulation Environment</span>
      </footer>
    </div>
  );
}
