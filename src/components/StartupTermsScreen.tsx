import { useState } from 'react';
import { ArrowRight, CheckCircle2, FileText, ShieldCheck } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

interface StartupTermsScreenProps {
  onAccept: () => void;
}

export function StartupTermsScreen({ onAccept }: StartupTermsScreenProps) {
  const [agreed, setAgreed] = useState(false);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-8 bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <div className="w-full max-w-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-3xl shadow-sm overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-hairline)]">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <div>
              <h1 className="font-display font-bold text-base tracking-tight">
                Kortex Workspace
              </h1>
              <p className="text-[11px] text-[var(--text-muted)]">
                Terms of Service & Privacy Acceptance
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-600 dark:text-sky-400">
            <ShieldCheck className="w-4 h-4" />
            Required at Start
          </span>
        </div>

        {/* Body */}
        <div className="p-6 sm:p-8 space-y-5">
          <div className="space-y-2">
            <h2 className="font-display text-2xl font-bold tracking-tight">
              Welcome to Kortex Workspace
            </h2>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              Before launching the Quick Guide and Workspace, please review and accept our app
              terms and data-handling practices.
            </p>
          </div>

          <div className="p-4 sm:p-5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] space-y-3 text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed max-h-64 overflow-y-auto">
            <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
              <FileText className="w-4 h-4 text-sky-500 shrink-0" />
              <span>Summary of App Terms & Privacy</span>
            </div>

            <ul className="space-y-2.5">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-sky-500 mt-0.5 shrink-0" />
                <span>
                  <strong>Google Workspace Permissions:</strong> Kortex connects to Gmail, Docs,
                  Sheets, Forms, Contacts, Calendar, Slides, Tasks, Chat, Meet, and VIP Drive only
                  when you choose to sign in, and always asks confirmation before sending emails or
                  creating items.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-sky-500 mt-0.5 shrink-0" />
                <span>
                  <strong>Data & Card Privacy:</strong> Workspace access tokens remain strictly in
                  session memory. For VIP plans, card numbers and security codes are never stored—only
                  the last 4 digits are retained for billing display.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-sky-500 mt-0.5 shrink-0" />
                <span>
                  <strong>Search & Google Maps Terms:</strong> Interactive map views and place
                  grounding are subject to the{' '}
                  <a
                    href="https://maps.google.com/help/terms_maps/?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sky-600 dark:text-sky-400 underline font-medium"
                  >
                    Google Maps End User Terms
                  </a>{' '}
                  and{' '}
                  <a
                    href="https://policies.google.com/privacy?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sky-600 dark:text-sky-400 underline font-medium"
                  >
                    Google Privacy Policy
                  </a>
                  . Optional geolocation is used only when enabled in Settings.
                </span>
              </li>
            </ul>
          </div>

          <label className="flex items-start gap-3 p-3.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-sky-500/40 transition-colors cursor-pointer select-none">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-0.5 w-4 h-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500 shrink-0"
            />
            <span className="text-xs sm:text-sm font-medium text-[var(--text-primary)] leading-snug">
              I have read and accept the Kortex Workspace Terms & Conditions and Privacy Policy.
            </span>
          </label>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              disabled={!agreed}
              onClick={onAccept}
              className="w-full sm:w-auto px-6 py-3 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-sky-500 to-violet-600 hover:opacity-95 transition-opacity disabled:opacity-45 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-sm"
            >
              <span>Accept & Continue</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
