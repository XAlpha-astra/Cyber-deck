import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { FloatingMiniWidget, WidgetHubView } from './components/DesktopWidget';
import { ErrorBoundary } from './components/ErrorBoundary';
import { SettingsView } from './components/SettingsView';
import { TaskEditorModal } from './components/TaskEditorModal';
import { TodayView } from './components/TodayView';
import { TopBar } from './components/TopBar';
import { WeeklyView } from './components/WeeklyView';
import { createDefaultSchedule } from './data/defaultSchedule';
import { useFocusTimer } from './hooks/useFocusTimer';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  auth,
  formatAuthError,
  refreshCurrentUser,
  signInWithGitHub,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from './lib/firebase';
import {
  createCloudTask,
  deleteCloudTask,
  loadCloudPreferences,
  replaceCloudSchedule,
  rescheduleCloudTask,
  resetCloudWeekCompletions,
  saveCloudPreferences,
  subscribeUserTasks,
  toggleCloudTaskCompletion,
  updateCloudTaskDetails,
} from './lib/firestoreStore';
import {
  DEFAULT_PREFERENCES,
  type DayOfWeek,
  type FilterState,
  type ScheduleTask,
  type TaskDraft,
  type UserPreferences,
  type ViewMode,
} from './types/schedule';
import {
  detectDayConflicts,
  findNextPendingTask,
  formatIsoDate,
  getTodayDayName,
  resetWeekCompletions,
  sanitizeTaskDraft,
} from './utils/schedule';

const STORAGE_TASKS_KEY = 'cyber-deck-tasks-v1';
const STORAGE_PREFS_KEY = 'cyber-deck-prefs-v1';

function readLocalTasks(): ScheduleTask[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_TASKS_KEY);
    if (!raw) return createDefaultSchedule();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed as ScheduleTask[];
    return createDefaultSchedule();
  } catch {
    return createDefaultSchedule();
  }
}

function readLocalPrefs(): UserPreferences {
  try {
    const raw = window.localStorage.getItem(STORAGE_PREFS_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      weekStartDay: parsed.weekStartDay ?? DEFAULT_PREFERENCES.weekStartDay,
      neonIntensity: parsed.neonIntensity ?? DEFAULT_PREFERENCES.neonIntensity,
      widgetPinned: Boolean(parsed.widgetPinned),
      timerMinutes:
        typeof parsed.timerMinutes === 'number' && parsed.timerMinutes >= 5 && parsed.timerMinutes <= 240
          ? parsed.timerMinutes
          : DEFAULT_PREFERENCES.timerMinutes,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

function CyberDeckApp() {
  const todayDay = useMemo(() => getTodayDayName(), []);
  const isOnline = useOnlineStatus();

  const [tasks, setTasks] = useState<ScheduleTask[]>(() => readLocalTasks());
  const [preferences, setPreferences] = useState<UserPreferences>(() => readLocalPrefs());
  const [view, setView] = useState<ViewMode>('today');
  const [selectedDay, setSelectedDay] = useState<DayOfWeek>(() => todayDay);
  const [filters, setFilters] = useState<FilterState>({
    search: '',
    category: 'all',
    completion: 'all',
    day: 'all',
  });

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<ScheduleTask | null>(null);
  const [editorDefaultDay, setEditorDefaultDay] = useState<DayOfWeek>(todayDay);
  const [toast, setToast] = useState<string>('');

  // Firebase Auth & Sync state
  const [user, setUser] = useState<User | null>(null);
  const [emailVerified, setEmailVerified] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');
  const [syncTone, setSyncTone] = useState<'info' | 'error'>('info');
  const [cloudError, setCloudError] = useState<Error | null>(null);
  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;
  const canWriteCloud = Boolean(user && emailVerified);

  if (cloudError) {
    throw cloudError;
  }

  const timer = useFocusTimer(preferences.timerMinutes);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(''), 2800);
    return () => window.clearTimeout(id);
  }, [toast]);

  // Apply OLED neon intensity to root element
  useEffect(() => {
    document.documentElement.setAttribute('data-neon', preferences.neonIntensity);
  }, [preferences.neonIntensity]);

  // Mirror tasks & preferences locally for instant offline startup
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_TASKS_KEY, JSON.stringify(tasks));
    } catch {
      // ignore storage quota failures
    }
  }, [tasks]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_PREFS_KEY, JSON.stringify(preferences));
    } catch {
      // ignore storage quota failures
    }
  }, [preferences]);

  // Test Firestore connectivity once on boot and listen to Auth changes
  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setEmailVerified(Boolean(nextUser?.emailVerified));
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Subscribe to user's Firestore tasks when authenticated
  useEffect(() => {
    if (!authReady || !user) return;
    const uid = user.uid;
    let active = true;

    void loadCloudPreferences(uid)
      .then((cloudPrefs) => {
        if (active && cloudPrefs) {
          setPreferences(cloudPrefs);
        }
      })
      .catch(() => {
        // non-fatal preferences load
      });

    const unsub = subscribeUserTasks(
      uid,
      (cloudTasks) => {
        if (!active) return;
        if (cloudTasks.length > 0) {
          setTasks(cloudTasks);
          setSyncTone('info');
          setSyncMessage(`Synced ${cloudTasks.length} blocks from cloud.`);
        } else {
          setSyncTone('info');
          setSyncMessage(
            user.emailVerified
              ? 'Cloud account is empty. Click "Overwrite Cloud with Current View" to upload your current schedule.'
              : 'Verify the link sent to your inbox first, then upload your schedule to start syncing.'
          );
        }
      },
      (err) => {
        if (active) setCloudError(err);
      }
    );

    return () => {
      active = false;
      unsub();
    };
  }, [authReady, user]);

  const conflicts = useMemo(() => detectDayConflicts(tasks), [tasks]);

  const activeTimerTask = useMemo(() => {
    if (timer.taskId) {
      const found = tasks.find((t) => t.id === timer.taskId);
      if (found) return found;
    }
    return findNextPendingTask(tasks, selectedDay);
  }, [tasks, timer.taskId, selectedDay]);

  const handleToggleComplete = useCallback(
    (task: ScheduleTask) => {
      const nextCompleted = !task.completed;
      const completedDate = nextCompleted ? formatIsoDate() : '';
      setTasks((prev) =>
        prev.map((t) =>
          t.id === task.id ? { ...t, completed: nextCompleted, completedDate } : t
        )
      );
      showToast(nextCompleted ? `Completed "${task.title}"` : `Reopened "${task.title}"`);
      if (canWriteCloud && user) {
        void toggleCloudTaskCompletion(user.uid, task.id, nextCompleted, completedDate).catch(
          (err) => setCloudError(err instanceof Error ? err : new Error(String(err)))
        );
      }
    },
    [canWriteCloud, user, showToast]
  );

  const handleQuickMoveDay = useCallback(
    (task: ScheduleTask, nextDay: DayOfWeek) => {
      if (task.day === nextDay) return;
      const nextSortOrder = Math.min(
        1000,
        tasksRef.current.filter((t) => t.day === nextDay).length
      );
      setTasks((prev) =>
        prev.map((t) =>
          t.id === task.id ? { ...t, day: nextDay, sortOrder: nextSortOrder } : t
        )
      );
      showToast(`Moved "${task.title}" to ${nextDay}`);
      if (canWriteCloud && user) {
        void rescheduleCloudTask(
          user.uid,
          task.id,
          nextDay,
          task.startTime,
          task.endTime,
          task.durationMins,
          nextSortOrder
        ).catch((err) => setCloudError(err instanceof Error ? err : new Error(String(err))));
      }
    },
    [canWriteCloud, user, showToast]
  );

  const handleSaveTask = useCallback(
    (draft: TaskDraft) => {
      const existing = draft.id ? tasksRef.current.find((t) => t.id === draft.id) : undefined;
      const fallbackSort = tasksRef.current.filter((t) => t.day === draft.day).length;
      const result = sanitizeTaskDraft(draft, existing ? existing.sortOrder : fallbackSort);
      if (!result.ok) {
        showToast(result.error);
        return;
      }
      const saved = result.value;

      if (existing) {
        setTasks((prev) => prev.map((t) => (t.id === saved.id ? saved : t)));
        showToast(`Updated "${saved.title}"`);
        if (canWriteCloud && user) {
          void updateCloudTaskDetails(user.uid, saved).catch((err) =>
            setCloudError(err instanceof Error ? err : new Error(String(err)))
          );
        }
      } else {
        setTasks((prev) => [...prev, saved]);
        setSelectedDay(saved.day);
        showToast(`Added "${saved.title}" to ${saved.day}`);
        if (canWriteCloud && user) {
          void createCloudTask(user.uid, saved).catch((err) =>
            setCloudError(err instanceof Error ? err : new Error(String(err)))
          );
        }
      }

      setEditorOpen(false);
      setEditingTask(null);
    },
    [canWriteCloud, user, showToast]
  );

  const handleDeleteTask = useCallback(
    (taskId: string) => {
      const target = tasksRef.current.find((t) => t.id === taskId);
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      setEditorOpen(false);
      setEditingTask(null);
      if (target) showToast(`Deleted "${target.title}"`);
      if (canWriteCloud && user) {
        void deleteCloudTask(user.uid, taskId).catch((err) =>
          setCloudError(err instanceof Error ? err : new Error(String(err)))
        );
      }
    },
    [canWriteCloud, user, showToast]
  );

  const handleResetWeek = useCallback(() => {
    const current = tasksRef.current;
    setTasks(resetWeekCompletions(current));
    showToast('Weekly completions reset.');
    if (canWriteCloud && user) {
      void resetCloudWeekCompletions(user.uid, current).catch((err) =>
        setCloudError(err instanceof Error ? err : new Error(String(err)))
      );
    }
  }, [canWriteCloud, user, showToast]);

  const handleRestoreDefaults = useCallback(() => {
    const defaults = createDefaultSchedule();
    setTasks(defaults);
    setSelectedDay(todayDay);
    showToast('Restored default Wednesday schedule.');
    if (canWriteCloud && user) {
      void replaceCloudSchedule(user.uid, defaults).catch((err) =>
        setCloudError(err instanceof Error ? err : new Error(String(err)))
      );
    }
  }, [canWriteCloud, user, todayDay, showToast]);

  const handleChangePreferences = useCallback(
    (patch: Partial<UserPreferences>) => {
      setPreferences((prev) => {
        const next = { ...prev, ...patch };
        if (canWriteCloud && user) {
          void saveCloudPreferences(user.uid, next).catch((err) =>
            setCloudError(err instanceof Error ? err : new Error(String(err)))
          );
        }
        return next;
      });
      if (typeof patch.timerMinutes === 'number' && !timer.running) {
        timer.reset(patch.timerMinutes);
      }
    },
    [canWriteCloud, user, timer]
  );

  const handleFocusTask = useCallback(
    (task: ScheduleTask) => {
      timer.selectTask(task.id, task.durationMins);
      showToast(`Timer set to ${task.durationMins}m for "${task.title}"`);
    },
    [timer, showToast]
  );

  const openNewTaskModal = useCallback(
    (day?: DayOfWeek) => {
      setEditingTask(null);
      setEditorDefaultDay(day ?? selectedDay);
      setEditorOpen(true);
    },
    [selectedDay]
  );

  const openEditTaskModal = useCallback((task: ScheduleTask) => {
    setEditingTask(task);
    setEditorDefaultDay(task.day);
    setEditorOpen(true);
  }, []);

  const handleSignInGoogle = useCallback(async () => {
    setAuthBusy(true);
    setSyncMessage('');
    try {
      await signInWithGoogle();
      setSyncTone('info');
      showToast('Signed in to Cyber-deck cloud sync.');
    } catch (err) {
      setSyncTone('error');
      setSyncMessage(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  }, [showToast]);

  const handleSignInGitHub = useCallback(async () => {
    setAuthBusy(true);
    setSyncMessage('');
    try {
      const signedIn = await signInWithGitHub();
      setEmailVerified(Boolean(signedIn.emailVerified));
      setSyncTone('info');
      setSyncMessage(
        signedIn.emailVerified
          ? `Signed in with GitHub as ${signedIn.displayName || signedIn.email}. Cloud sync is active.`
          : 'Signed in with GitHub, but your primary email is not marked verified yet. Verify it on GitHub to unlock cloud writes.'
      );
      showToast('Signed in with GitHub.');
    } catch (err) {
      setSyncTone('error');
      setSyncMessage(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  }, [showToast]);

  const handleRefreshVerification = useCallback(async () => {
    setAuthBusy(true);
    try {
      const refreshed = await refreshCurrentUser();
      const verified = Boolean(refreshed?.emailVerified);
      setEmailVerified(verified);
      if (verified) {
        setSyncTone('info');
        setSyncMessage('Email verified! Cloud sync is now active.');
        showToast('Email verified.');
      } else {
        setSyncTone('error');
        setSyncMessage('Primary email is still unverified. Verify it in your account settings, then check again.');
      }
    } catch (err) {
      setSyncTone('error');
      setSyncMessage(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  }, [showToast]);

  const handleSignOut = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signOutUser();
      setEmailVerified(false);
      setSyncTone('info');
      setSyncMessage('Signed out. Changes are saved locally.');
      showToast('Signed out.');
    } finally {
      setAuthBusy(false);
    }
  }, [showToast]);

  const handlePushLocalToCloud = useCallback(async () => {
    if (!user || !emailVerified) return;
    setSyncTone('info');
    setSyncMessage('Uploading schedule...');
    try {
      await replaceCloudSchedule(user.uid, tasksRef.current);
      await saveCloudPreferences(user.uid, preferences);
      setSyncTone('info');
      setSyncMessage(`Uploaded ${tasksRef.current.length} blocks to cloud.`);
      showToast('Cloud schedule updated.');
    } catch (err) {
      setCloudError(err instanceof Error ? err : new Error(String(err)));
    }
  }, [user, emailVerified, preferences, showToast]);

  const toggleFloatingWidget = useCallback(() => {
    handleChangePreferences({ widgetPinned: !preferences.widgetPinned });
  }, [handleChangePreferences, preferences.widgetPinned]);

  return (
    <div className="min-h-screen bg-[var(--oled-bg)] text-[var(--oled-text)] flex flex-col">
      <TopBar
        view={view}
        onChangeView={setView}
        onAddTask={() => openNewTaskModal(selectedDay)}
      />

      {!isOnline && (
        <div
          role="status"
          className="border-b border-amber-500/30 bg-amber-950/40 px-4 py-2 text-center text-xs text-amber-200"
        >
          Offline mode — changes are saved locally in this browser.
        </div>
      )}

      <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {view === 'today' && (
          <TodayView
            tasks={tasks}
            selectedDay={selectedDay}
            todayDay={todayDay}
            weekStartDay={preferences.weekStartDay}
            filters={filters}
            conflicts={conflicts}
            timer={timer}
            activeTimerTask={activeTimerTask}
            widgetOpen={preferences.widgetPinned}
            onSelectDay={setSelectedDay}
            onChangeFilters={(next) => setFilters((prev) => ({ ...prev, ...next }))}
            onToggleComplete={handleToggleComplete}
            onEditTask={openEditTaskModal}
            onQuickMoveDay={handleQuickMoveDay}
            onFocusTask={handleFocusTask}
            onAddTaskForDay={openNewTaskModal}
            onToggleFloatingWidget={toggleFloatingWidget}
          />
        )}

        {view === 'weekly' && (
          <WeeklyView
            tasks={tasks}
            todayDay={todayDay}
            weekStartDay={preferences.weekStartDay}
            filters={filters}
            conflicts={conflicts}
            activeTimerTaskId={activeTimerTask?.id ?? null}
            onChangeFilters={(next) => setFilters((prev) => ({ ...prev, ...next }))}
            onToggleComplete={handleToggleComplete}
            onEditTask={openEditTaskModal}
            onQuickMoveDay={handleQuickMoveDay}
            onFocusTask={handleFocusTask}
            onAddTaskForDay={openNewTaskModal}
            onResetWeek={handleResetWeek}
          />
        )}

        {view === 'widget' && (
          <WidgetHubView
            tasks={tasks}
            todayDay={selectedDay}
            timer={timer}
            floatingOpen={preferences.widgetPinned}
            onToggleFloating={toggleFloatingWidget}
            onToggleComplete={handleToggleComplete}
            onFocusTask={handleFocusTask}
          />
        )}

        {view === 'settings' && (
          <SettingsView
            user={user}
            emailVerified={emailVerified}
            authBusy={authBusy}
            syncMessage={syncMessage}
            syncTone={syncTone}
            preferences={preferences}
            tasks={tasks}
            onSignInGoogle={() => void handleSignInGoogle()}
            onSignInGitHub={() => void handleSignInGitHub()}
            onRefreshVerification={() => void handleRefreshVerification()}
            onSignOut={() => void handleSignOut()}
            onPushLocalToCloud={() => void handlePushLocalToCloud()}
            onChangePreferences={handleChangePreferences}
            onResetWeek={handleResetWeek}
            onRestoreDefaults={handleRestoreDefaults}
          />
        )}
      </main>

      <footer className="border-t border-[var(--oled-border)] px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-2 text-xs text-[var(--oled-text-dim)]">
          <span>Cyber-deck · Weekly schedule starting {preferences.weekStartDay}</span>
          <span>
            {user ? `Cloud sync · ${user.email ?? 'Connected'}` : 'Local storage · Sign in under Settings for cloud sync'}
          </span>
        </div>
      </footer>

      <FloatingMiniWidget
        open={preferences.widgetPinned && view !== 'widget'}
        tasks={tasks}
        todayDay={selectedDay}
        timer={timer}
        onToggleComplete={handleToggleComplete}
        onFocusTask={handleFocusTask}
        onClose={() => handleChangePreferences({ widgetPinned: false })}
      />

      <TaskEditorModal
        open={editorOpen}
        initialTask={editingTask}
        defaultDay={editorDefaultDay}
        onClose={() => {
          setEditorOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
        onDelete={handleDeleteTask}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-4 z-50 rounded-lg border border-[var(--neon-soft)]/50 bg-[#08120c] px-4 py-2.5 text-xs font-medium text-[var(--oled-text)] shadow-lg"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <CyberDeckApp />
    </ErrorBoundary>
  );
}
