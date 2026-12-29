import { useState } from 'react';
import { Plus, RotateCcw, Search, X } from 'lucide-react';
import {
  CATEGORY_LABELS,
  DAY_META,
  type DayOfWeek,
  type FilterState,
  type ScheduleTask,
  type TaskCategory,
  type WeekStartDay,
} from '../types/schedule';
import {
  computeProgress,
  filterTasks,
  formatDuration,
  getOrderedDays,
  sortTasksForDay,
} from '../utils/schedule';
import { TaskCard } from './TaskCard';

interface WeeklyViewProps {
  tasks: ScheduleTask[];
  todayDay: DayOfWeek;
  weekStartDay: WeekStartDay;
  filters: FilterState;
  conflicts: Set<string>;
  activeTimerTaskId: string | null;
  onChangeFilters: (next: Partial<FilterState>) => void;
  onToggleComplete: (task: ScheduleTask) => void;
  onEditTask: (task: ScheduleTask) => void;
  onQuickMoveDay: (task: ScheduleTask, nextDay: DayOfWeek) => void;
  onFocusTask: (task: ScheduleTask) => void;
  onAddTaskForDay: (day: DayOfWeek) => void;
  onResetWeek: () => void;
}

export function WeeklyView({
  tasks,
  todayDay,
  weekStartDay,
  filters,
  conflicts,
  activeTimerTaskId,
  onChangeFilters,
  onToggleComplete,
  onEditTask,
  onQuickMoveDay,
  onFocusTask,
  onAddTaskForDay,
  onResetWeek,
}: WeeklyViewProps) {
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverDay, setDragOverDay] = useState<DayOfWeek | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const orderedDays = getOrderedDays(weekStartDay);
  const weekStats = computeProgress(tasks);
  const filtered = filterTasks(tasks, { ...filters, day: 'all' });

  const handleDragStart = (e: React.DragEvent, task: ScheduleTask) => {
    setDraggedTaskId(task.id);
    e.dataTransfer.setData('text/plain', task.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, day: DayOfWeek) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverDay !== day) setDragOverDay(day);
  };

  const handleDrop = (e: React.DragEvent, day: DayOfWeek) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain') || draggedTaskId;
    setDragOverDay(null);
    setDraggedTaskId(null);
    if (!id) return;
    const task = tasks.find((t) => t.id === id);
    if (task && task.day !== day) {
      onQuickMoveDay(task, day);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[var(--oled-border)] pb-5">
        <div>
          <p className="font-mono-num text-xs text-[var(--oled-text-muted)]">
            Starting {weekStartDay} · Drag cards between days to reschedule
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--oled-text)]">
            Weekly Schedule
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="font-mono-num text-sm text-[var(--oled-text-muted)]">
            <span className="font-semibold text-[var(--neon)]">{weekStats.completedCount}</span>
            <span> / {weekStats.totalCount} done</span>
            <span aria-hidden="true"> · </span>
            <span>{formatDuration(weekStats.totalMins)}</span>
          </div>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--oled-border-strong)] bg-[var(--oled-surface)] px-3 py-2 text-xs font-medium text-[var(--oled-text-muted)] hover:text-[var(--oled-text)] hover:border-[var(--neon-soft)] transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Week</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetWeek();
                  setConfirmReset(false);
                }}
                className="rounded-lg bg-[var(--neon)] px-3 py-2 text-xs font-semibold text-[#030503] hover:brightness-110 cursor-pointer whitespace-nowrap"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-lg px-2 py-2 text-xs text-[var(--oled-text-muted)] hover:text-[var(--oled-text)] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1 min-w-0 max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--oled-text-dim)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={filters.search}
            onChange={(e) => onChangeFilters({ search: e.target.value })}
            placeholder="Search rooms, Bandit, Packet Tracer, sprints..."
            aria-label="Search weekly schedule"
            className="w-full rounded-lg border border-[var(--oled-border)] bg-[var(--oled-surface)] py-2 pl-9 pr-8 text-sm text-[var(--oled-text)] placeholder:text-[var(--oled-text-dim)] focus:border-[var(--neon-soft)] focus:outline-none"
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => onChangeFilters({ search: '' })}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--oled-text-dim)] hover:text-[var(--oled-text)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <select
          value={filters.category}
          onChange={(e) =>
            onChangeFilters({ category: e.target.value as TaskCategory | 'all' })
          }
          aria-label="Filter weekly board by track"
          className="rounded-lg border border-[var(--oled-border)] bg-[var(--oled-surface)] px-3 py-2 text-xs font-medium text-[var(--oled-text-muted)] focus:border-[var(--neon-soft)] focus:outline-none cursor-pointer"
        >
          <option value="all" className="bg-[#080e0a]">All tracks</option>
          {(Object.keys(CATEGORY_LABELS) as TaskCategory[]).map((cat) => (
            <option key={cat} value={cat} className="bg-[#080e0a]">
              {CATEGORY_LABELS[cat]}
            </option>
          ))}
        </select>
      </div>

      {/* Responsive 7-Day Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-7 gap-4 items-start">
        {orderedDays.map((day) => {
          const allDayTasks = sortTasksForDay(tasks.filter((t) => t.day === day));
          const dayTasks = sortTasksForDay(filtered.filter((t) => t.day === day));
          const stats = computeProgress(allDayTasks);
          const isToday = day === todayDay;
          const isDropTarget = dragOverDay === day;
          const meta = DAY_META[day];

          return (
            <section
              key={day}
              aria-label={`${day} schedule`}
              data-testid={`day-column-${day}`}
              onDragOver={(e) => handleDragOver(e, day)}
              onDragLeave={() => {
                if (dragOverDay === day) setDragOverDay(null);
              }}
              onDrop={(e) => handleDrop(e, day)}
              className={`flex flex-col rounded-xl border transition-colors ${
                isDropTarget
                  ? 'border-[var(--neon)] bg-[#0b1910]'
                  : isToday
                    ? 'border-[var(--oled-border-strong)] bg-[#060c08]'
                    : 'border-[var(--oled-border)] bg-[#050806]'
              }`}
            >
              <div className="flex items-start justify-between gap-2 border-b border-[var(--oled-border)] px-3.5 py-3">
                <div className="min-w-0">
                  <h2
                    className={`font-display text-sm font-semibold truncate ${
                      isToday ? 'text-[var(--neon)]' : 'text-[var(--oled-text)]'
                    }`}
                  >
                    {day}
                  </h2>
                  <p className="mt-0.5 text-[11px] text-[var(--oled-text-dim)] truncate">
                    {meta.tag ? meta.tag : isToday ? 'Today' : formatDuration(stats.totalMins)}
                  </p>
                </div>
                <span className="font-mono-num text-[11px] text-[var(--oled-text-muted)] shrink-0">
                  {stats.completedCount}/{stats.totalCount}
                </span>
              </div>

              <div className="space-y-2.5 p-2.5 flex-1">
                {dayTasks.length === 0 ? (
                  <p className="py-5 text-center text-xs text-[var(--oled-text-dim)]">
                    Drop a task here
                  </p>
                ) : (
                  dayTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      compact
                      draggable
                      isActiveTimer={activeTimerTaskId === task.id}
                      hasConflict={conflicts.has(task.id)}
                      onToggleComplete={onToggleComplete}
                      onEdit={onEditTask}
                      onQuickMoveDay={onQuickMoveDay}
                      onFocusTask={onFocusTask}
                      onDragStart={handleDragStart}
                    />
                  ))
                )}
              </div>

              <div className="border-t border-[#121e16] p-2">
                <button
                  type="button"
                  onClick={() => onAddTaskForDay(day)}
                  aria-label={`Add task to ${day}`}
                  className="flex w-full items-center justify-center gap-1 rounded-lg py-1.5 text-xs font-medium text-[var(--oled-text-dim)] hover:bg-[#0d1710] hover:text-[var(--neon)] transition-colors cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add block</span>
                </button>
              </div>
            </section>
          );
        })}

        {/* Balanced 8th grid card on 2-col / 4-col layouts */}
        <section
          aria-label="Track breakdown"
          className="2xl:hidden flex flex-col justify-between rounded-xl border border-[var(--oled-border)] bg-[var(--oled-surface)] p-4 gap-4"
        >
          <div className="space-y-3">
            <div>
              <h2 className="font-display text-sm font-semibold text-[var(--oled-text)]">
                Week Breakdown
              </h2>
              <p className="mt-0.5 font-mono-num text-[11px] text-[var(--oled-text-dim)]">
                {weekStats.percent}% complete · {formatDuration(weekStats.completedMins)} logged
              </p>
            </div>

            <div
              role="progressbar"
              aria-valuenow={weekStats.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Weekly schedule completion"
              className="h-1.5 w-full overflow-hidden rounded-full bg-[#132218]"
            >
              <div
                className="h-full rounded-full bg-[var(--neon)] transition-transform duration-300 origin-left"
                style={{ transform: `scaleX(${weekStats.percent / 100})` }}
              />
            </div>

            <div className="space-y-2.5 pt-1">
              {(['labs', 'certs', 'audit', 'custom'] as TaskCategory[]).map((cat) => {
                const catTasks = tasks.filter((t) => t.category === cat);
                if (catTasks.length === 0) return null;
                const catStats = computeProgress(catTasks);
                return (
                  <div key={cat} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-[var(--oled-text-muted)] truncate">
                        {CATEGORY_LABELS[cat]}
                      </span>
                      <span className="font-mono-num text-[var(--oled-text-dim)] shrink-0">
                        {catStats.completedCount}/{catStats.totalCount}
                      </span>
                    </div>
                    <div className="h-1 w-full overflow-hidden rounded-full bg-[#132218]">
                      <div
                        className="h-full rounded-full bg-[var(--neon-soft)] transition-transform duration-200 origin-left"
                        style={{ transform: `scaleX(${catStats.percent / 100})` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onAddTaskForDay(todayDay)}
            className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-[var(--oled-border-strong)] py-2 text-xs font-medium text-[var(--oled-text)] hover:border-[var(--neon-soft)] hover:text-[var(--neon)] transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Add to {todayDay}</span>
          </button>
        </section>
      </div>
    </div>
  );
}
