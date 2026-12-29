import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  DEFAULT_PREFERENCES,
  SCHEMA_LIMITS,
  type DayOfWeek,
  type NeonIntensity,
  type ScheduleTask,
  type TaskCategory,
  type UserPreferences,
  type WeekStartDay,
} from '../types/schedule';
import { db, handleFirestoreError, OperationType } from './firebase';

function toTask(id: string, data: Record<string, unknown>): ScheduleTask {
  return {
    id,
    day: (data.day as DayOfWeek) || 'Wednesday',
    blockLabel: String(data.blockLabel ?? 'Block').slice(0, SCHEMA_LIMITS.blockLabelMax),
    category: (data.category as TaskCategory) || 'custom',
    title: String(data.title ?? '').slice(0, SCHEMA_LIMITS.titleMax),
    description: String(data.description ?? '').slice(0, SCHEMA_LIMITS.descriptionMax),
    notes: String(data.notes ?? '').slice(0, SCHEMA_LIMITS.notesMax),
    startTime: String(data.startTime ?? '09:00'),
    endTime: String(data.endTime ?? '10:30'),
    durationMins: Number(data.durationMins ?? 90),
    completed: Boolean(data.completed),
    completedDate: String(data.completedDate ?? '').slice(0, SCHEMA_LIMITS.completedDateMax),
    sortOrder: Number(data.sortOrder ?? 0),
  };
}

function toPreferences(data: Record<string, unknown>): UserPreferences {
  return {
    weekStartDay: (data.weekStartDay as WeekStartDay) || DEFAULT_PREFERENCES.weekStartDay,
    neonIntensity: (data.neonIntensity as NeonIntensity) || DEFAULT_PREFERENCES.neonIntensity,
    widgetPinned: Boolean(data.widgetPinned),
    timerMinutes: Number(data.timerMinutes ?? DEFAULT_PREFERENCES.timerMinutes),
  };
}

export function subscribeUserTasks(
  uid: string,
  onData: (tasks: ScheduleTask[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/tasks`;
  const q = query(collection(db, path), where('ownerId', '==', uid), limit(200));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => toTask(d.id, d.data() as Record<string, unknown>));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function createCloudTask(uid: string, task: ScheduleTask): Promise<void> {
  const path = `users/${uid}/tasks/${task.id}`;
  try {
    await setDoc(doc(db, `users/${uid}/tasks`, task.id), {
      ownerId: uid,
      day: task.day,
      blockLabel: task.blockLabel.slice(0, SCHEMA_LIMITS.blockLabelMax),
      category: task.category,
      title: task.title.slice(0, SCHEMA_LIMITS.titleMax),
      description: task.description.slice(0, SCHEMA_LIMITS.descriptionMax),
      notes: task.notes.slice(0, SCHEMA_LIMITS.notesMax),
      startTime: task.startTime,
      endTime: task.endTime,
      durationMins: Math.max(SCHEMA_LIMITS.durationMin, Math.min(SCHEMA_LIMITS.durationMax, Math.round(task.durationMins))),
      completed: Boolean(task.completed),
      completedDate: task.completedDate.slice(0, SCHEMA_LIMITS.completedDateMax),
      sortOrder: Math.max(SCHEMA_LIMITS.sortOrderMin, Math.min(SCHEMA_LIMITS.sortOrderMax, Math.round(task.sortOrder))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCloudTaskDetails(uid: string, task: ScheduleTask): Promise<void> {
  const path = `users/${uid}/tasks/${task.id}`;
  try {
    await updateDoc(doc(db, `users/${uid}/tasks`, task.id), {
      day: task.day,
      blockLabel: task.blockLabel.slice(0, SCHEMA_LIMITS.blockLabelMax),
      category: task.category,
      title: task.title.slice(0, SCHEMA_LIMITS.titleMax),
      description: task.description.slice(0, SCHEMA_LIMITS.descriptionMax),
      notes: task.notes.slice(0, SCHEMA_LIMITS.notesMax),
      startTime: task.startTime,
      endTime: task.endTime,
      durationMins: Math.max(SCHEMA_LIMITS.durationMin, Math.min(SCHEMA_LIMITS.durationMax, Math.round(task.durationMins))),
      completed: Boolean(task.completed),
      completedDate: task.completedDate.slice(0, SCHEMA_LIMITS.completedDateMax),
      sortOrder: Math.max(SCHEMA_LIMITS.sortOrderMin, Math.min(SCHEMA_LIMITS.sortOrderMax, Math.round(task.sortOrder))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleCloudTaskCompletion(
  uid: string,
  taskId: string,
  completed: boolean,
  completedDate: string
): Promise<void> {
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await updateDoc(doc(db, `users/${uid}/tasks`, taskId), {
      completed,
      completedDate: completedDate.slice(0, SCHEMA_LIMITS.completedDateMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function rescheduleCloudTask(
  uid: string,
  taskId: string,
  day: DayOfWeek,
  startTime: string,
  endTime: string,
  durationMins: number,
  sortOrder: number
): Promise<void> {
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await updateDoc(doc(db, `users/${uid}/tasks`, taskId), {
      day,
      startTime,
      endTime,
      durationMins: Math.max(SCHEMA_LIMITS.durationMin, Math.min(SCHEMA_LIMITS.durationMax, Math.round(durationMins))),
      sortOrder: Math.max(SCHEMA_LIMITS.sortOrderMin, Math.min(SCHEMA_LIMITS.sortOrderMax, Math.round(sortOrder))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudTask(uid: string, taskId: string): Promise<void> {
  const path = `users/${uid}/tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, `users/${uid}/tasks`, taskId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function replaceCloudSchedule(uid: string, tasks: ScheduleTask[]): Promise<void> {
  const path = `users/${uid}/tasks`;
  try {
    const existingSnap = await getDocs(
      query(collection(db, path), where('ownerId', '==', uid), limit(200))
    );
    const batch = writeBatch(db);
    existingSnap.docs.forEach((d) => batch.delete(d.ref));
    for (const task of tasks) {
      batch.set(doc(db, path, task.id), {
        ownerId: uid,
        day: task.day,
        blockLabel: task.blockLabel.slice(0, SCHEMA_LIMITS.blockLabelMax),
        category: task.category,
        title: task.title.slice(0, SCHEMA_LIMITS.titleMax),
        description: task.description.slice(0, SCHEMA_LIMITS.descriptionMax),
        notes: task.notes.slice(0, SCHEMA_LIMITS.notesMax),
        startTime: task.startTime,
        endTime: task.endTime,
        durationMins: Math.max(SCHEMA_LIMITS.durationMin, Math.min(SCHEMA_LIMITS.durationMax, Math.round(task.durationMins))),
        completed: Boolean(task.completed),
        completedDate: task.completedDate.slice(0, SCHEMA_LIMITS.completedDateMax),
        sortOrder: Math.max(SCHEMA_LIMITS.sortOrderMin, Math.min(SCHEMA_LIMITS.sortOrderMax, Math.round(task.sortOrder))),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function resetCloudWeekCompletions(uid: string, tasks: ScheduleTask[]): Promise<void> {
  const path = `users/${uid}/tasks`;
  try {
    const batch = writeBatch(db);
    for (const task of tasks) {
      if (task.completed || task.completedDate) {
        batch.update(doc(db, path, task.id), {
          completed: false,
          completedDate: '',
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadCloudPreferences(uid: string): Promise<UserPreferences | null> {
  const path = `users/${uid}/preferences/settings`;
  try {
    const snap = await getDoc(doc(db, `users/${uid}/preferences`, 'settings'));
    if (!snap.exists()) return null;
    return toPreferences(snap.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCloudPreferences(uid: string, prefs: UserPreferences): Promise<void> {
  const path = `users/${uid}/preferences/settings`;
  try {
    await setDoc(doc(db, `users/${uid}/preferences`, 'settings'), {
      ownerId: uid,
      weekStartDay: prefs.weekStartDay,
      neonIntensity: prefs.neonIntensity,
      widgetPinned: prefs.widgetPinned,
      timerMinutes: Math.max(SCHEMA_LIMITS.timerMin, Math.min(SCHEMA_LIMITS.timerMax, Math.round(prefs.timerMinutes))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
