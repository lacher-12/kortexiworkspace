import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, CheckCircle2, Cloud, Sparkles } from 'lucide-react';
import type { WelcomeContext } from '../types/kortex';
import { BrandLogo } from './BrandLogo';

interface WelcomeAnimationScreenProps {
  welcome: WelcomeContext;
  onContinue: () => void;
}

const SYNCED_PILLS = ['Gmail', 'Docs', 'Sheets', 'Calendar', 'Contacts'];

const APPLE_HELLO_GREETINGS: Array<{
  word: string;
  language: string;
  isCursiveSvg?: boolean;
}> = [
  { word: 'hello', language: 'English', isCursiveSvg: true },
  { word: 'ආයුබෝවන්', language: 'සිංහල · Sinhala' },
  { word: 'bonjour', language: 'Français · French' },
  { word: 'hola', language: 'Español · Spanish' },
  { word: 'こんにちは', language: '日本語 · Japanese' },
  { word: '你好', language: '中文 · Chinese' },
  { word: '안녕하세요', language: '한국어 · Korean' },
  { word: 'வணக்கம்', language: 'தமிழ் · Tamil' },
  { word: 'नमस्ते', language: 'हिन्दी · Hindi' },
  { word: 'ciao', language: 'Italiano · Italian' },
  { word: 'hallo', language: 'Deutsch · German' },
  { word: 'olá', language: 'Português · Portuguese' },
  { word: 'مرحبا', language: 'العربية · Arabic' },
  { word: 'привет', language: 'Русский · Russian' },
  { word: 'สวัสดี', language: 'ไทย · Thai' },
];

export function WelcomeAnimationScreen({ welcome, onContinue }: WelcomeAnimationScreenProps) {
  const [readyToEnter, setReadyToEnter] = useState(false);
  const [greetingIndex, setGreetingIndex] = useState(0);
  const onContinueRef = useRef(onContinue);
  onContinueRef.current = onContinue;

  useEffect(() => {
    if (welcome.provider === 'apple') {
      // Apple multi-language hello animation loops until the user explicitly enters
      setReadyToEnter(true);
      const firstDelay = greetingIndex === 0 ? 2500 : 1850;
      const cycleTimer = setTimeout(() => {
        setGreetingIndex((prev) => (prev + 1) % APPLE_HELLO_GREETINGS.length);
      }, firstDelay);
      return () => clearTimeout(cycleTimer);
    }

    const readyTimer = setTimeout(() => setReadyToEnter(true), 1200);
    const autoTimer = setTimeout(() => onContinueRef.current(), 3400);
    return () => {
      clearTimeout(readyTimer);
      clearTimeout(autoTimer);
    };
  }, [welcome.provider, greetingIndex]);

  if (welcome.provider === 'apple') {
    const activeGreeting = APPLE_HELLO_GREETINGS[greetingIndex];

    return (
      <div className="min-h-screen flex items-center justify-center p-4 sm:p-8 bg-[var(--bg-canvas)] text-[var(--text-primary)] relative overflow-hidden">
        {/* Soft Apple-style ambient halo */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          <div className="w-[480px] h-[480px] rounded-full bg-gradient-to-tr from-cyan-400/18 via-purple-500/15 to-fuchsia-500/12 blur-3xl animate-aurora" />
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="relative z-10 w-full max-w-xl rounded-3xl bg-[var(--bg-surface)]/95 backdrop-blur-xl border border-[var(--border-hairline)] shadow-xl p-8 sm:p-12 text-center space-y-6"
        >
          {/* Apple Icon + iCloud Sync Header */}
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.35 }}
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-secondary)]"
          >
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current" aria-hidden="true">
              <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45z" />
            </svg>
            <span>Signed in with Apple · iCloud Sync</span>
          </motion.div>

          {/* Multi-language Apple "hello" cycling animation until user enters */}
          <div className="min-h-[148px] flex flex-col items-center justify-center">
            <AnimatePresence mode="wait">
              {activeGreeting.isCursiveSvg ? (
                <motion.div
                  key="cursive-hello"
                  initial={{ opacity: 0, scale: 0.94, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 1.04, y: -10 }}
                  transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                  className="w-full flex flex-col items-center gap-2"
                >
                  <svg
                    viewBox="0 0 365 128"
                    className="w-full max-w-[320px] h-auto overflow-visible"
                    aria-label="hello"
                  >
                    <defs>
                      <linearGradient id="appleHelloGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#0ea5e9" />
                        <stop offset="48%" stopColor="#6366f1" />
                        <stop offset="100%" stopColor="#ec4899" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M 36 94 C 52 80 82 38 74 20 C 66 4 52 24 52 102 C 54 78 78 58 92 64 C 102 68 94 96 104 102 C 118 102 144 82 142 66 C 140 54 120 58 118 78 C 116 98 134 106 152 96 C 170 84 198 38 190 18 C 182 4 168 22 168 88 C 168 102 178 106 192 96 C 210 84 238 38 230 18 C 222 4 208 22 208 88 C 208 102 220 106 236 94 C 248 82 256 62 276 62 C 296 62 302 84 288 96 C 274 108 252 100 252 80 C 252 64 272 58 286 68 C 296 76 316 74 336 62"
                      fill="none"
                      stroke="currentColor"
                      strokeOpacity="0.08"
                      strokeWidth="7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M 36 94 C 52 80 82 38 74 20 C 66 4 52 24 52 102 C 54 78 78 58 92 64 C 102 68 94 96 104 102 C 118 102 144 82 142 66 C 140 54 120 58 118 78 C 116 98 134 106 152 96 C 170 84 198 38 190 18 C 182 4 168 22 168 88 C 168 102 178 106 192 96 C 210 84 238 38 230 18 C 222 4 208 22 208 88 C 208 102 220 106 236 94 C 248 82 256 62 276 62 C 296 62 302 84 288 96 C 274 108 252 100 252 80 C 252 64 272 58 286 68 C 296 76 316 74 336 62"
                      pathLength={1}
                      fill="none"
                      stroke="url(#appleHelloGrad)"
                      strokeWidth="6.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="apple-hello-path"
                    />
                  </svg>
                  <span className="text-xs font-medium text-[var(--text-muted)] tracking-wide">
                    {activeGreeting.language}
                  </span>
                </motion.div>
              ) : (
                <motion.div
                  key={activeGreeting.language}
                  initial={{ opacity: 0, y: 14, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -14, scale: 1.04 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="flex flex-col items-center justify-center gap-2 py-3"
                >
                  <span className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-sky-500 via-indigo-500 to-rose-500 bg-clip-text text-transparent leading-tight pb-1">
                    {activeGreeting.word}
                  </span>
                  <span className="text-xs font-medium text-[var(--text-muted)] tracking-wide">
                    {activeGreeting.language}
                  </span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35, duration: 0.45 }}
            className="space-y-2"
          >
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              Welcome, {welcome.userName}
            </h2>
            <p className="text-sm text-[var(--text-secondary)] flex items-center justify-center gap-2">
              <Cloud className="w-4 h-4 text-sky-500 shrink-0" />
              <span>iCloud preferences & notes synced for {welcome.email}</span>
            </p>
          </motion.div>

          {/* Language cycle dots */}
          <div className="flex items-center justify-center gap-1.5" aria-hidden="true">
            {APPLE_HELLO_GREETINGS.map((g, idx) => (
              <span
                key={g.language}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  idx === greetingIndex
                    ? 'w-5 bg-gradient-to-r from-cyan-400 to-purple-500'
                    : 'w-1.5 bg-slate-700/80'
                }`}
              />
            ))}
          </div>

          <div className="pt-1 flex justify-center">
            <button
              type="button"
              onClick={onContinue}
              className="px-6 py-3 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-cyan-500 to-purple-600 hover:opacity-95 transition-opacity inline-flex items-center gap-2 shadow-[0_0_24px_rgba(34,211,238,0.22)]"
            >
              <span>Enter Kortex Workspace</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  // Sign in with Google Workspace Welcome Animation
  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-8 bg-[var(--bg-canvas)] text-[var(--text-primary)] relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 flex items-center justify-center"
      >
        <div className="w-[460px] h-[460px] rounded-full bg-gradient-to-tr from-cyan-500/14 via-emerald-500/10 to-purple-500/14 blur-3xl animate-aurora" />
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-xl rounded-3xl bg-[var(--bg-surface)]/95 backdrop-blur-xl border border-[var(--border-hairline)] shadow-xl p-8 sm:p-10 text-center space-y-6"
      >
        {/* Google 4-color orbiting halo + Avatar/Brand */}
        <div className="relative mx-auto w-24 h-24 flex items-center justify-center">
          <div
            className="absolute inset-0 rounded-full p-[3px] animate-spin-slow"
            style={{
              background:
                'conic-gradient(#4285F4 0deg 90deg, #EA4335 90deg 180deg, #FBBC05 180deg 270deg, #34A853 270deg 360deg)',
            }}
          >
            <div className="w-full h-full rounded-full bg-[var(--bg-surface)]" />
          </div>
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.18, type: 'spring', stiffness: 260, damping: 20 }}
            className="relative z-10 w-18 h-18 rounded-full overflow-hidden flex items-center justify-center bg-[var(--bg-elevated)]"
          >
            {welcome.photoUrl ? (
              <img
                src={welcome.photoUrl}
                alt={welcome.userName}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            ) : (
              <BrandLogo size="lg" />
            )}
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.4 }}
          className="space-y-2"
        >
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Google Account Verified</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            Welcome, {welcome.userName}!
          </h2>
          {welcome.email && (
            <p className="text-xs sm:text-sm text-[var(--text-muted)]">{welcome.email}</p>
          )}
        </motion.div>

        {/* Sequential Workspace App Sync Badges */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          {SYNCED_PILLS.map((appName, idx) => (
            <motion.span
              key={appName}
              initial={{ opacity: 0, y: 8, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ delay: 0.38 + idx * 0.12, duration: 0.3 }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-[var(--text-primary)]"
            >
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              <span>{appName}</span>
            </motion.span>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: readyToEnter ? 1 : 0.7 }}
          transition={{ duration: 0.3 }}
          className="pt-2 flex justify-center"
        >
          <button
            type="button"
            onClick={onContinue}
            className="px-6 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-cyan-500 to-purple-600 hover:opacity-95 transition-opacity inline-flex items-center gap-2 shadow-[0_0_24px_rgba(34,211,238,0.22)]"
          >
            <span>Open Kortex Workspace</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </motion.div>
      </motion.div>
    </div>
  );
}
