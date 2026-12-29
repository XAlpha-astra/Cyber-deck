export type DayOfWeek =
  | 'Wednesday'
  | 'Thursday'
  | 'Friday'
  | 'Saturday'
  | 'Sunday'
  | 'Monday'
  | 'Tuesday';

export type WeekStartDay = 'Wednesday' | 'Monday' | 'Sunday';

export type TaskCategory = 'labs' | 'certs' | 'audit' | 'custom';

export type NeonIntensity = 'subtle' | 'standard' | 'vivid';

export type ViewMode = 'today' | 'weekly' | 'widget' | 'settings';

export type CompletionFilter = 'all' | 'pending' | 'done';

export interface ScheduleTask {
  id: string;
  day: DayOfWeek;
  blockLabel: string;
  category: TaskCategory;
  title: string;
  description: string;
  notes: string;
  startTime: string;
  endTime: string;
  durationMins: number;
  completed: boolean;
  completedDate: string;
  sortOrder: number;
}

export interface TaskDraft {
  id?: string;
  day: DayOfWeek;
  blockLabel: string;
  category: TaskCategory;
  title: string;
  description: string;
  notes: string;
  startTime: string;
  endTime: string;
  completed: boolean;
}

export interface UserPreferences {
  weekStartDay: WeekStartDay;
  neonIntensity: NeonIntensity;
  widgetPinned: boolean;
  timerMinutes: number;
}

export interface FilterState {
  search: string;
  category: TaskCategory | 'all';
  completion: CompletionFilter;
  day: DayOfWeek | 'all';
}

export interface ProgressStats {
  completedCount: number;
  totalCount: number;
  percent: number;
  completedMins: number;
  totalMins: number;
}

export const DAY_META: Record<DayOfWeek, { short: string; tag?: string }> = {
  Wednesday: { short: 'Wed' },
  Thursday: { short: 'Thu' },
  Friday: { short: 'Fri' },
  Saturday: { short: 'Sat', tag: 'Cyber-Mesh' },
  Sunday: { short: 'Sun', tag: 'Cyber-Mesh' },
  Monday: { short: 'Mon' },
  Tuesday: { short: 'Tue', tag: 'Catch-Up / Review' },
};

export const CATEGORY_LABELS: Record<TaskCategory, string> = {
  labs: 'Hands-On Labs & Recon',
  certs: 'Network+/Security+ & PT',
  audit: 'Auditing & Outreach',
  custom: 'Custom Session',
};

export const DEFAULT_PREFERENCES: UserPreferences = {
  weekStartDay: 'Wednesday',
  neonIntensity: 'standard',
  widgetPinned: false,
  timerMinutes: 90,
};

export const SCHEMA_LIMITS = {
  idMax: 128,
  idPattern: /^[a-zA-Z0-9_\-]+$/,
  blockLabelMax: 60,
  titleMax: 140,
  descriptionMax: 1000,
  notesMax: 2000,
  completedDateMax: 32,
  timePattern: /^([01][0-9]|2[0-3]):[0-5][0-9]$/,
  durationMin: 5,
  durationMax: 720,
  sortOrderMin: 0,
  sortOrderMax: 1000,
  timerMin: 5,
  timerMax: 240,
} as const;
