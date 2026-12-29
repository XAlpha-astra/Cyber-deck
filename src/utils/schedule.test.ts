import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultSchedule } from '../data/defaultSchedule';
import {
  addMinutesToTime,
  buildStandaloneWidgetHtml,
  calculateDurationMins,
  computeProgress,
  detectDayConflicts,
  exportScheduleCsv,
  exportScheduleMarkdown,
  filterTasks,
  findNextPendingTask,
  formatDuration,
  formatTimer,
  getOrderedDays,
  resetWeekCompletions,
  sanitizeTaskDraft,
  sortTasksForDay,
} from './schedule';

test('default schedule has 21 blocks across 7 days starting Wednesday', () => {
  const tasks = createDefaultSchedule();
  assert.equal(tasks.length, 21);
  const days = getOrderedDays('Wednesday');
  assert.deepEqual(days, ['Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Monday', 'Tuesday']);
  for (const day of days) {
    assert.equal(tasks.filter((t) => t.day === day).length, 3);
  }
  assert.ok(tasks.some((t) => t.day === 'Saturday' && t.title === 'MCP Tool Wrappers'));
  assert.ok(tasks.some((t) => t.day === 'Sunday' && t.title === '3-Pane Hacking IDE UI'));
});

test('time calculation and formatting handle boundaries accurately', () => {
  assert.equal(calculateDurationMins('09:00', '10:30'), 90);
  assert.equal(calculateDurationMins('14:15', '15:00'), 45);
  assert.equal(addMinutesToTime('09:00', 90), '10:30');
  assert.equal(addMinutesToTime('23:30', 60), '00:30');
  assert.equal(formatDuration(90), '1h 30m');
  assert.equal(formatDuration(120), '2h');
  assert.equal(formatDuration(45), '45m');
  assert.equal(formatTimer(5400), '90:00');
  assert.equal(formatTimer(65), '01:05');
});

test('conflict detector flags overlapping blocks on the same day only', () => {
  const tasks = createDefaultSchedule().slice(0, 4);
  assert.equal(detectDayConflicts(tasks).size, 0);

  const overlapping = tasks.map((t) =>
    t.id === 'wed-block-2' ? { ...t, startTime: '10:00', endTime: '11:30', durationMins: 90 } : t
  );
  const conflicts = detectDayConflicts(overlapping);
  assert.equal(conflicts.has('wed-block-1'), true);
  assert.equal(conflicts.has('wed-block-2'), true);
  assert.equal(conflicts.has('wed-block-3'), false);
});

test('computeProgress and filterTasks calculate accurately', () => {
  const tasks = createDefaultSchedule().map((t, i) => (i < 7 ? { ...t, completed: true } : t));
  const stats = computeProgress(tasks);
  assert.equal(stats.completedCount, 7);
  assert.equal(stats.totalCount, 21);
  assert.equal(stats.percent, 33);
  assert.equal(stats.completedMins, 630);

  const filtered = filterTasks(tasks, {
    search: 'bandit',
    category: 'all',
    completion: 'all',
    day: 'all',
  });
  assert.equal(filtered.length, 2);
});

test('sanitizeTaskDraft enforces blueprint validation constraints', () => {
  const badEmpty = sanitizeTaskDraft({
    day: 'Wednesday',
    blockLabel: 'Block 1',
    category: 'labs',
    title: '   ',
    description: '',
    notes: '',
    startTime: '09:00',
    endTime: '10:30',
    completed: false,
  });
  assert.equal(badEmpty.ok, false);

  const badTimeOrder = sanitizeTaskDraft({
    day: 'Wednesday',
    blockLabel: 'Block 1',
    category: 'labs',
    title: 'Valid',
    description: '',
    notes: '',
    startTime: '14:00',
    endTime: '12:00',
    completed: false,
  });
  assert.equal(badTimeOrder.ok, false);

  const good = sanitizeTaskDraft({
    day: 'Friday',
    blockLabel: 'Custom',
    category: 'custom',
    title: 'Nmap NSE Practice',
    description: 'Review scripts',
    notes: 'sha256 verified',
    startTime: '16:00',
    endTime: '17:00',
    completed: true,
  });
  assert.equal(good.ok, true);
  if (good.ok) {
    assert.equal(good.value.durationMins, 60);
    assert.equal(good.value.day, 'Friday');
    assert.ok(good.value.completedDate.length > 0);
  }
});

test('sort, next pending, reset week, and export utilities work', () => {
  const tasks = createDefaultSchedule();
  const wedSorted = sortTasksForDay(tasks.filter((t) => t.day === 'Wednesday'));
  assert.equal(wedSorted[0].startTime, '09:00');
  assert.equal(wedSorted[2].startTime, '14:00');

  const firstPending = findNextPendingTask(tasks, 'Wednesday');
  assert.equal(firstPending?.id, 'wed-block-1');

  const checked = tasks.map((t) => ({ ...t, completed: true, completedDate: '2026-12-29' }));
  const reset = resetWeekCompletions(checked);
  assert.equal(computeProgress(reset).completedCount, 0);

  const md = exportScheduleMarkdown(tasks, 'Wednesday');
  assert.ok(md.includes('## Wednesday'));
  assert.ok(md.includes('Cyber-Mesh'));

  const csv = exportScheduleCsv(tasks, 'Wednesday');
  assert.equal(csv.split('\n').length, 22);

  const html = buildStandaloneWidgetHtml(tasks, 'Wednesday');
  assert.ok(html.includes('Cyber-deck'));
  assert.ok(html.includes('TryHackMe Recon Rooms'));
});
