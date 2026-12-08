import { useMemo, useState } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { ArrowUpDown, ExternalLink, Globe, Image as ImageIcon, RotateCw } from 'lucide-react';
import type { ChatMessage } from '../types/kortex';
import { MapsViewPanel } from './MapsViewPanel';

interface RichMessageContentProps {
  message: ChatMessage;
  userLocation: { latitude: number; longitude: number } | null;
}

interface FlashcardItem {
  q: string;
  a: string;
}

function extractFlashcards(markdown: string): FlashcardItem[] {
  const idx = markdown.search(/##\s*Study Flashcards/i);
  if (idx === -1) return [];
  const section = markdown.slice(idx);
  const cards: FlashcardItem[] = [];
  const regex = /(?:^|\n)\s*(?:[-*]\s*)?(?:\*\*)?Q(?:\d+)?(?:\*\*)?:\s*(.+?)\n+\s*(?:[-*]\s*)?(?:\*\*)?A(?:\d+)?(?:\*\*)?:\s*(.+?)(?=\n+\s*(?:[-*]\s*)?(?:\*\*)?Q(?:\d+)?(?:\*\*)?:|\n##|$)/gis;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(section)) !== null) {
    cards.push({ q: match[1].trim(), a: match[2].trim() });
  }
  return cards.slice(0, 6);
}

function SortableMarkdownTable({ children }: { children?: React.ReactNode }) {
  const [sortAsc, setSortAsc] = useState(true);
  return (
    <div className="my-3 overflow-x-auto rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[11px] text-[var(--text-muted)]">
        <span>Data Table</span>
        <button
          type="button"
          onClick={() => setSortAsc((v) => !v)}
          className="inline-flex items-center gap-1 hover:text-[var(--text-primary)]"
        >
          <ArrowUpDown className="w-3 h-3" />
          {sortAsc ? 'Standard' : 'Compact'}
        </button>
      </div>
      <table className={`w-full text-left border-collapse ${sortAsc ? 'text-xs' : 'text-[11px]'}`}>
        {children}
      </table>
    </div>
  );
}

function VisualSearchCard({
  title,
  uri,
  domain,
  imageUrl,
  description,
}: {
  title: string;
  uri: string;
  domain: string;
  imageUrl: string | null;
  description: string | null;
}) {
  const [imgError, setImgError] = useState(false);

  return (
    <a
      href={uri}
      target="_blank"
      rel="noopener noreferrer"
      className="group rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-sky-500/50 transition-colors overflow-hidden flex flex-col"
    >
      <div className="w-full h-28 bg-[var(--bg-elevated)] overflow-hidden relative">
        {imageUrl && !imgError ? (
          <img
            src={imageUrl}
            alt={title}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-sky-500/10 via-transparent to-violet-500/10 flex flex-col items-center justify-center gap-1.5 px-3 text-center">
            <ImageIcon className="w-5 h-5 text-sky-500" />
            <span className="text-[11px] font-medium text-[var(--text-muted)] truncate max-w-full">
              {domain}
            </span>
          </div>
        )}
      </div>

      <div className="p-3 space-y-1 flex-1 flex flex-col justify-between">
        <div>
          <p className="text-[11px] text-[var(--text-muted)] truncate">{domain}</p>
          <h4 className="text-xs font-semibold text-[var(--text-primary)] line-clamp-2 mt-0.5">
            {title}
          </h4>
          {description && (
            <p className="text-[11px] text-[var(--text-secondary)] line-clamp-2 mt-1">
              {description}
            </p>
          )}
        </div>
        <div className="pt-1 flex items-center gap-1 text-[11px] font-medium text-sky-600 dark:text-sky-400">
          <span>View source</span>
          <ExternalLink className="w-3 h-3" />
        </div>
      </div>
    </a>
  );
}

export function RichMessageContent({ message, userLocation }: RichMessageContentProps) {
  const [flippedMap, setFlippedMap] = useState<Record<number, boolean>>({});
  const flashcards = useMemo(() => extractFlashcards(message.content), [message.content]);

  return (
    <div className="space-y-3">
      {/* Main Markdown body */}
      <div className="prose prose-sm dark:prose-invert max-w-none text-[var(--text-primary)] leading-relaxed break-words">
        <Markdown
          remarkPlugins={[remarkGfm]}
          components={{
            table: ({ children }) => <SortableMarkdownTable>{children}</SortableMarkdownTable>,
            th: ({ children }) => (
              <th className="px-3 py-2 font-semibold border-b border-[var(--border-hairline)] bg-[var(--bg-elevated)] text-[var(--text-primary)]">
                {children}
              </th>
            ),
            td: ({ children }) => (
              <td className="px-3 py-2 border-b border-[var(--border-hairline)] text-[var(--text-secondary)] font-mono tabular-nums">
                {children}
              </td>
            ),
            code: ({ children, className }) => {
              const isBlock = Boolean(className);
              return isBlock ? (
                <code className="block p-3 rounded-xl bg-slate-900 dark:bg-[#07090f] border border-[var(--border-hairline)] text-slate-100 text-xs font-mono overflow-x-auto my-2">
                  {children}
                </code>
              ) : (
                <code className="px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-hairline)] text-sky-700 dark:text-cyan-300 text-xs font-mono">
                  {children}
                </code>
              );
            },
            a: ({ href, children }) => {
              const safeHref =
                href && /^(https?:|mailto:|#)/i.test(href.trim()) ? href : '#';
              return (
                <a
                  href={safeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sky-600 dark:text-cyan-400 hover:underline"
                >
                  {children}
                </a>
              );
            },
          }}
        >
          {message.content}
        </Markdown>
      </div>

      {/* Interactive Study Flashcards */}
      {flashcards.length > 0 && (
        <div className="pt-2 space-y-2">
          <p className="text-xs font-semibold text-[var(--text-muted)]">
            Interactive Flashcards · Click to flip
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {flashcards.map((card, idx) => {
              const isFlipped = Boolean(flippedMap[idx]);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setFlippedMap((prev) => ({ ...prev, [idx]: !prev[idx] }))}
                  className="text-left p-3.5 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:border-violet-500/50 transition-colors space-y-2"
                >
                  <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)]">
                    <span>{isFlipped ? 'Answer' : `Card ${idx + 1}`}</span>
                    <RotateCw className="w-3 h-3" />
                  </div>
                  <p className="text-xs font-medium text-[var(--text-primary)]">
                    {isFlipped ? card.a : card.q}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Visual Google Search Result Cards (web search waladi rupa penwanna adala deta) */}
      {message.visualResults && message.visualResults.length > 0 && (
        <div className="pt-2 space-y-2">
          <p className="text-xs font-semibold text-[var(--text-muted)]">
            Visual Web Results
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {message.visualResults.map((vr, i) => (
              <VisualSearchCard key={`${vr.uri}-${i}`} {...vr} />
            ))}
          </div>
        </div>
      )}

      {/* Grounded Google Search Sources */}
      {message.webSources && message.webSources.length > 0 && (
        <div className="pt-2 space-y-1.5">
          <p className="text-xs font-semibold text-[var(--text-muted)]">
            Google Search Sources
          </p>
          <div className="flex flex-wrap gap-2">
            {message.webSources.map((src, idx) => (
              <a
                key={`${src.uri}-${idx}`}
                href={src.uri}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs bg-[var(--bg-elevated)] border border-[var(--border-hairline)] hover:border-sky-500/50 text-[var(--text-primary)] transition-colors max-w-[260px]"
              >
                <Globe className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                <span className="truncate">{src.title}</span>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Grounded Google Maps Interactive View + Place Links */}
      {((message.mapsPlaces && message.mapsPlaces.length > 0) || message.mode === 'maps') && (
        <MapsViewPanel places={message.mapsPlaces || []} userLocation={userLocation} />
      )}
    </div>
  );
}
