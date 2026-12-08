import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, X } from 'lucide-react';
import type { PendingWorkspaceAction } from '../types/kortex';

interface WorkspaceActionModalProps {
  action: PendingWorkspaceAction | null;
  onCancel: () => void;
  onCompleted: (resultSummary: string) => void;
}

export function WorkspaceActionModal({
  action,
  onCancel,
  onCompleted,
}: WorkspaceActionModalProps) {
  const [isExecuting, setIsExecuting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!action) return null;

  const handleConfirm = async () => {
    setIsExecuting(true);
    setError(null);
    try {
      const msg = await action.execute();
      onCompleted(msg);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Workspace operation failed.');
    } finally {
      setIsExecuting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Confirm Workspace Action"
    >
      <div className="w-full max-w-md bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-3xl shadow-2xl overflow-hidden text-[var(--text-primary)]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-hairline)]">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-500" />
            <h2 className="font-display text-base font-bold">{action.title}</h2>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel action"
            className="p-2 rounded-xl hover:bg-[var(--bg-elevated)] text-[var(--text-muted)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-sm text-[var(--text-secondary)]">{action.description}</p>
          <ul className="p-3.5 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)] space-y-1.5 text-xs text-[var(--text-primary)]">
            {action.payloadSummary.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>

          {error && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={isExecuting}
              onClick={onCancel}
              className="px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--border-hairline)] hover:bg-[var(--bg-elevated)]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={isExecuting}
              onClick={handleConfirm}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-gradient-to-r from-sky-500 to-violet-600 hover:opacity-95 flex items-center gap-1.5"
            >
              {isExecuting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              Confirm & Execute
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
