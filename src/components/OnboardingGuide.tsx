import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  Compass,
  Layers,
  MapPin,
  Moon,
  Palette,
  ShieldCheck,
  Sparkles,
  Sun,
  TreePine,
  Tv,
} from 'lucide-react';
import type { ThemeMode, UserPreferences } from '../types/kortex';
import { BrandLogo } from './BrandLogo';

interface OnboardingGuideProps {
  prefs: UserPreferences;
  onUpdatePrefs: (patch: Partial<UserPreferences>) => void;
  onAcceptTerms: () => void;
  onComplete: () => void;
}

type GuideStep = {
  id: string;
  kicker: string;
  title: string;
  description: string;
  kind: 'theme' | 'image' | 'setup';
  image?: string;
  fallbackIcon: typeof Sparkles;
  highlights: string[];
};

const STEPS: GuideStep[] = [
  {
    id: 'welcome-theme',
    kicker: 'Step 1 of 5 · Welcome & Theme',
    title: 'Welcome to Kortex Workspace',
    description:
      'Your all-in-one AI workspace for live web search, Google Workspace apps, interactive maps, and study tools. Start by picking your preferred visual theme.',
    kind: 'theme',
    fallbackIcon: Palette,
    highlights: [
      'Switch anytime between Clean Light, Pure Dark, Neon, and Christmas',
      'Adapts seamlessly to phones, tablets, laptops, and Smart TVs',
      'Built for instant answers without UI clutter',
    ],
  },
  {
    id: 'ask-learn',
    kicker: 'Step 2 of 5 · Ask & Study',
    title: 'Ask anything, study smarter, and reason deeply',
    description:
      'Get fast answers, interactive study flashcards, sortable data tables, and High Thinking deep analysis for complex problems.',
    kind: 'image',
    image: '/src/assets/images/guide_ask_learn_1796458406125.jpg',
    fallbackIcon: Sparkles,
    highlights: [
      'Instant Q&A and structured Study Flashcards',
      'Live speech-to-speech translation across 70+ languages',
      'Deep High Thinking reasoning when you need thorough breakdowns',
    ],
  },
  {
    id: 'workspace-sync',
    kicker: 'Step 3 of 5 · Google Workspace Hub',
    title: 'Manage Gmail, Docs, Sheets, Forms & Drive in one hub',
    description:
      'Connect your Google Workspace apps with one tap, mention @Gmail or @Sheets directly in chat, and unlock full Google Drive access with Kortex VIP plans.',
    kind: 'image',
    image: '/src/assets/images/guide_workspace_sync_1796458407493.jpg',
    fallbackIcon: Layers,
    highlights: [
      '12 Workspace integrations with @mention triggers',
      'Explicit confirmation dialog before sending or editing data',
      'VIP Personal, School, and Office tiers with card checkout',
    ],
  },
  {
    id: 'live-search',
    kicker: 'Step 4 of 5 · Live Search & Maps',
    title: 'Real-time visual web answers and interactive places',
    description:
      'Explore live Google Search results with visual preview cards and clickable sources, or switch to Maps & Places for interactive pins and reviews.',
    kind: 'image',
    image: '/src/assets/images/guide_live_search_1796458407029.jpg',
    fallbackIcon: Compass,
    highlights: [
      'Visual Web Search cards with verified source links',
      'Interactive Google Maps view with Advanced Markers',
      'Smart Search & Match powered by semantic embeddings',
    ],
  },
  {
    id: 'device-terms',
    kicker: 'Step 5 of 5 · Device Preferences & Terms',
    title: 'Personalize your device setup & review terms',
    description:
      'Enable optional Smart TV focus highlights or location-aware Maps before signing in with Google, Apple iCloud, Email, or Guest mode.',
    kind: 'setup',
    fallbackIcon: ShieldCheck,
    highlights: [
      'Tokens stay strictly in session memory — never persisted',
      'Always confirms before sending emails or creating Docs/Events',
      'Continue with Google Workspace, Apple iCloud, Email, or Guest',
    ],
  },
];

const THEME_CARDS: Array<{
  id: ThemeMode;
  label: string;
  desc: string;
  icon: typeof Moon;
  previewClass: string;
}> = [
  {
    id: 'light',
    label: 'Clean Light',
    desc: 'Crisp studio light workspace',
    icon: Sun,
    previewClass: 'bg-slate-50 border-slate-200 text-slate-900',
  },
  {
    id: 'dark',
    label: 'Pure Dark',
    desc: 'Deep obsidian slate workspace (#07090f)',
    icon: Moon,
    previewClass: 'bg-[#07090f] border-white/15 text-slate-100',
  },
  {
    id: 'neon',
    label: 'Neon Cyber Dark',
    desc: 'Glassmorphic cyan & purple aura',
    icon: Sparkles,
    previewClass: 'bg-[#0b0e17] border-purple-500/45 text-cyan-300',
  },
  {
    id: 'christmas',
    label: 'Christmas Festive',
    desc: 'Evergreen pine, crimson & snowfall',
    icon: TreePine,
    previewClass: 'bg-[#0b1e16] border-rose-500/40 text-emerald-300',
  },
];

export function OnboardingGuide({
  prefs,
  onUpdatePrefs,
  onAcceptTerms,
  onComplete,
}: OnboardingGuideProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [imgErrors, setImgErrors] = useState<Record<string, boolean>>({});
  const [agreedTerms, setAgreedTerms] = useState(true);

  const step = STEPS[stepIndex];
  const FallbackIcon = step.fallbackIcon;
  const isLast = stepIndex === STEPS.length - 1;
  const progressPct = Math.round(((stepIndex + 1) / STEPS.length) * 100);

  const finishOnboarding = () => {
    if (agreedTerms) {
      onAcceptTerms();
    }
    onComplete();
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-8 bg-[var(--bg-canvas)] text-[var(--text-primary)] relative overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-36 left-1/4 w-96 h-96 rounded-full bg-cyan-500/10 blur-3xl animate-aurora" />
        <div className="absolute -bottom-36 right-1/4 w-96 h-96 rounded-full bg-purple-600/12 blur-3xl animate-aurora" />
      </div>
      <div className="relative z-10 w-full max-w-4xl bg-[var(--bg-surface)]/95 backdrop-blur-xl border border-[var(--border-hairline)] rounded-3xl shadow-xl overflow-hidden">
        {/* Top bar inside guide */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-hairline)]">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <span className="font-display font-bold text-base tracking-tight whitespace-nowrap shrink-0">
              Kortex Workspace
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden sm:inline text-xs font-mono tabular-nums text-[var(--text-muted)]">
              {stepIndex + 1} / {STEPS.length}
            </span>
            <button
              type="button"
              onClick={finishOnboarding}
              className="text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors px-3 py-1.5 rounded-lg whitespace-nowrap shrink-0"
            >
              Skip Guide
            </button>
          </div>
        </div>

        {/* Thin Progress Bar */}
        <div className="h-1 w-full bg-[var(--bg-elevated)]">
          <div
            className="h-full bg-gradient-to-r from-sky-500 to-violet-600 transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* 2-Column balanced split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left Interactive / Visual Stage */}
          <div className="lg:col-span-6 bg-[var(--bg-elevated)]/75 border-b lg:border-b-0 lg:border-r border-[var(--border-hairline)] p-6 sm:p-8 flex items-center justify-center">
            {step.kind === 'theme' ? (
              <div className="w-full space-y-3">
                <p className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                  Choose Startup Theme
                </p>
                <div className="space-y-2.5">
                  {THEME_CARDS.map((t) => {
                    const Icon = t.icon;
                    const selected = prefs.theme === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onUpdatePrefs({ theme: t.id })}
                        className={`w-full p-4 rounded-2xl border text-left transition-all flex items-center justify-between gap-3 ${
                          selected
                            ? 'border-sky-500 ring-2 ring-sky-500/30 bg-[var(--bg-surface)] shadow-sm'
                            : 'border-[var(--border-hairline)] bg-[var(--bg-surface)]/70 hover:border-sky-500/40'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${t.previewClass}`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-[var(--text-primary)]">
                              {t.label}
                            </p>
                            <p className="text-xs text-[var(--text-muted)]">{t.desc}</p>
                          </div>
                        </div>
                        {selected && <CheckCircle2 className="w-5 h-5 text-sky-500 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : step.kind === 'setup' ? (
              <div className="w-full space-y-3">
                <p className="text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider">
                  Quick Device & Privacy Setup
                </p>

                <label className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] cursor-pointer">
                  <div className="flex items-center gap-3">
                    <Tv className="w-5 h-5 text-violet-500 shrink-0" />
                    <div>
                      <p className="text-xs sm:text-sm font-semibold">Smart TV (10-foot UI)</p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Large text & high-visibility focus rings
                      </p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.tvModeEnabled}
                    onChange={(e) => onUpdatePrefs({ tvModeEnabled: e.target.checked })}
                    className="w-4 h-4 accent-sky-500"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] cursor-pointer">
                  <div className="flex items-center gap-3">
                    <MapPin className="w-5 h-5 text-emerald-500 shrink-0" />
                    <div>
                      <p className="text-xs sm:text-sm font-semibold">Location for Google Maps</p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Enable nearby search & map focus
                      </p>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={prefs.locationEnabled}
                    onChange={(e) => onUpdatePrefs({ locationEnabled: e.target.checked })}
                    className="w-4 h-4 accent-sky-500"
                  />
                </label>

                <label className="flex items-start gap-2.5 p-4 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={agreedTerms}
                    onChange={(e) => setAgreedTerms(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-sky-500 shrink-0"
                  />
                  <span className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    I agree to Kortex Workspace Terms &{' '}
                    <a
                      href="https://maps.google.com/help/terms_maps/?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sky-600 dark:text-sky-400 underline"
                    >
                      Google Maps Terms
                    </a>
                    .
                  </span>
                </label>
              </div>
            ) : !imgErrors[step.id] && step.image ? (
              <img
                src={step.image}
                alt={step.title}
                referrerPolicy="no-referrer"
                onError={() => setImgErrors((prev) => ({ ...prev, [step.id]: true }))}
                className="w-full aspect-[4/3] object-cover rounded-2xl border border-[var(--border-hairline)] shadow-sm"
              />
            ) : (
              <div className="w-full aspect-[4/3] rounded-2xl border border-[var(--border-hairline)] bg-gradient-to-br from-sky-500/10 via-transparent to-violet-500/10 flex flex-col items-center justify-center gap-3 p-6">
                <FallbackIcon className="w-12 h-12 text-sky-500" />
                <span className="text-sm font-medium text-[var(--text-secondary)]">
                  {step.kicker}
                </span>
              </div>
            )}
          </div>

          {/* Right Explanation & Navigation */}
          <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <p className="text-xs font-semibold tracking-wide text-sky-600 dark:text-sky-400">
                {step.kicker}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-balance leading-tight">
                {step.title}
              </h1>
              <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
                {step.description}
              </p>

              <ul className="space-y-2.5 pt-2">
                {step.highlights.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-2.5 text-sm text-[var(--text-secondary)]"
                  >
                    <CheckCircle2 className="w-4 h-4 text-sky-500 mt-0.5 shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Footer Controls */}
            <div className="flex items-center justify-between pt-4 border-t border-[var(--border-hairline)]">
              <div className="flex items-center gap-1.5" role="tablist" aria-label="Startup steps">
                {STEPS.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    aria-label={`Step ${idx + 1}: ${s.title}`}
                    aria-selected={idx === stepIndex}
                    onClick={() => setStepIndex(idx)}
                    className={`h-2 rounded-full transition-all duration-200 ${
                      idx === stepIndex
                        ? 'w-7 bg-gradient-to-r from-cyan-400 to-purple-500'
                        : 'w-2 bg-slate-700/80 hover:bg-slate-600'
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                {stepIndex > 0 && (
                  <button
                    type="button"
                    onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
                    className="px-3 py-2 text-sm font-medium rounded-xl border border-[var(--border-hairline)] hover:bg-[var(--bg-elevated)] transition-colors flex items-center gap-1 whitespace-nowrap shrink-0"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Back
                  </button>
                )}
                <button
                  type="button"
                  disabled={isLast && !agreedTerms}
                  onClick={() => {
                    if (isLast) {
                      finishOnboarding();
                    } else {
                      setStepIndex((i) => i + 1);
                    }
                  }}
                  className="px-5 py-2.5 text-sm font-semibold rounded-xl text-white bg-gradient-to-r from-cyan-500 to-purple-600 hover:opacity-95 transition-opacity disabled:opacity-45 flex items-center gap-2 shadow-sm whitespace-nowrap shrink-0"
                >
                  {isLast ? 'Continue to Sign In' : 'Next Step'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
