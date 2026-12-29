import { useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  CloudOff,
  Download,
  Github,
  LogIn,
  LogOut,
  RefreshCw,
  RotateCcw,
  Upload,
} from 'lucide-react';
import type {
  NeonIntensity,
  ScheduleTask,
  UserPreferences,
  WeekStartDay,
} from '../types/schedule';
import { exportScheduleCsv, exportScheduleMarkdown } from '../utils/schedule';

interface SettingsViewProps {
  user: User | null;
  emailVerified: boolean;
  authBusy: boolean;
  syncMessage: string;
  syncTone: 'info' | 'error';
  preferences: UserPreferences;
  tasks: ScheduleTask[];
  onSignInGoogle: () => void;
  onSignInGitHub: () => void;
  onRefreshVerification: () => void;
  onSignOut: () => void;
  onPushLocalToCloud: () => void;
  onChangePreferences: (next: Partial<UserPreferences>) => void;
  onResetWeek: () => void;
  onRestoreDefaults: () => void;
}

export function SettingsView({
  user,
  emailVerified,
  authBusy,
  syncMessage,
  syncTone,
  preferences,
  tasks,
  onSignInGoogle,
  onSignInGitHub,
  onRefreshVerification,
  onSignOut,
  onPushLocalToCloud,
  onChangePreferences,
  onResetWeek,
  onRestoreDefaults,
}: SettingsViewProps) {
  const [confirmRestore, setConfirmRestore] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="border-b border-[var(--oled-border)] pb-5">
        <p className="font-mono-num text-xs text-[var(--oled-text-muted)]">
          Display, week layout, exports, and cloud sync
        </p>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--oled-text)]">
          Settings
        </h1>
      </div>

      {/* Cloud Sync */}
      <section
        aria-label="Cloud sync"
        className="rounded-xl border border-[var(--oled-border)] bg-[var(--oled-surface)] p-5 space-y-5"
      >
        <div className="flex items-start gap-3">
          {user && emailVerified ? (
            <Cloud className="h-5 w-5 text-[var(--neon)] shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <CloudOff className="h-5 w-5 text-[var(--oled-text-dim)] shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base font-semibold text-[var(--oled-text)]">
              Cloud Sync
            </h2>
            <p className="mt-1 text-sm text-[var(--oled-text-muted)] leading-relaxed">
              {user
                ? emailVerified
                  ? `Signed in as ${user.displayName || user.email}. Changes sync live across devices.`
                  : `Signed in as ${user.displayName || user.email || 'GitHub user'}. Verify your primary email on your provider account to unlock cloud writes.`
                : 'Currently saving locally in this browser. Sign in with GitHub or Google to sync your schedule across devices.'}
            </p>
          </div>
        </div>

        {syncMessage && (
          <div
            role={syncTone === 'error' ? 'alert' : 'status'}
            className={`flex items-start gap-2 rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed ${
              syncTone === 'error'
                ? 'border-amber-500/40 bg-amber-950/30 text-amber-200'
                : 'border-[var(--oled-border-strong)] bg-[#050b07] text-[var(--neon-soft)]'
            }`}
          >
            {syncTone === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[var(--neon)]" aria-hidden="true" />
            )}
            <span className="break-words">{syncMessage}</span>
          </div>
        )}

        {!user ? (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              disabled={authBusy}
              onClick={onSignInGitHub}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--neon)] px-4 py-2.5 text-xs font-semibold text-[#030503] hover:brightness-110 disabled:opacity-50 cursor-pointer"
            >
              <Github className="h-4 w-4" aria-hidden="true" />
              <span>{authBusy ? 'Signing in...' : 'Sign in with GitHub'}</span>
            </button>

            <button
              type="button"
              disabled={authBusy}
              onClick={onSignInGoogle}
              className="inline-flex items-center gap-2 rounded-lg border border-[var(--oled-border-strong)] bg-[var(--oled-elevated)] px-4 py-2.5 text-xs font-semibold text-[var(--oled-text)] hover:border-[var(--neon-soft)] disabled:opacity-50 cursor-pointer"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>{authBusy ? 'Signing in...' : 'Sign in with Google'}</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-2.5">
            {!emailVerified && (
              <button
                type="button"
                disabled={authBusy}
                onClick={onRefreshVerification}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--neon)] px-3.5 py-2 text-xs font-semibold text-[#030503] hover:brightness-110 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Check verification status</span>
              </button>
            )}

            {emailVerified && (
              <button
                type="button"
                onClick={onPushLocalToCloud}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--neon-soft)] bg-[var(--neon-tint)] px-3.5 py-2 text-xs font-semibold text-[var(--neon)] hover:bg-[var(--neon)]/20 cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Overwrite Cloud with Current View</span>
              </button>
            )}

            <button
              type="button"
              disabled={authBusy}
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--oled-border-strong)] px-3.5 py-2 text-xs font-medium text-[var(--oled-text)] hover:border-[var(--neon-soft)] cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        )}
      </section>

      {/* Workspace Preferences */}
      <section
        aria-label="Workspace preferences"
        className="rounded-xl border border-[var(--oled-border)] bg-[var(--oled-surface)] p-5 space-y-5"
      >
        <h2 className="font-display text-base font-semibold text-[var(--oled-text)]">
          Workspace Preferences
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label htmlFor="pref-week-start" className="block text-xs font-medium text-[var(--oled-text-muted)] mb-2">
              Week starts on
            </label>
            <select
              id="pref-week-start"
              value={preferences.weekStartDay}
              onChange={(e) =>
                onChangePreferences({ weekStartDay: e.target.value as WeekStartDay })
              }
              className="w-full rounded-lg border border-[var(--oled-border-strong)] bg-[#040705] px-3 py-2.5 text-sm text-[var(--oled-text)] focus:border-[var(--neon)] focus:outline-none cursor-pointer"
            >
              <option value="Wednesday" className="bg-[#080e0a]">Wednesday (default)</option>
              <option value="Monday" className="bg-[#080e0a]">Monday</option>
              <option value="Sunday" className="bg-[#080e0a]">Sunday</option>
            </select>
          </div>

          <div>
            <label htmlFor="pref-timer" className="block text-xs font-medium text-[var(--oled-text-muted)] mb-2">
              Default focus timer (minutes)
            </label>
            <input
              id="pref-timer"
              type="number"
              min={5}
              max={240}
              step={5}
              value={preferences.timerMinutes}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (!Number.isNaN(v)) {
                  onChangePreferences({ timerMinutes: Math.max(5, Math.min(240, v)) });
                }
              }}
              className="w-full rounded-lg border border-[var(--oled-border-strong)] bg-[#040705] px-3 py-2.5 font-mono-num text-sm text-[var(--oled-text)] focus:border-[var(--neon)] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <span className="block text-xs font-medium text-[var(--oled-text-muted)] mb-2">
            OLED green neon accent intensity
          </span>
          <div className="inline-flex rounded-lg border border-[var(--oled-border)] bg-[#040705] p-1 gap-1">
            {(['subtle', 'standard', 'vivid'] as NeonIntensity[]).map((level) => {
              const active = preferences.neonIntensity === level;
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => onChangePreferences({ neonIntensity: level })}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--neon)] text-[#030503]'
                      : 'text-[var(--oled-text-muted)] hover:text-[var(--oled-text)]'
                  }`}
                >
                  {level}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Exports & Reset */}
      <section
        aria-label="Exports and schedule reset"
        className="rounded-xl border border-[var(--oled-border)] bg-[var(--oled-surface)] p-5 space-y-4"
      >
        <h2 className="font-display text-base font-semibold text-[var(--oled-text)]">
          Export &amp; Reset
        </h2>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              downloadFile(
                exportScheduleMarkdown(tasks, preferences.weekStartDay),
                'cyber-deck-schedule.md',
                'text/markdown;charset=utf-8'
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--oled-border-strong)] bg-[var(--oled-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--oled-text)] hover:border-[var(--neon-soft)] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export Markdown</span>
          </button>

          <button
            type="button"
            onClick={() =>
              downloadFile(
                exportScheduleCsv(tasks, preferences.weekStartDay),
                'cyber-deck-schedule.csv',
                'text/csv;charset=utf-8'
              )
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--oled-border-strong)] bg-[var(--oled-elevated)] px-3.5 py-2 text-xs font-medium text-[var(--oled-text)] hover:border-[var(--neon-soft)] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>

        <div className="border-t border-[var(--oled-border)] pt-4 flex flex-wrap items-center gap-3">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--oled-border-strong)] px-3.5 py-2 text-xs font-medium text-[var(--oled-text-muted)] hover:text-[var(--oled-text)] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Uncheck All Completions</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetWeek();
                  setConfirmReset(false);
                }}
                className="rounded-lg bg-[var(--neon)] px-3 py-2 text-xs font-semibold text-[#030503] cursor-pointer"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="text-xs text-[var(--oled-text-muted)] px-2 py-2 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}

          {!confirmRestore ? (
            <button
              type="button"
              onClick={() => setConfirmRestore(true)}
              className="rounded-lg px-3 py-2 text-xs font-medium text-red-400 hover:bg-red-950/35 transition-colors cursor-pointer"
            >
              Restore Default Wednesday Schedule
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onRestoreDefaults();
                  setConfirmRestore(false);
                }}
                className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-500 cursor-pointer"
              >
                Confirm Restore
              </button>
              <button
                type="button"
                onClick={() => setConfirmRestore(false)}
                className="text-xs text-[var(--oled-text-muted)] px-2 py-2 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
