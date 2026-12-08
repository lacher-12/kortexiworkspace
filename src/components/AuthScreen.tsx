import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Cloud,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface AuthScreenProps {
  initialTermsAccepted?: boolean;
  onGoogleSignIn: () => Promise<void>;
  onBasicGoogleSignIn?: () => Promise<void>;
  onAppleOAuthSignIn?: () => Promise<void>;
  onEmailSignIn: (email: string, password: string) => Promise<void>;
  onEmailSignUp: (email: string, password: string, displayName: string) => Promise<void>;
  onGuestContinue: () => void;
  onICloudContinue: (appleEmail: string) => void;
  onReplayGuide: () => void;
}

export function AuthScreen({
  initialTermsAccepted = false,
  onGoogleSignIn,
  onBasicGoogleSignIn,
  onAppleOAuthSignIn,
  onEmailSignIn,
  onEmailSignUp,
  onGuestContinue,
  onICloudContinue,
  onReplayGuide,
}: AuthScreenProps) {
  const [authTab, setAuthTab] = useState<'signin' | 'signup' | 'icloud'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [appleEmail, setAppleEmail] = useState('');
  const [includeWorkspaceScopes, setIncludeWorkspaceScopes] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(initialTermsAccepted);
  const [showGoogleTermsGate, setShowGoogleTermsGate] = useState(false);
  const [showGooglePopupHelp, setShowGooglePopupHelp] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const appleInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (initialTermsAccepted) {
      setAcceptedTerms(true);
    }
  }, [initialTermsAccepted]);

  const handleGoogleClick = async (forceBasic = false) => {
    if (isLoading) return;
    setError(null);
    setShowGooglePopupHelp(false);

    if (authTab === 'signup' && !acceptedTerms) {
      setShowGoogleTermsGate(true);
      setError('Please accept the Terms & Conditions to complete account signup.');
      return;
    }

    setIsLoading(true);
    try {
      const useBasic = forceBasic || !includeWorkspaceScopes;
      if (useBasic && onBasicGoogleSignIn) {
        await onBasicGoogleSignIn();
      } else {
        await onGoogleSignIn();
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In could not be completed.';
      setError(msg);
      if (/popup|closed|blocked|domain|open|superseded/i.test(msg)) {
        setShowGooglePopupHelp(true);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleAppleOAuthClick = async () => {
    if (isLoading || !onAppleOAuthSignIn) return;
    setError(null);
    setShowGooglePopupHelp(false);
    setIsLoading(true);
    try {
      await onAppleOAuthSignIn();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Apple Sign-In could not be completed.';
      setError(msg);
      setAuthTab('icloud');
      setTimeout(() => appleInputRef.current?.focus(), 60);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setError(null);
    setShowGooglePopupHelp(false);

    if (authTab === 'icloud') {
      const cleaned = appleEmail.trim();
      if (!cleaned || !cleaned.includes('@')) {
        setError('Enter a valid Apple ID / iCloud email (for example, name@icloud.com).');
        appleInputRef.current?.focus();
        return;
      }
      onICloudContinue(cleaned);
      return;
    }

    if (!email.trim() || !password.trim()) {
      setError('Please enter both your email and password.');
      return;
    }

    if (authTab === 'signup' && !acceptedTerms) {
      setError('Please check the Terms & Conditions box before creating your account.');
      return;
    }

    setIsLoading(true);
    try {
      if (authTab === 'signup') {
        await onEmailSignUp(email, password, displayName || email.split('@')[0]);
      } else {
        await onEmailSignIn(email, password);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const showTermsSection = authTab === 'signup' || showGoogleTermsGate;

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-8 bg-[var(--bg-canvas)] text-[var(--text-primary)] relative overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-36 left-1/4 w-96 h-96 rounded-full bg-cyan-500/10 blur-3xl animate-aurora" />
        <div className="absolute -bottom-36 right-1/4 w-96 h-96 rounded-full bg-purple-600/12 blur-3xl animate-aurora" />
      </div>
      <div className="relative z-10 w-full max-w-lg bg-[var(--bg-surface)]/95 backdrop-blur-xl border border-[var(--border-hairline)] rounded-3xl shadow-xl p-6 sm:p-8 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BrandLogo size="md" />
            <div>
              <h1 className="font-display text-xl font-bold tracking-tight">Kortex Workspace</h1>
              <p className="text-xs text-[var(--text-muted)]">
                Connect Google, Apple iCloud, Email, or explore as guest
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onReplayGuide}
            className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0"
          >
            View Guide
          </button>
        </div>

        {/* Auth mode tabs */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
          <button
            type="button"
            onClick={() => {
              setAuthTab('signin');
              setShowGoogleTermsGate(false);
              setError(null);
            }}
            className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              authTab === 'signin'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthTab('signup');
              setError(null);
            }}
            className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              authTab === 'signup'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            Create Account
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthTab('icloud');
              setShowGoogleTermsGate(false);
              setError(null);
              setTimeout(() => appleInputRef.current?.focus(), 40);
            }}
            className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              authTab === 'icloud'
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-sm'
                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            Apple / iCloud
          </button>
        </div>

        {/* Official Google Sign-In & Apple / iCloud Sign-In buttons */}
        <div className="space-y-2.5">
          <button
            type="button"
            disabled={isLoading}
            onClick={() => void handleGoogleClick(false)}
            className="w-full h-12 px-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)] hover:border-cyan-400/45 transition-colors flex items-center justify-center gap-3 font-medium text-sm shadow-sm disabled:opacity-60"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <svg
                version="1.1"
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 48 48"
                className="w-5 h-5 shrink-0"
              >
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                />
              </svg>
            )}
            <span>
              {includeWorkspaceScopes ? 'Sign in with Google Workspace' : 'Sign in with Google'}
            </span>
          </button>

          <label className="flex items-center gap-2 px-1 text-[11px] text-[var(--text-muted)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeWorkspaceScopes}
              onChange={(e) => setIncludeWorkspaceScopes(e.target.checked)}
              className="w-3.5 h-3.5 rounded border-white/20 accent-cyan-400"
            />
            <span>
              Also request Gmail, Docs, Calendar & Drive permissions during sign-in
            </span>
          </label>

          <button
            type="button"
            disabled={isLoading}
            onClick={() => {
              setError(null);
              setShowGoogleTermsGate(false);
              setShowGooglePopupHelp(false);
              if (authTab === 'icloud' && appleEmail.trim() && appleEmail.includes('@')) {
                onICloudContinue(appleEmail.trim());
              } else {
                setAuthTab('icloud');
                setTimeout(() => appleInputRef.current?.focus(), 40);
              }
            }}
            className="w-full h-12 px-4 rounded-xl border border-purple-500/35 bg-slate-950 dark:bg-[#07090f] text-slate-100 hover:opacity-95 hover:border-purple-400/60 transition-all flex items-center justify-center gap-3 font-medium text-sm shadow-sm disabled:opacity-60"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current shrink-0" aria-hidden="true">
              <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
            </svg>
            <span>Sign in with Apple / iCloud</span>
          </button>
        </div>

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-[var(--border-hairline)]" />
          <span className="mx-3 text-xs text-[var(--text-muted)]">
            {authTab === 'icloud' ? 'iCloud & Apple ID details' : 'or sign in with email'}
          </span>
          <div className="flex-grow border-t border-[var(--border-hairline)]" />
        </div>

        {/* Email / Signup / iCloud form */}
        <form onSubmit={handleFormSubmit} className="space-y-4">
          {authTab === 'icloud' ? (
            <div className="space-y-3">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Apple ID / iCloud Email
                </span>
                <div className="relative">
                  <Cloud className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    ref={appleInputRef}
                    type="email"
                    value={appleEmail}
                    onChange={(e) => setAppleEmail(e.target.value)}
                    placeholder="name@icloud.com"
                    className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </label>
              <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                Connects your iCloud profile, mirrors theme & preferences across Apple devices, and launches your Apple Welcome experience.
              </p>
              {onAppleOAuthSignIn && (
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => void handleAppleOAuthClick()}
                  className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline"
                >
                  Or sign in via Apple ID OAuth popup (if enabled in Firebase Console)
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {authTab === 'signup' && (
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    Full Name
                  </span>
                  <div className="relative">
                    <UserCheck className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Alex Rivera"
                      className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>
                </label>
              )}

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Email Address
                </span>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Password
                </span>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </label>
            </div>
          )}

          {/* Terms & Conditions shown ONLY on account signup */}
          {showTermsSection && (
            <div className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] space-y-3">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-sky-500 mt-0.5 shrink-0" />
                <div className="text-xs text-[var(--text-secondary)] space-y-1 leading-relaxed">
                  <p className="font-semibold text-[var(--text-primary)]">
                    Terms of Service & Privacy Policy
                  </p>
                  <p>
                    Kortex Workspace accesses Google Workspace services (Gmail, Docs, Sheets,
                    Forms, Contacts, Calendar, and VIP Drive) only with your permission and never
                    uses your personal content to train models. Interactive maps and place results
                    are subject to{' '}
                    <a
                      href="https://maps.google.com/help/terms_maps/?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sky-600 dark:text-sky-400 underline"
                    >
                      Google Maps End User Terms
                    </a>{' '}
                    and{' '}
                    <a
                      href="https://policies.google.com/privacy?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sky-600 dark:text-sky-400 underline"
                    >
                      Google Privacy Policy
                    </a>
                    .
                  </p>
                </div>
              </div>

              <label className="flex items-center gap-2.5 cursor-pointer select-none pt-1">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="w-4 h-4 rounded border-white/20 accent-cyan-400"
                />
                <span className="text-xs font-medium text-[var(--text-primary)]">
                  I agree to the Terms & Conditions and Privacy Policy
                </span>
              </label>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 space-y-2.5">
              <p className="text-xs text-rose-400 font-medium leading-relaxed">
                {error}
              </p>
              {showGooglePopupHelp && (
                <div className="flex flex-wrap gap-2">
                  {onBasicGoogleSignIn && (
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => void handleGoogleClick(true)}
                      className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-gradient-to-r from-cyan-500 to-purple-600 text-white hover:opacity-95 transition-opacity"
                    >
                      Try Standard Google Sign-In
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setShowGooglePopupHelp(false);
                      setAuthTab('icloud');
                      setTimeout(() => appleInputRef.current?.focus(), 40);
                    }}
                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                  >
                    Use Apple iCloud
                  </button>
                  <button
                    type="button"
                    onClick={onGuestContinue}
                    className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                  >
                    Continue as Guest
                  </button>
                </div>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading || (authTab === 'signup' && !acceptedTerms)}
            className="w-full py-2.5 px-4 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-cyan-500 to-purple-600 hover:opacity-95 transition-opacity disabled:opacity-45 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>
                  {authTab === 'signup'
                    ? 'Accept & Create Account'
                    : authTab === 'icloud'
                      ? 'Connect iCloud & Continue'
                      : 'Sign In'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Guest option */}
        <div className="pt-2 border-t border-[var(--border-hairline)] flex items-center justify-between">
          <span className="text-xs text-[var(--text-muted)]">
            Want to browse first without an account?
          </span>
          <button
            type="button"
            onClick={onGuestContinue}
            className="text-xs font-semibold text-[var(--text-primary)] hover:text-sky-600 dark:hover:text-sky-400 transition-colors px-3 py-1.5 rounded-lg border border-[var(--border-hairline)] hover:bg-[var(--bg-elevated)] whitespace-nowrap shrink-0"
          >
            Continue as Guest
          </button>
        </div>
      </div>
    </div>
  );
}
