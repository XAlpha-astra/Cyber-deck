import { Plus, Search, X } from 'lucide-react';
import type { FocusTimerState } from '../hooks/useFocusTimer';
import {
  CATEGORY_LABELS,
  DAY_META,
  type CompletionFilter,
  type DayOfWeek,
  type FilterState,
  type ScheduleTask,
  type TaskCategory,
  type WeekStartDay,
} from '../types/schedule';
import {
  computeProgress,
  formatDuration,
  getOrderedDays,
  sortTasksForDay,
} from '../utils/schedule';
import { FocusTimerCard } from './FocusTimerCard';
import { TaskCard } from './TaskCard';

interface TodayViewProps {
  tasks: ScheduleTask[];
  selectedDay: DayOfWeek;
  todayDay: DayOfWeek;
  weekStartDay: WeekStartDay;
  filters: FilterState;
  conflicts: Set<string>;
  timer: FocusTimerState;
  activeTimerTask: ScheduleTask | null;
  widgetOpen: boolean;
  onSelectDay: (day: DayOfWeek) => void;
  onChangeFilters: (next: Partial<FilterState>) => void;
  onToggleComplete: (task: ScheduleTask) => void;
  onEditTask: (task: ScheduleTask) => void;
  onQuickMoveDay: (task: ScheduleTask, nextDay: DayOfWeek) => void;
  onFocusTask: (task: ScheduleTask) => void;
  onAddTaskForDay: (day: DayOfWeek) => void;
  onToggleFloatingWidget: () => void;
}

export function TodayView({
  tasks,
  selectedDay,
  todayDay,
  weekStartDay,
  filters,
  conflicts,
  timer,
  activeTimerTask,
  widgetOpen,
  onSelectDay,
  onChangeFilters,
  onToggleComplete,
  onEditTask,
  onQuickMoveDay,
  onFocusTask,
  onAddTaskForDay,
  onToggleFloatingWidget,
}: TodayViewProps) {
  const orderedDays = getOrderedDays(weekStartDay);
  const weekStats = computeProgress(tasks);
  const dayAllTasks = sortTasksForDay(tasks.filter((t) => t.day === selectedDay));
  const dayStats = computeProgress(dayAllTasks);

  const visibleTasks = dayAllTasks.filter((t) => {
    if (filters.category !== 'all' && t.category !== filters.category) return false;
    if (filters.completion === 'pending' && t.completed) return false;
    if (filters.completion === 'done' && !t.completed) return false;
    if (filters.search.trim()) {
      const needle = filters.search.trim().toLowerCase();
      const hay = `${t.title} ${t.description} ${t.blockLabel} ${t.notes}`.toLowerCase();
      if (!hay.includes(needle)) return false;
    }
    return true;
  });

  const dayMeta = DAY_META[selectedDay];

  return (
    <div className="space-y-6">
      {/* Header & Summary Strip */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-[var(--oled-border)] pb-5">
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono-num text-xs text-[var(--oled-text-muted)]">
              {selectedDay === todayDay ? 'Today' : 'Selected day'}
              {dayMeta.tag ? ` · ${dayMeta.tag}` : ''}
            </p>
            <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--oled-text)]">
              {selectedDay}
            </h1>
          </div>
          <button
            type="button"
            onClick={onToggleFloatingWidget}
            className={`lg:hidden rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              widgetOpen
                ? 'border-[var(--neon-soft)] bg-[var(--neon-tint)] text-[var(--neon)]'
                : 'border-[var(--oled-border-strong)] bg-[var(--oled-surface)] text-[var(--oled-text)] hover:border-[var(--neon-soft)]'
            }`}
          >
            {widgetOpen ? 'Hide Widget' : 'Mini-Widget'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-6 sm:gap-8">
          <div>
            <p className="text-xs text-[var(--oled-text-dim)]">Day progress</p>
            <p className="font-mono-num text-lg font-semibold text-[var(--neon)]">
              {dayStats.completedCount} / {dayStats.totalCount}
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--oled-text-dim)]">Day planned</p>
            <p className="font-mono-num text-lg font-semibold text-[var(--oled-text)]">
              {formatDuration(dayStats.totalMins)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[var(--oled-text-dim)]">Week total</p>
            <p
              data-testid="week-progress-summary"
              className="font-mono-num text-lg font-semibold text-[var(--oled-text)]"
            >
              {weekStats.completedCount} / {weekStats.totalCount}
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleFloatingWidget}
            className={`hidden lg:inline-flex rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              widgetOpen
                ? 'border-[var(--neon-soft)] bg-[var(--neon-tint)] text-[var(--neon)]'
                : 'border-[var(--oled-border-strong)] bg-[var(--oled-surface)] text-[var(--oled-text)] hover:border-[var(--neon-soft)]'
            }`}
          >
            {widgetOpen ? 'Hide Mini-Widget' : 'Open Mini-Widget'}
          </button>
        </div>
      </div>

      {/* Day Switcher Strip */}
      <div
        role="tablist"
        aria-label="Days of the week"
        className="grid grid-cols-7 gap-1.5 sm:gap-2"
      >
        {orderedDays.map((day) => {
          const dTasks = tasks.filter((t) => t.day === day);
          const stats = computeProgress(dTasks);
          const active = day === selectedDay;
          const isToday = day === todayDay;
          return (
            <button
              key={day}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onSelectDay(day)}
              className={`flex flex-col items-start rounded-xl border px-2 py-2.5 sm:px-3 sm:py-3 text-left transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--neon)] ${
                active
                  ? 'border-[var(--neon-soft)] bg-[#0c1810]'
                  : 'border-[var(--oled-border)] bg-[var(--oled-surface)] hover:border-[var(--oled-border-strong)]'
              }`}
            >
              <span
                className={`text-xs font-semibold truncate w-full ${
                  active
                    ? 'text-[var(--neon)]'
                    : isToday
                      ? 'text-[var(--oled-text)]'
                      : 'text-[var(--oled-text-muted)]'
                }`}
              >
                <span className="sm:hidden">{DAY_META[day].short}</span>
                <span className="hidden sm:inline">{day.slice(0, 3)}</span>
              </span>
              <span className="mt-1 font-mono-num text-[11px] text-[var(--oled-text-dim)]">
                {stats.completedCount}/{stats.totalCount}
              </span>
              <span
                aria-hidden="true"
                className="mt-2 h-1 w-full overflow-hidden rounded-full bg-[#132218]"
              >
                <span
                  className="block h-full rounded-full bg-[var(--neon)] transition-transform duration-200 origin-left"
                  style={{ transform: `scaleX(${stats.percent / 100})` }}
                />
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Split: Daily Blocks + Focus Timer */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          {/* Toolbar: Search & Filter */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="relative flex-1 min-w-0">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--oled-text-dim)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={filters.search}
                onChange={(e) => onChangeFilters({ search: e.target.value })}
                placeholder={`Filter ${selectedDay} blocks...`}
                aria-label="Filter tasks"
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

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <select
                value={filters.category}
                onChange={(e) =>
                  onChangeFilters({ category: e.target.value as TaskCategory | 'all' })
                }
                aria-label="Filter by track"
                className="min-w-0 flex-1 sm:flex-none rounded-lg border border-[var(--oled-border)] bg-[var(--oled-surface)] px-2.5 py-2 text-xs font-medium text-[var(--oled-text-muted)] focus:border-[var(--neon-soft)] focus:outline-none cursor-pointer"
              >
                <option value="all" className="bg-[#080e0a]">All tracks</option>
                {(Object.keys(CATEGORY_LABELS) as TaskCategory[]).map((cat) => (
                  <option key={cat} value={cat} className="bg-[#080e0a]">
                    {CATEGORY_LABELS[cat]}
                  </option>
                ))}
              </select>

              <div className="flex items-center rounded-lg border border-[var(--oled-border)] bg-[var(--oled-surface)] p-0.5">
                {(['all', 'pending', 'done'] as CompletionFilter[]).map((status) => {
                  const active = filters.completion === status;
                  return (
                    <button
                      key={status}
                      type="button"
                      onClick={() => onChangeFilters({ completion: status })}
                      className={`rounded-md px-2.5 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[var(--neon-tint)] text-[var(--neon)]'
                          : 'text-[var(--oled-text-muted)] hover:text-[var(--oled-text)]'
                      }`}
                    >
                      {status}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Task List */}
          {visibleTasks.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--oled-border-strong)] bg-[var(--oled-surface)] p-8 text-center">
              <p className="font-display text-base font-semibold text-[var(--oled-text)]">
                {dayAllTasks.length === 0
                  ? `No blocks scheduled for ${selectedDay}`
                  : 'No blocks match your current filters'}
              </p>
              <p className="mt-1.5 text-sm text-[var(--oled-text-muted)]">
                {dayAllTasks.length === 0
                  ? 'Add a lab, study, or sprint session to fill this day.'
                  : 'Clear the search or switch filters to see scheduled blocks.'}
              </p>
              <button
                type="button"
                onClick={() =>
                  dayAllTasks.length === 0
                    ? onAddTaskForDay(selectedDay)
                    : onChangeFilters({ search: '', category: 'all', completion: 'all' })
                }
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[var(--neon)] px-4 py-2 text-xs font-semibold text-[#030503] hover:brightness-110 transition-all cursor-pointer"
              >
                {dayAllTasks.length === 0 ? (
                  <>
                    <Plus className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
                    <span>Add {selectedDay} Task</span>
                  </>
                ) : (
                  <span>Clear Filters</span>
                )}
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {visibleTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  isActiveTimer={activeTimerTask?.id === task.id}
                  hasConflict={conflicts.has(task.id)}
                  onToggleComplete={onToggleComplete}
                  onEdit={onEditTask}
                  onQuickMoveDay={onQuickMoveDay}
                  onFocusTask={onFocusTask}
                />
              ))}
            </div>
          )}
        </div>

        {/* Side Column: Focus Timer & Overall Week Bar */}
        <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-20">
          <FocusTimerCard
            timer={timer}
            activeTask={activeTimerTask}
            onMarkTaskDone={onToggleComplete}
          />

          <section
            aria-label="Weekly completion overview"
            className="rounded-xl border border-[var(--oled-border)] bg-[var(--oled-surface)] p-5 space-y-3"
          >
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-display text-sm font-semibold text-[var(--oled-text)]">
                Weekly Completion
              </h3>
              <span className="font-mono-num text-sm font-semibold text-[var(--neon)]">
                {weekStats.percent}%
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={weekStats.percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Weekly completion percentage"
              className="h-2 w-full overflow-hidden rounded-full bg-[#132218]"
            >
              <div
                className="h-full rounded-full bg-[var(--neon)] transition-transform duration-300 origin-left"
                style={{ transform: `scaleX(${weekStats.percent / 100})` }}
              />
            </div>
            <p className="font-mono-num text-xs text-[var(--oled-text-muted)]">
              {formatDuration(weekStats.completedMins)} completed of {formatDuration(weekStats.totalMins)} scheduled
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}
