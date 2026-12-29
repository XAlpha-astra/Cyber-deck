import {
  DAY_META,
  SCHEMA_LIMITS,
  type DayOfWeek,
  type FilterState,
  type ProgressStats,
  type ScheduleTask,
  type TaskCategory,
  type TaskDraft,
  type WeekStartDay,
} from '../types/schedule';

export const WEDNESDAY_ORDER: DayOfWeek[] = [
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
  'Monday',
  'Tuesday',
];

const JS_DAY_TO_NAME: DayOfWeek[] = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export function getOrderedDays(startDay: WeekStartDay = 'Wednesday'): DayOfWeek[] {
  const idx = WEDNESDAY_ORDER.indexOf(startDay);
  if (idx <= 0) return [...WEDNESDAY_ORDER];
  return [...WEDNESDAY_ORDER.slice(idx), ...WEDNESDAY_ORDER.slice(0, idx)];
}

export function getTodayDayName(date: Date = new Date()): DayOfWeek {
  return JS_DAY_TO_NAME[date.getDay()] ?? 'Wednesday';
}

export function isValidTimeString(value: string): boolean {
  return SCHEMA_LIMITS.timePattern.test(value);
}

export function parseTimeToMinutes(value: string): number {
  if (!isValidTimeString(value)) return -1;
  const [h, m] = value.split(':').map(Number);
  return h * 60 + m;
}

export function calculateDurationMins(startTime: string, endTime: string): number {
  const start = parseTimeToMinutes(startTime);
  const end = parseTimeToMinutes(endTime);
  if (start < 0 || end < 0) return 90;
  let diff = end - start;
  if (diff <= 0) diff += 24 * 60;
  return Math.max(SCHEMA_LIMITS.durationMin, Math.min(SCHEMA_LIMITS.durationMax, diff));
}

export function addMinutesToTime(startTime: string, minutesToAdd: number): string {
  const start = parseTimeToMinutes(startTime);
  if (start < 0) return '10:30';
  const total = ((start + minutesToAdd) % (24 * 60) + 24 * 60) % (24 * 60);
  const hh = String(Math.floor(total / 60)).padStart(2, '0');
  const mm = String(total % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatDuration(mins: number): string {
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function formatTimer(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatIsoDate(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function sortTasksForDay(tasks: ScheduleTask[]): ScheduleTask[] {
  return [...tasks].sort((a, b) => {
    const startA = parseTimeToMinutes(a.startTime);
    const startB = parseTimeToMinutes(b.startTime);
    if (startA !== startB) return startA - startB;
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return a.title.localeCompare(b.title);
  });
}

export function detectDayConflicts(tasks: ScheduleTask[]): Set<string> {
  const conflicts = new Set<string>();
  const byDay = new Map<DayOfWeek, ScheduleTask[]>();

  for (const task of tasks) {
    const arr = byDay.get(task.day) ?? [];
    arr.push(task);
    byDay.set(task.day, arr);
  }

  for (const dayTasks of byDay.values()) {
    const sorted = sortTasksForDay(dayTasks);
    for (let i = 0; i < sorted.length; i++) {
      const a = sorted[i];
      const aStart = parseTimeToMinutes(a.startTime);
      const aEnd = aStart + a.durationMins;
      if (aStart < 0) continue;
      for (let j = i + 1; j < sorted.length; j++) {
        const b = sorted[j];
        const bStart = parseTimeToMinutes(b.startTime);
        if (bStart < 0) continue;
        if (bStart < aEnd) {
          conflicts.add(a.id);
          conflicts.add(b.id);
        }
      }
    }
  }
  return conflicts;
}

export function computeProgress(tasks: ScheduleTask[]): ProgressStats {
  const totalCount = tasks.length;
  let completedCount = 0;
  let totalMins = 0;
  let completedMins = 0;

  for (const t of tasks) {
    totalMins += t.durationMins;
    if (t.completed) {
      completedCount += 1;
      completedMins += t.durationMins;
    }
  }

  const percent = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);
  return { completedCount, totalCount, percent, completedMins, totalMins };
}

export function filterTasks(tasks: ScheduleTask[], filters: FilterState): ScheduleTask[] {
  const needle = filters.search.trim().toLowerCase();
  return tasks.filter((t) => {
    if (filters.day !== 'all' && t.day !== filters.day) return false;
    if (filters.category !== 'all' && t.category !== filters.category) return false;
    if (filters.completion === 'pending' && t.completed) return false;
    if (filters.completion === 'done' && !t.completed) return false;
    if (needle.length > 0) {
      const haystack = `${t.title} ${t.description} ${t.blockLabel} ${t.day} ${t.notes}`.toLowerCase();
      if (!haystack.includes(needle)) return false;
    }
    return true;
  });
}

export function findNextPendingTask(tasks: ScheduleTask[], preferredDay: DayOfWeek): ScheduleTask | null {
  const todayPending = sortTasksForDay(tasks.filter((t) => t.day === preferredDay && !t.completed));
  if (todayPending.length > 0) return todayPending[0];

  const ordered = getOrderedDays(preferredDay === 'Monday' || preferredDay === 'Sunday' ? preferredDay : 'Wednesday');
  const startIdx = ordered.indexOf(preferredDay);
  const rotated = [...ordered.slice(startIdx), ...ordered.slice(0, startIdx)];
  for (const day of rotated) {
    const pending = sortTasksForDay(tasks.filter((t) => t.day === day && !t.completed));
    if (pending.length > 0) return pending[0];
  }
  return null;
}

export function generateTaskId(day: DayOfWeek): string {
  const prefix = DAY_META[day].short.toLowerCase();
  const rand = Math.random().toString(36).slice(2, 8);
  const ts = Date.now().toString(36);
  return `${prefix}-${ts}-${rand}`;
}

export function sanitizeTaskDraft(
  draft: TaskDraft,
  existingSortOrder: number = 0
): { ok: true; value: Omit<ScheduleTask, 'id'> & { id: string } } | { ok: false; error: string } {
  const title = draft.title.trim();
  const blockLabel = (draft.blockLabel.trim() || 'Custom Block').slice(0, SCHEMA_LIMITS.blockLabelMax);
  const description = draft.description.trim().slice(0, SCHEMA_LIMITS.descriptionMax);
  const notes = draft.notes.trim().slice(0, SCHEMA_LIMITS.notesMax);

  if (!title) {
    return { ok: false, error: 'Task title is required.' };
  }
  if (title.length > SCHEMA_LIMITS.titleMax) {
    return { ok: false, error: `Task title must be ${SCHEMA_LIMITS.titleMax} characters or fewer.` };
  }
  if (!isValidTimeString(draft.startTime) || !isValidTimeString(draft.endTime)) {
    return { ok: false, error: 'Use valid 24-hour times (HH:MM).' };
  }
  const startMins = parseTimeToMinutes(draft.startTime);
  const endMins = parseTimeToMinutes(draft.endTime);
  if (endMins <= startMins) {
    return { ok: false, error: 'End time must be after start time.' };
  }

  const durationMins = calculateDurationMins(draft.startTime, draft.endTime);
  if (durationMins < SCHEMA_LIMITS.durationMin || durationMins > SCHEMA_LIMITS.durationMax) {
    return {
      ok: false,
      error: `Duration must be between ${SCHEMA_LIMITS.durationMin} and ${SCHEMA_LIMITS.durationMax} minutes.`,
    };
  }

  const validCategories: TaskCategory[] = ['labs', 'certs', 'audit', 'custom'];
  const category: TaskCategory = validCategories.includes(draft.category) ? draft.category : 'custom';

  const id = draft.id && SCHEMA_LIMITS.idPattern.test(draft.id) && draft.id.length <= SCHEMA_LIMITS.idMax
    ? draft.id
    : generateTaskId(draft.day);

  return {
    ok: true,
    value: {
      id,
      day: draft.day,
      blockLabel,
      category,
      title,
      description,
      notes,
      startTime: draft.startTime,
      endTime: draft.endTime,
      durationMins,
      completed: Boolean(draft.completed),
      completedDate: draft.completed ? formatIsoDate() : '',
      sortOrder: Math.max(SCHEMA_LIMITS.sortOrderMin, Math.min(SCHEMA_LIMITS.sortOrderMax, Math.round(existingSortOrder))),
    },
  };
}

export function resetWeekCompletions(tasks: ScheduleTask[]): ScheduleTask[] {
  return tasks.map((t) => ({
    ...t,
    completed: false,
    completedDate: '',
  }));
}

export function exportScheduleMarkdown(tasks: ScheduleTask[], startDay: WeekStartDay = 'Wednesday'): string {
  const days = getOrderedDays(startDay);
  const lines: string[] = [
    '# Cyber-deck Weekly Schedule',
    '',
    `Starting ${startDay} · ${tasks.length} blocks`,
    '',
  ];
  for (const day of days) {
    const tag = DAY_META[day].tag ? ` (${DAY_META[day].tag})` : '';
    lines.push(`## ${day}${tag}`);
    const dayTasks = sortTasksForDay(tasks.filter((t) => t.day === day));
    if (dayTasks.length === 0) {
      lines.push('- No blocks scheduled.');
    } else {
      for (const task of dayTasks) {
        const mark = task.completed ? 'x' : ' ';
        lines.push(
          `- [${mark}] **${task.startTime}–${task.endTime}** (${task.durationMins}m) · ${task.blockLabel}: ${task.title}`
        );
        if (task.description) lines.push(`  - ${task.description}`);
      }
    }
    lines.push('');
  }
  return lines.join('\n');
}

function escapeCsvCell(value: string): string {
  const needsQuotes = /[",\n\r]/.test(value);
  const escaped = value.replace(/"/g, '""');
  return needsQuotes ? `"${escaped}"` : escaped;
}

export function exportScheduleCsv(tasks: ScheduleTask[], startDay: WeekStartDay = 'Wednesday'): string {
  const days = getOrderedDays(startDay);
  const rows: string[] = ['Day,Block,Category,Start Time,End Time,Duration (mins),Status,Title,Description,Notes'];
  for (const day of days) {
    const dayTasks = sortTasksForDay(tasks.filter((t) => t.day === day));
    for (const t of dayTasks) {
      rows.push(
        [
          t.day,
          t.blockLabel,
          t.category,
          t.startTime,
          t.endTime,
          String(t.durationMins),
          t.completed ? 'Done' : 'Pending',
          t.title,
          t.description,
          t.notes,
        ]
          .map(escapeCsvCell)
          .join(',')
      );
    }
  }
  return rows.join('\n');
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildStandaloneWidgetHtml(tasks: ScheduleTask[], todayDay: DayOfWeek): string {
  const todayTasks = sortTasksForDay(tasks.filter((t) => t.day === todayDay));
  const payload = JSON.stringify(
    todayTasks.map((t) => ({
      id: t.id,
      blockLabel: t.blockLabel,
      title: t.title,
      startTime: t.startTime,
      endTime: t.endTime,
      durationMins: t.durationMins,
      completed: t.completed,
    }))
  ).replace(/</g, '\\u003c');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1.0" />
<title>Cyber-deck Widget — ${escapeHtml(todayDay)}</title>
<style>
  :root { color-scheme: dark; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: #030503; color: #e6f2e8; font-family: system-ui, -apple-system, sans-serif; padding: 16px; min-height: 100vh; }
  .shell { max-width: 380px; margin: 0 auto; border: 1px solid #1e3524; background: #080e0a; border-radius: 14px; overflow: hidden; }
  .head { display: flex; justify-content: space-between; align-items: center; padding: 14px 16px; border-bottom: 1px solid #16261b; }
  .brand { font-weight: 700; font-size: 15px; letter-spacing: -0.02em; color: #00ff66; }
  .meta { font-family: ui-monospace, monospace; font-size: 12px; color: #8ea894; }
  .timer { padding: 14px 16px; border-bottom: 1px solid #16261b; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .clock { font-family: ui-monospace, monospace; font-size: 26px; font-weight: 600; font-variant-numeric: tabular-nums; color: #e6f2e8; }
  .btns { display: flex; gap: 6px; }
  button { cursor: pointer; font-family: inherit; font-size: 12px; font-weight: 600; border-radius: 8px; padding: 6px 12px; border: 1px solid #23402c; background: #0d1610; color: #e6f2e8; }
  button.primary { background: #00ff66; color: #030503; border-color: #00ff66; }
  .list { divide-y: 1px solid #16261b; }
  .item { display: flex; align-items: flex-start; gap: 10px; padding: 12px 16px; border-bottom: 1px solid #121e16; cursor: pointer; }
  .item:last-child { border-bottom: 0; }
  .check { width: 18px; height: 18px; border-radius: 5px; border: 1px solid #2e523a; flex-shrink: 0; margin-top: 2px; display: grid; place-items: center; color: #030503; font-size: 12px; font-weight: 700; }
  .item.done .check { background: #00ff66; border-color: #00ff66; }
  .item.done .title { text-decoration: line-through; color: #667f6c; }
  .title { font-size: 13px; font-weight: 600; line-height: 1.35; }
  .sub { font-family: ui-monospace, monospace; font-size: 11px; color: #8ea894; margin-top: 2px; }
</style>
</head>
<body>
  <div class="shell">
    <div class="head">
      <div class="brand">Cyber-deck</div>
      <div class="meta" id="prog">${escapeHtml(todayDay)}</div>
    </div>
    <div class="timer">
      <div class="clock" id="clock">90:00</div>
      <div class="btns">
        <button class="primary" id="toggle">Start</button>
        <button id="reset">Reset</button>
      </div>
    </div>
    <div class="list" id="list"></div>
  </div>
  <script>
    const key = 'cyber-deck-standalone-${todayDay.toLowerCase()}';
    const initial = ${payload};
    let tasks = [];
    try { tasks = JSON.parse(localStorage.getItem(key) || 'null') || initial; } catch { tasks = initial; }
    let seconds = 90 * 60, running = false, iv = null;
    function fmt(s) { return String(Math.floor(s/60)).padStart(2,'0') + ':' + String(s%60).padStart(2,'0'); }
    function render() {
      const done = tasks.filter(t => t.completed).length;
      document.getElementById('prog').textContent = '${escapeHtml(todayDay)} · ' + done + '/' + tasks.length;
      document.getElementById('clock').textContent = fmt(seconds);
      const list = document.getElementById('list');
      list.innerHTML = '';
      tasks.forEach((t, idx) => {
        const row = document.createElement('div');
        row.className = 'item' + (t.completed ? ' done' : '');
        const chk = document.createElement('div');
        chk.className = 'check';
        chk.textContent = t.completed ? '✓' : '';
        const info = document.createElement('div');
        const ti = document.createElement('div');
        ti.className = 'title';
        ti.textContent = t.title;
        const sub = document.createElement('div');
        sub.className = 'sub';
        sub.textContent = t.startTime + '–' + t.endTime + ' · ' + t.blockLabel + ' · ' + t.durationMins + 'm';
        info.appendChild(ti); info.appendChild(sub);
        row.appendChild(chk); row.appendChild(info);
        row.onclick = () => {
          tasks[idx].completed = !tasks[idx].completed;
          try { localStorage.setItem(key, JSON.stringify(tasks)); } catch {}
          render();
        };
        list.appendChild(row);
      });
    }
    document.getElementById('toggle').onclick = () => {
      running = !running;
      document.getElementById('toggle').textContent = running ? 'Pause' : 'Start';
      if (running) {
        iv = setInterval(() => { if (seconds > 0) { seconds--; document.getElementById('clock').textContent = fmt(seconds); } }, 1000);
      } else { clearInterval(iv); }
    };
    document.getElementById('reset').onclick = () => { running = false; clearInterval(iv); seconds = 90 * 60; document.getElementById('toggle').textContent = 'Start'; render(); };
    render();
  </script>
</body>
</html>`;
}
