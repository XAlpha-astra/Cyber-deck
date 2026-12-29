import { Check, Pencil, Play } from 'lucide-react';
import {
  CATEGORY_LABELS,
  DAY_META,
  type DayOfWeek,
  type ScheduleTask,
} from '../types/schedule';
import { WEDNESDAY_ORDER, formatDuration } from '../utils/schedule';

interface TaskCardProps {
  task: ScheduleTask;
  compact?: boolean;
  isActiveTimer?: boolean;
  hasConflict?: boolean;
  onToggleComplete: (task: ScheduleTask) => void;
  onEdit: (task: ScheduleTask) => void;
  onQuickMoveDay: (task: ScheduleTask, nextDay: DayOfWeek) => void;
  onFocusTask: (task: ScheduleTask) => void;
  draggable?: boolean;
  onDragStart?: (e: React.DragEvent, task: ScheduleTask) => void;
}

export function TaskCard({
  task,
  compact = false,
  isActiveTimer = false,
  hasConflict = false,
  onToggleComplete,
  onEdit,
  onQuickMoveDay,
  onFocusTask,
  draggable = false,
  onDragStart,
}: TaskCardProps) {
  return (
    <article
      draggable={draggable}
      onDragStart={onDragStart ? (e) => onDragStart(e, task) : undefined}
      data-testid={`task-card-${task.id}`}
      className={`group rounded-xl border transition-colors ${
        compact ? 'p-3' : 'p-4 sm:p-5'
      } ${
        isActiveTimer
          ? 'border-[var(--neon-soft)] bg-[#0b170f]'
          : task.completed
            ? 'border-[#121f16] bg-[#060a07]'
            : 'border-[var(--oled-border)] bg-[var(--oled-surface)] hover:border-[var(--oled-border-strong)] hover:bg-[var(--oled-surface-hover)]'
      } ${draggable ? 'cursor-grab active:cursor-grabbing' : ''}`}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => onToggleComplete(task)}
          aria-pressed={task.completed}
          aria-label={`${task.completed ? 'Mark incomplete' : 'Mark complete'}: ${task.title}`}
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--neon)] ${
            task.completed
              ? 'border-[var(--neon)] bg-[var(--neon)] text-[#030503]'
              : 'border-[#2c4d36] bg-transparent text-transparent hover:border-[var(--neon-soft)]'
          }`}
        >
          <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono-num text-[11px] text-[var(--oled-text-muted)]">
            <span>{task.blockLabel}</span>
            <span aria-hidden="true">·</span>
            <span>
              {task.startTime}–{task.endTime}
            </span>
            <span aria-hidden="true">·</span>
            <span>{formatDuration(task.durationMins)}</span>
            {hasConflict && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-sans font-medium text-amber-400">Overlap</span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => onEdit(task)}
            className="mt-1.5 block w-full text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--neon)] rounded"
          >
            <h3
              className={`font-display font-semibold leading-snug ${
                compact ? 'text-[13px]' : 'text-[15px] sm:text-base'
              } ${
                task.completed
                  ? 'line-through text-[var(--oled-text-dim)]'
                  : 'text-[var(--oled-text)] group-hover:text-[var(--neon)] transition-colors'
              }`}
            >
              {task.title}
            </h3>
          </button>

          {!compact && task.description && (
            <p
              className={`mt-1.5 text-sm leading-relaxed ${
                task.completed ? 'text-[var(--oled-text-dim)]' : 'text-[var(--oled-text-muted)]'
              }`}
            >
              {task.description}
            </p>
          )}

          {!compact && task.notes && (
            <p className="mt-2 font-mono-num text-xs text-[var(--neon-soft)] truncate">
              Note: {task.notes}
            </p>
          )}

          <div
            className={`flex flex-wrap items-center justify-between gap-x-3 gap-y-2 ${
              compact ? 'mt-2.5 pt-2 border-t border-[#121e16]' : 'mt-3.5 pt-3 border-t border-[#121e16]'
            }`}
          >
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              {!compact && (
                <span className="text-xs text-[var(--oled-text-dim)] truncate">
                  {CATEGORY_LABELS[task.category]}
                </span>
              )}
              <label className="sr-only" htmlFor={`move-${task.id}`}>
                Move {task.title} to day
              </label>
              <select
                id={`move-${task.id}`}
                value={task.day}
                onChange={(e) => onQuickMoveDay(task, e.target.value as DayOfWeek)}
                className="rounded-md border border-[var(--oled-border)] bg-[#050806] px-2 py-1 text-[11px] font-medium text-[var(--oled-text-muted)] hover:border-[var(--oled-border-strong)] hover:text-[var(--oled-text)] focus:border-[var(--neon-soft)] focus:outline-none cursor-pointer"
              >
                {WEDNESDAY_ORDER.map((d) => (
                  <option key={d} value={d} className="bg-[#080e0a] text-[#e6f2e8]">
                    {compact ? DAY_META[d].short : d}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => onFocusTask(task)}
                aria-label={`Start focus timer for ${task.title}`}
                className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isActiveTimer
                    ? 'text-[var(--neon)] bg-[var(--neon-tint)]'
                    : 'text-[var(--oled-text-muted)] hover:text-[var(--neon)] hover:bg-[var(--neon-tint)]'
                }`}
              >
                <Play className="h-3 w-3" aria-hidden="true" />
                {!compact && <span>Focus</span>}
              </button>
              <button
                type="button"
                onClick={() => onEdit(task)}
                aria-label={`Edit ${task.title}`}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-[var(--oled-text-muted)] hover:text-[var(--oled-text)] hover:bg-[#101c14] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Pencil className="h-3 w-3" aria-hidden="true" />
                {!compact && <span>Edit</span>}
              </button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
