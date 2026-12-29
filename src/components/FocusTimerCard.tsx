import { Minus, Pause, Play, Plus, RotateCcw } from 'lucide-react';
import type { FocusTimerState } from '../hooks/useFocusTimer';
import type { ScheduleTask } from '../types/schedule';
import { formatTimer } from '../utils/schedule';

interface FocusTimerCardProps {
  timer: FocusTimerState;
  activeTask: ScheduleTask | null;
  onMarkTaskDone?: (task: ScheduleTask) => void;
}

export function FocusTimerCard({ timer, activeTask, onMarkTaskDone }: FocusTimerCardProps) {
  const ratio =
    timer.totalSeconds > 0
      ? Math.max(0, Math.min(1, 1 - timer.remainingSeconds / timer.totalSeconds))
      : 0;
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - ratio);

  return (
    <section
      aria-label="Focus session timer"
      className="flex flex-col gap-5 rounded-xl border border-[var(--oled-border)] bg-[var(--oled-surface)] p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[var(--oled-text-muted)]">
            {timer.finished
              ? 'Session finished'
              : timer.running
                ? 'Active session'
                : 'Focus timer'}
          </p>
          <h2 className="mt-1 font-display text-lg font-semibold text-[var(--oled-text)] leading-snug">
            {activeTask ? activeTask.title : 'Select a block to focus'}
          </h2>
          {activeTask && (
            <p className="mt-1 font-mono-num text-xs text-[var(--oled-text-muted)]">
              {activeTask.day} · {activeTask.startTime}–{activeTask.endTime} · {activeTask.blockLabel}
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-5">
        <div className="relative h-32 w-32 shrink-0">
          <svg
            viewBox="0 0 132 132"
            className="h-full w-full -rotate-90"
            aria-hidden="true"
          >
            <circle
              cx="66"
              cy="66"
              r={radius}
              fill="none"
              stroke="var(--oled-border-strong)"
              strokeWidth="6"
            />
            <circle
              cx="66"
              cy="66"
              r={radius}
              fill="none"
              stroke="var(--neon)"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-[stroke-dashoffset] duration-200 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span
              data-testid="focus-timer-clock"
              className="font-mono-num text-2xl font-semibold tracking-tight text-[var(--oled-text)]"
            >
              {formatTimer(timer.remainingSeconds)}
            </span>
            <span className="text-[11px] text-[var(--oled-text-dim)]">
              {timer.running ? 'Running' : timer.finished ? 'Done' : 'Ready'}
            </span>
          </div>
        </div>

        <div className="flex flex-1 flex-col gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={timer.toggle}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--neon)] px-4 py-2 text-xs font-semibold text-[#030503] hover:brightness-110 transition-all whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--neon)]"
            >
              {timer.running ? (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{timer.remainingSeconds < timer.totalSeconds && !timer.finished ? 'Resume' : 'Start'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => timer.reset(activeTask ? activeTask.durationMins : undefined)}
              aria-label="Reset focus timer"
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--oled-border-strong)] bg-[var(--oled-elevated)] px-3 py-2 text-xs font-medium text-[var(--oled-text)] hover:border-[var(--neon-soft)] transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => timer.adjustMinutes(-15)}
              aria-label="Subtract 15 minutes"
              className="inline-flex items-center gap-1 rounded-md border border-[var(--oled-border)] px-2.5 py-1.5 text-xs font-mono-num text-[var(--oled-text-muted)] hover:border-[var(--oled-border-strong)] hover:text-[var(--oled-text)] transition-colors cursor-pointer"
            >
              <Minus className="h-3 w-3" aria-hidden="true" />
              <span>15m</span>
            </button>
            <button
              type="button"
              onClick={() => timer.adjustMinutes(15)}
              aria-label="Add 15 minutes"
              className="inline-flex items-center gap-1 rounded-md border border-[var(--oled-border)] px-2.5 py-1.5 text-xs font-mono-num text-[var(--oled-text-muted)] hover:border-[var(--oled-border-strong)] hover:text-[var(--oled-text)] transition-colors cursor-pointer"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              <span>15m</span>
            </button>
          </div>

          {activeTask && !activeTask.completed && onMarkTaskDone && (
            <button
              type="button"
              onClick={() => onMarkTaskDone(activeTask)}
              className="mt-1 self-start text-xs font-medium text-[var(--neon)] hover:underline cursor-pointer"
            >
              Mark block complete
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
