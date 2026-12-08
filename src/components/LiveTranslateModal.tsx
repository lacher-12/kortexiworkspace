import { useEffect, useRef, useState } from 'react';
import { Languages, Mic, MicOff, Volume2, X } from 'lucide-react';
import { float32ToBase64Pcm16, Pcm24kPlayer } from '../services/audioLiveTranslate';

interface LiveTranslateModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const TARGET_LANGUAGES = [
  { code: 'es', label: 'Spanish' },
  { code: 'fr', label: 'French' },
  { code: 'de', label: 'German' },
  { code: 'si', label: 'Sinhala' },
  { code: 'ta', label: 'Tamil' },
  { code: 'hi', label: 'Hindi' },
  { code: 'ja', label: 'Japanese' },
  { code: 'ko', label: 'Korean' },
  { code: 'zh', label: 'Chinese' },
  { code: 'ar', label: 'Arabic' },
  { code: 'pt', label: 'Portuguese' },
  { code: 'it', label: 'Italian' },
];

export function LiveTranslateModal({ isOpen, onClose }: LiveTranslateModalProps) {
  const [targetLang, setTargetLang] = useState('es');
  const [isStreaming, setIsStreaming] = useState(false);
  const [statusLabel, setStatusLabel] = useState('Ready to translate');
  const [inputTranscripts, setInputTranscripts] = useState<string[]>([]);
  const [outputTranscripts, setOutputTranscripts] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const playerRef = useRef<Pcm24kPlayer | null>(null);

  const stopSession = () => {
    setIsStreaming(false);
    setStatusLabel('Ready to translate');
    try {
      processorRef.current?.disconnect();
      processorRef.current = null;
    } catch {
      // ignore
    }
    try {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    } catch {
      // ignore
    }
    if (inputCtxRef.current && inputCtxRef.current.state !== 'closed') {
      void inputCtxRef.current.close();
    }
    inputCtxRef.current = null;

    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    playerRef.current?.dispose();
    playerRef.current = null;
  };

  useEffect(() => {
    if (!isOpen) {
      stopSession();
    }
    return () => {
      stopSession();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const startSession = async () => {
    setError(null);
    setStatusLabel('Connecting microphone & translator...');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const customWsBase = import.meta.env.VITE_LIVE_WS_URL?.trim();
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const wsUrl = customWsBase
        ? `${customWsBase.replace(/\/$/, '')}/ws/live-translate?targetLang=${encodeURIComponent(targetLang)}`
        : `${protocol}//${window.location.host}/ws/live-translate?targetLang=${encodeURIComponent(targetLang)}`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      const player = new Pcm24kPlayer();
      playerRef.current = player;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      inputCtxRef.current = inputCtx;

      let opened = false;

      ws.onopen = () => {
        opened = true;
        setIsStreaming(true);
        setStatusLabel('Listening & translating live');
        const source = inputCtx.createMediaStreamSource(stream);
        const processor = inputCtx.createScriptProcessor(4096, 1, 1);
        processorRef.current = processor;

        processor.onaudioprocess = (event) => {
          if (ws.readyState !== WebSocket.OPEN) return;
          const base64 = float32ToBase64Pcm16(event.inputBuffer.getChannelData(0));
          ws.send(JSON.stringify({ audio: base64 }));
        };

        source.connect(processor);
        processor.connect(inputCtx.destination);
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data) as {
            audio?: string;
            inputTranscript?: string;
            outputTranscript?: string;
            interrupted?: boolean;
            error?: string;
          };
          if (msg.error) {
            setError(msg.error);
            stopSession();
            return;
          }
          if (msg.interrupted) {
            player.interrupt();
          }
          if (msg.inputTranscript) {
            setInputTranscripts((prev) => [...prev.slice(-8), msg.inputTranscript!]);
          }
          if (msg.outputTranscript) {
            setOutputTranscripts((prev) => [...prev.slice(-8), msg.outputTranscript!]);
          }
          if (msg.audio) {
            player.enqueueBase64Pcm24k(msg.audio);
          }
        } catch {
          // ignore malformed messages
        }
      };

      ws.onerror = () => {
        if (!opened && window.location.hostname.endsWith('netlify.app')) {
          setError(
            'Live audio WebSockets are not supported directly on Netlify serverless hosting. Set VITE_LIVE_WS_URL to your Node backend URL to enable live speech translation.'
          );
        } else {
          setError('WebSocket connection error during live translation.');
        }
        stopSession();
      };

      ws.onclose = () => {
        setIsStreaming(false);
        setStatusLabel('Disconnected');
      };
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Microphone permission is required for live speech translation.'
      );
      stopSession();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Live Speech Translation"
    >
      <div className="w-full max-w-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-3xl shadow-2xl overflow-hidden text-[var(--text-primary)]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-hairline)]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <Languages className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold">Live Speech Translation</h2>
              <p className="text-xs text-[var(--text-muted)]">{statusLabel}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              stopSession();
              onClose();
            }}
            aria-label="Close live translation"
            className="p-2 rounded-xl hover:bg-[var(--bg-elevated)] text-[var(--text-muted)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <label className="text-xs font-semibold text-[var(--text-secondary)]">
              Translate spoken audio into:
            </label>
            <select
              value={targetLang}
              disabled={isStreaming}
              onChange={(e) => setTargetLang(e.target.value)}
              className="px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-elevated)] border border-[var(--border-hairline)] focus:outline-none focus:ring-2 focus:ring-sky-500 disabled:opacity-60"
            >
              {TARGET_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label}
                </option>
              ))}
            </select>
          </div>

          {/* Live Transcripts */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] min-h-[140px] space-y-2">
              <p className="text-xs font-semibold text-[var(--text-muted)]">Heard Speech</p>
              <div className="text-xs text-[var(--text-primary)] space-y-1 max-h-36 overflow-y-auto">
                {inputTranscripts.length === 0 ? (
                  <p className="text-[var(--text-muted)]">Speak into your microphone to begin...</p>
                ) : (
                  inputTranscripts.map((t, i) => <p key={i}>{t}</p>)
                )}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] min-h-[140px] space-y-2">
              <p className="text-xs font-semibold text-sky-600 dark:text-sky-400 flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5" />
                Translated Audio & Text
              </p>
              <div className="text-xs text-[var(--text-primary)] space-y-1 max-h-36 overflow-y-auto">
                {outputTranscripts.length === 0 ? (
                  <p className="text-[var(--text-muted)]">Translated speech will stream here...</p>
                ) : (
                  outputTranscripts.map((t, i) => <p key={i}>{t}</p>)
                )}
              </div>
            </div>
          </div>

          {error && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            {isStreaming ? (
              <button
                type="button"
                onClick={stopSession}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-rose-600 text-white hover:bg-rose-700 transition-colors flex items-center gap-2"
              >
                <MicOff className="w-4 h-4" />
                Stop Translation
              </button>
            ) : (
              <button
                type="button"
                onClick={startSession}
                className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-sky-500 to-violet-600 hover:opacity-95 transition-opacity flex items-center gap-2"
              >
                <Mic className="w-4 h-4" />
                Start Live Translation
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
