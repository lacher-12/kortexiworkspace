import { useEffect, useRef, useState } from 'react';
import lottie, { type AnimationItem } from 'lottie-web';
import { Loader2, Search, Sparkles, Upload, X } from 'lucide-react';
import { appleSmartMatchLottieData, type LottieAnimationData } from '../data/appleSmartMatchLottie';
import type { Conversation } from '../types/kortex';

interface SmartMatchModalProps {
  isOpen: boolean;
  isAppleUser?: boolean;
  conversations: Conversation[];
  workspaceNotes: Array<{ id: string; title: string; snippet: string; source: string }>;
  onSelectConversation: (convId: string) => void;
  onClose: () => void;
}

interface RankedMatch {
  id: string;
  title: string;
  snippet: string;
  source: string;
  score: number;
}

const CUSTOM_APPLE_LOTTIE_URL = import.meta.env.VITE_APPLE_SMART_MATCH_LOTTIE_URL as
  | string
  | undefined;

export function SmartMatchModal({
  isOpen,
  isAppleUser = false,
  conversations,
  workspaceNotes,
  onSelectConversation,
  onClose,
}: SmartMatchModalProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<RankedMatch[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [customLottieData, setCustomLottieData] = useState<LottieAnimationData | null>(null);
  const [lottieLabel, setLottieLabel] = useState<string>('Apple Intelligence Match Active');

  const lottieContainerRef = useRef<HTMLDivElement | null>(null);
  const lottieAnimRef = useRef<AnimationItem | null>(null);
  const lottieFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen || !isAppleUser || !CUSTOM_APPLE_LOTTIE_URL) return;
    let cancelled = false;
    fetch(CUSTOM_APPLE_LOTTIE_URL)
      .then((res) => (res.ok ? res.json() : null))
      .then((json: LottieAnimationData | null) => {
        if (!cancelled && json && typeof json === 'object' && Array.isArray(json.layers)) {
          setCustomLottieData(json);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isOpen, isAppleUser]);

  useEffect(() => {
    if (!isOpen || !isAppleUser || !lottieContainerRef.current) return;

    lottieAnimRef.current?.destroy();
    const anim = lottie.loadAnimation({
      container: lottieContainerRef.current,
      renderer: 'svg',
      loop: true,
      autoplay: true,
      animationData: customLottieData || appleSmartMatchLottieData,
    });
    lottieAnimRef.current = anim;

    return () => {
      anim.destroy();
      lottieAnimRef.current = null;
    };
  }, [isOpen, isAppleUser, customLottieData]);

  useEffect(() => {
    if (lottieAnimRef.current) {
      lottieAnimRef.current.setSpeed(isSearching ? 1.85 : 1);
    }
  }, [isSearching]);

  const handleLoadLottieJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as LottieAnimationData;
        if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.layers)) {
          setError('Selected file is not a valid Lottie JSON animation.');
          return;
        }
        setCustomLottieData(parsed);
        setLottieLabel(file.name.replace(/\.json$/i, ''));
        setError(null);
      } catch {
        setError('Could not parse Lottie JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  if (!isOpen) return null;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setError(null);
    setIsSearching(true);

    try {
      const items = [
        ...conversations.map((c) => ({
          id: `conv:${c.id}`,
          title: c.title,
          snippet: c.messages.map((m) => m.content).join(' ').slice(0, 600) || 'Empty thread',
          source: `Chat · ${c.mode}`,
        })),
        ...workspaceNotes,
      ];

      if (items.length === 0) {
        setError('Start a conversation or attach Workspace items first to search across them.');
        setIsSearching(false);
        return;
      }

      const resp = await fetch('/api/embed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: query.trim(), items }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Semantic search failed.');
      }
      setResults(data.results || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to perform semantic match.');
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Smart Search and Match"
    >
      <div className="w-full max-w-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-3xl shadow-2xl overflow-hidden text-[var(--text-primary)]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-hairline)]">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-violet-500" />
            <div>
              <h2 className="font-display text-base font-bold">Smart Search & Match</h2>
              <p className="text-xs text-[var(--text-muted)]">
                Rank chats and Workspace context by semantic similarity
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Smart Search"
            className="p-2 rounded-xl hover:bg-[var(--bg-elevated)] text-[var(--text-muted)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {isAppleUser && (
            <div className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  ref={lottieContainerRef}
                  aria-label="Apple Smart Match animation"
                  className="w-14 h-14 shrink-0 rounded-xl overflow-hidden bg-gradient-to-br from-cyan-500/15 via-indigo-500/15 to-purple-500/15 flex items-center justify-center"
                />
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                    {lottieLabel}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] truncate">
                    {isSearching
                      ? 'Matching across your chats & iCloud context...'
                      : 'Apple ID semantic match visual ready'}
                  </p>
                </div>
              </div>

              <input
                ref={lottieFileInputRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                onChange={handleLoadLottieJson}
              />
              <button
                type="button"
                onClick={() => lottieFileInputRef.current?.click()}
                title="Load exported Lottie .json animation"
                className="px-2.5 py-1.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-cyan-400/40 text-[11px] font-medium text-[var(--text-secondary)] inline-flex items-center gap-1.5 shrink-0 transition-colors"
              >
                <Upload className="w-3 h-3 text-cyan-400" />
                Load .json
              </button>
            </div>
          )}

          <form onSubmit={handleSearch} className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by meaning, topic, or concept..."
                className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
            <button
              type="submit"
              disabled={isSearching}
              className="px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-sky-500 to-violet-600 hover:opacity-95 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Match'}
            </button>
          </form>

          {error && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>
          )}

          <div className="space-y-2 max-h-72 overflow-y-auto">
            {results.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => {
                  if (r.id.startsWith('conv:')) {
                    onSelectConversation(r.id.replace('conv:', ''));
                    onClose();
                  }
                }}
                className="w-full text-left p-3.5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] hover:border-sky-500/40 transition-colors space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold truncate">{r.title}</span>
                  <span className="text-xs font-mono tabular-nums text-sky-600 dark:text-sky-400 shrink-0">
                    {(r.score * 100).toFixed(1)}% match
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)]">{r.source}</p>
                <p className="text-xs text-[var(--text-secondary)] line-clamp-2">{r.snippet}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
