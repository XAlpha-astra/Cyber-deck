import { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import {
  CATEGORY_LABELS,
  SCHEMA_LIMITS,
  type DayOfWeek,
  type ScheduleTask,
  type TaskCategory,
  type TaskDraft,
} from '../types/schedule';
import {
  WEDNESDAY_ORDER,
  addMinutesToTime,
  calculateDurationMins,
  formatDuration,
  isValidTimeString,
  parseTimeToMinutes,
  sanitizeTaskDraft,
} from '../utils/schedule';

interface TaskEditorModalProps {
  open: boolean;
  initialTask: ScheduleTask | null;
  defaultDay: DayOfWeek;
  onClose: () => void;
  onSave: (draft: TaskDraft) => void;
  onDelete?: (taskId: string) => void;
}

export function TaskEditorModal({
  open,
  initialTask,
  defaultDay,
  onClose,
  onSave,
  onDelete,
}: TaskEditorModalProps) {
  const [day, setDay] = useState<DayOfWeek>(defaultDay);
  const [blockLabel, setBlockLabel] = useState('Block 1');
  const [category, setCategory] = useState<TaskCategory>('labs');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:30');
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setConfirmDelete(false);
    if (initialTask) {
      setDay(initialTask.day);
      setBlockLabel(initialTask.blockLabel);
      setCategory(initialTask.category);
      setTitle(initialTask.title);
      setDescription(initialTask.description);
      setNotes(initialTask.notes);
      setStartTime(initialTask.startTime);
      setEndTime(initialTask.endTime);
      setCompleted(initialTask.completed);
    } else {
      setDay(defaultDay);
      setBlockLabel('Custom Block');
      setCategory('custom');
      setTitle('');
      setDescription('');
      setNotes('');
      setStartTime('16:00');
      setEndTime('17:30');
      setCompleted(false);
    }
  }, [open, initialTask, defaultDay]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const validTimes =
    isValidTimeString(startTime) &&
    isValidTimeString(endTime) &&
    parseTimeToMinutes(endTime) > parseTimeToMinutes(startTime);
  const previewMins = validTimes ? calculateDurationMins(startTime, endTime) : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const draft: TaskDraft = {
      id: initialTask?.id,
      day,
      blockLabel,
      category,
      title,
      description,
      notes,
      startTime,
      endTime,
      completed,
    };
    const res = sanitizeTaskDraft(draft);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onSave(draft);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-editor-title"
        className="w-full max-w-xl max-h-[92vh] overflow-y-auto oled-scrollbar rounded-t-2xl sm:rounded-2xl border border-[var(--oled-border-strong)] bg-[#070d09] shadow-2xl"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-[var(--oled-border)] bg-[#070d09] px-5 py-4">
          <h2 id="task-editor-title" className="font-display text-lg font-semibold text-[var(--oled-text)]">
            {initialTask ? 'Edit Task' : 'New Task'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="rounded-lg p-1.5 text-[var(--oled-text-muted)] hover:bg-[#101c14] hover:text-[var(--oled-text)] transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-500/40 bg-red-950/35 px-3.5 py-2.5 text-xs text-red-200"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="task-title" className="block text-xs font-medium text-[var(--oled-text-muted)] mb-1.5">
              Title
            </label>
            <input
              id="task-title"
              type="text"
              required
              maxLength={SCHEMA_LIMITS.titleMax}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. TryHackMe Active Enumeration Room"
              className="w-full rounded-lg border border-[var(--oled-border-strong)] bg-[#040705] px-3.5 py-2.5 text-sm text-[var(--oled-text)] placeholder:text-[var(--oled-text-dim)] focus:border-[var(--neon)] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="task-day" className="block text-xs font-medium text-[var(--oled-text-muted)] mb-1.5">
                Day
              </label>
              <select
                id="task-day"
                value={day}
                onChange={(e) => setDay(e.target.value as DayOfWeek)}
                className="w-full rounded-lg border border-[var(--oled-border-strong)] bg-[#040705] px-3 py-2.5 text-sm text-[var(--oled-text)] focus:border-[var(--neon)] focus:outline-none cursor-pointer"
              >
                {WEDNESDAY_ORDER.map((d) => (
                  <option key={d} value={d} className="bg-[#080e0a]">
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="task-block" className="block text-xs font-medium text-[var(--oled-text-muted)] mb-1.5">
                Block / Label
              </label>
              <input
                id="task-block"
                type="text"
                maxLength={SCHEMA_LIMITS.blockLabelMax}
                value={blockLabel}
                onChange={(e) => setBlockLabel(e.target.value)}
                placeholder="Block 1, Sprint 2..."
                className="w-full rounded-lg border border-[var(--oled-border-strong)] bg-[#040705] px-3.5 py-2.5 text-sm text-[var(--oled-text)] placeholder:text-[var(--oled-text-dim)] focus:border-[var(--neon)] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 items-end">
            <div>
              <label htmlFor="task-start" className="block text-xs font-medium text-[var(--oled-text-muted)] mb-1.5">
                Start time
              </label>
              <input
                id="task-start"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full rounded-lg border border-[var(--oled-border-strong)] bg-[#040705] px-3 py-2.5 font-mono-num text-sm text-[var(--oled-text)] focus:border-[var(--neon)] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="task-end" className="block text-xs font-medium text-[var(--oled-text-muted)] mb-1.5">
                End time
              </label>
              <input
                id="task-end"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full rounded-lg border border-[var(--oled-border-strong)] bg-[#040705] px-3 py-2.5 font-mono-num text-sm text-[var(--oled-text)] focus:border-[var(--neon)] focus:outline-none"
              />
            </div>
            <div className="col-span-2 sm:col-span-1 flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setEndTime(addMinutesToTime(startTime, 60))}
                className="flex-1 rounded-lg border border-[var(--oled-border)] bg-[#040705] py-2.5 text-xs font-mono-num text-[var(--oled-text-muted)] hover:border-[var(--oled-border-strong)] hover:text-[var(--oled-text)] transition-colors cursor-pointer"
              >
                60m
              </button>
              <button
                type="button"
                onClick={() => setEndTime(addMinutesToTime(startTime, 90))}
                className="flex-1 rounded-lg border border-[var(--oled-border)] bg-[#040705] py-2.5 text-xs font-mono-num text-[var(--oled-text-muted)] hover:border-[var(--oled-border-strong)] hover:text-[var(--oled-text)] transition-colors cursor-pointer"
              >
                90m
              </button>
              <button
                type="button"
                onClick={() => setEndTime(addMinutesToTime(startTime, 120))}
                className="flex-1 rounded-lg border border-[var(--oled-border)] bg-[#040705] py-2.5 text-xs font-mono-num text-[var(--oled-text-muted)] hover:border-[var(--oled-border-strong)] hover:text-[var(--oled-text)] transition-colors cursor-pointer"
              >
                2h
              </button>
            </div>
          </div>

          <p className="font-mono-num text-xs text-[var(--oled-text-dim)]">
            {validTimes
              ? `Duration: ${formatDuration(previewMins)} (${previewMins} mins)`
              : 'Choose an end time later than start time.'}
          </p>

          <div>
            <label htmlFor="task-category" className="block text-xs font-medium text-[var(--oled-text-muted)] mb-1.5">
              Track
            </label>
            <select
              id="task-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as TaskCategory)}
              className="w-full rounded-lg border border-[var(--oled-border-strong)] bg-[#040705] px-3 py-2.5 text-sm text-[var(--oled-text)] focus:border-[var(--neon)] focus:outline-none cursor-pointer"
            >
              {(Object.keys(CATEGORY_LABELS) as TaskCategory[]).map((key) => (
                <option key={key} value={key} className="bg-[#080e0a]">
                  {CATEGORY_LABELS[key]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="task-desc" className="block text-xs font-medium text-[var(--oled-text-muted)] mb-1.5">
              Description &amp; deliverables
            </label>
            <textarea
              id="task-desc"
              rows={3}
              maxLength={SCHEMA_LIMITS.descriptionMax}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Steps, rooms, tools, or target outcomes..."
              className="w-full rounded-lg border border-[var(--oled-border-strong)] bg-[#040705] px-3.5 py-2.5 text-sm text-[var(--oled-text)] placeholder:text-[var(--oled-text-dim)] focus:border-[var(--neon)] focus:outline-none resize-y"
            />
          </div>

          <div>
            <label htmlFor="task-notes" className="block text-xs font-medium text-[var(--oled-text-muted)] mb-1.5">
              Session notes (optional)
            </label>
            <textarea
              id="task-notes"
              rows={2}
              maxLength={SCHEMA_LIMITS.notesMax}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Target domain, checksum notes, follow-up links..."
              className="w-full rounded-lg border border-[var(--oled-border-strong)] bg-[#040705] px-3.5 py-2.5 font-mono-num text-xs text-[var(--oled-text)] placeholder:text-[var(--oled-text-dim)] focus:border-[var(--neon)] focus:outline-none resize-y"
            />
          </div>

          <label className="flex items-center gap-2.5 text-sm text-[var(--oled-text)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={completed}
              onChange={(e) => setCompleted(e.target.checked)}
              className="h-4 w-4 accent-[#00ff66] cursor-pointer"
            />
            <span>Mark as completed for this week</span>
          </label>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--oled-border)] pt-4">
            <div>
              {initialTask && onDelete && !confirmDelete && (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-red-400 hover:bg-red-950/35 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Delete</span>
                </button>
              )}
              {initialTask && onDelete && confirmDelete && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onDelete(initialTask.id)}
                    className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-500 transition-colors cursor-pointer"
                  >
                    Confirm Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="rounded-lg px-2.5 py-2 text-xs text-[var(--oled-text-muted)] hover:text-[var(--oled-text)] cursor-pointer"
                  >
                    Keep
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-[var(--oled-border-strong)] px-4 py-2 text-xs font-medium text-[var(--oled-text)] hover:bg-[#101c14] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[var(--neon)] px-5 py-2 text-xs font-semibold text-[#030503] hover:brightness-110 transition-all cursor-pointer"
              >
                {initialTask ? 'Save Changes' : 'Create Task'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
