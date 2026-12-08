import { useState } from 'react';
import {
  BookOpen,
  Building2,
  Cloud,
  MapPin,
  Moon,
  Sparkles,
  Sun,
  Trash2,
  TreePine,
  Tv,
  X,
} from 'lucide-react';
import type { ThemeMode, UserPreferences, VipEntitlement } from '../types/kortex';

interface SettingsModalProps {
  isOpen: boolean;
  prefs: UserPreferences;
  vip: VipEntitlement;
  onUpdatePrefs: (patch: Partial<UserPreferences>) => void;
  onReplayGuide: () => void;
  onClearHistory: () => void;
  onOpenVip: () => void;
  onClose: () => void;
}

export function SettingsModal({
  isOpen,
  prefs,
  vip,
  onUpdatePrefs,
  onReplayGuide,
  onClearHistory,
  onOpenVip,
  onClose,
}: SettingsModalProps) {
  const [confirmClear, setConfirmClear] = useState(false);

  if (!isOpen) return null;

  const is12TbVip = vip.isActive && vip.storageGb >= 12000;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Workspace Settings"
    >
      <div className="w-full max-w-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] rounded-3xl shadow-2xl overflow-hidden text-[var(--text-primary)]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-hairline)]">
          <div>
            <h2 className="font-display text-base font-bold">Settings</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Appearance, accessibility, location, and workspace controls
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="p-2 rounded-xl hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="divide-y divide-[var(--border-hairline)] px-6 max-h-[75vh] overflow-y-auto">
          {/* Theme switcher */}
          <div className="py-4 flex flex-col gap-3">
            <div>
              <p className="text-sm font-semibold">Theme</p>
              <p className="text-xs text-[var(--text-muted)]">
                Light, Pure Dark, Neon, or Christmas{is12TbVip ? ' · 12 TB VIP Unlocked' : ''}
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-hairline)]">
              {(
                [
                  { id: 'light', label: 'Light', icon: Sun },
                  { id: 'dark', label: 'Dark', icon: Moon },
                  { id: 'neon', label: 'Neon', icon: Sparkles },
                  { id: 'christmas', label: 'Christmas', icon: TreePine },
                ] as Array<{ id: ThemeMode; label: string; icon: typeof Moon }>
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => onUpdatePrefs({ theme: id })}
                  className={`flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    prefs.theme === id
                      ? id === 'christmas'
                        ? 'bg-gradient-to-r from-rose-600/25 to-emerald-600/25 text-emerald-400 border border-emerald-400/40 shadow-sm'
                        : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border border-sky-500/40 shadow-sm'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Location Access */}
          <div className="py-4 flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-sky-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold">Location Access</p>
                <p className="text-xs text-[var(--text-muted)]">
                  Share browser coordinates for nearby Google Maps results
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={prefs.locationEnabled}
              onChange={(e) => onUpdatePrefs({ locationEnabled: e.target.checked })}
              aria-label="Toggle Location Access"
              className="w-4 h-4 accent-sky-500 cursor-pointer"
            />
          </div>

          {/* Smart TV Mode */}
          <div className="py-4 flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Tv className="w-4 h-4 text-violet-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold">Smart TV Mode</p>
                <p className="text-xs text-[var(--text-muted)]">
                  10-foot viewing scale and high-contrast remote focus rings
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={prefs.tvModeEnabled}
              onChange={(e) => onUpdatePrefs({ tvModeEnabled: e.target.checked })}
              aria-label="Toggle Smart TV Mode"
              className="w-4 h-4 accent-sky-500 cursor-pointer"
            />
          </div>

          {/* Workspace Enterprise Chat */}
          <div className="py-4 flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Building2 className="w-4 h-4 text-sky-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold">Workspace Enterprise Chat</p>
                <p className="text-xs text-[var(--text-muted)]">
                  Enable organization Chat spaces and Keep enterprise notes
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={prefs.enterpriseChatEnabled}
              onChange={(e) => onUpdatePrefs({ enterpriseChatEnabled: e.target.checked })}
              aria-label="Toggle Workspace Enterprise Chat"
              className="w-4 h-4 accent-sky-500 cursor-pointer"
            />
          </div>

          {/* iCloud Sync */}
          <div className="py-4 flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Cloud className="w-4 h-4 text-sky-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold">iCloud Sync</p>
                <p className="text-xs text-[var(--text-muted)]">
                  Mirror workspace settings and preferences across Apple devices
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={prefs.iCloudSyncEnabled}
              onChange={(e) => onUpdatePrefs({ iCloudSyncEnabled: e.target.checked })}
              aria-label="Toggle iCloud Sync"
              className="w-4 h-4 accent-sky-500 cursor-pointer"
            />
          </div>

          {/* VIP Membership summary */}
          <div className="py-4 flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold">VIP Membership & Google Drive</p>
              <p className="text-xs text-[var(--text-muted)]">
                {vip.isActive
                  ? `${vip.planName} · ${vip.storageLabel}${vip.cardLast4 ? ` · Card •••• ${vip.cardLast4}` : ''}`
                  : 'Free Explorer · Google Drive locked'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenVip();
              }}
              className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 transition-colors whitespace-nowrap shrink-0"
            >
              {vip.isActive ? 'Manage VIP' : 'Upgrade VIP'}
            </button>
          </div>

          {/* Welcome Guide Replay */}
          <div className="py-4 flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <BookOpen className="w-4 h-4 text-[var(--text-muted)] mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold">Welcome Guide</p>
                <p className="text-xs text-[var(--text-muted)]">
                  Replay the 5-step Kortex Workspace onboarding tour
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onReplayGuide();
              }}
              className="px-3.5 py-1.5 rounded-xl text-xs font-semibold border border-[var(--border-hairline)] hover:bg-[var(--bg-elevated)] transition-colors whitespace-nowrap shrink-0"
            >
              Replay Guide
            </button>
          </div>

          {/* Clear Chat History with inline two-step confirmation */}
          <div className="py-4 flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Trash2 className="w-4 h-4 text-rose-500 mt-0.5 shrink-0" />
              <div>
                <p className="text-sm font-semibold">Clear Chat History</p>
                <p className="text-xs text-[var(--text-muted)]">
                  Remove all saved conversations from this workspace
                </p>
              </div>
            </div>
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 border border-rose-500/30 hover:bg-rose-500/10 transition-colors whitespace-nowrap shrink-0"
              >
                Clear All
              </button>
            ) : (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-medium border border-[var(--border-hairline)]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClearHistory();
                    setConfirmClear(false);
                    onClose();
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700"
                >
                  Confirm Delete
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
