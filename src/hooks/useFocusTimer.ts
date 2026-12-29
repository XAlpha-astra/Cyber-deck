import { useCallback, useEffect, useRef, useState } from 'react';

export interface FocusTimerState {
  taskId: string | null;
  totalSeconds: number;
  remainingSeconds: number;
  running: boolean;
  finished: boolean;
  toggle: () => void;
  reset: (mins?: number) => void;
  adjustMinutes: (delta: number) => void;
  selectTask: (taskId: string | null, durationMins: number) => void;
}

export function useFocusTimer(defaultMinutes: number): FocusTimerState {
  const [taskId, setTaskId] = useState<string | null>(null);
  const [totalSeconds, setTotalSeconds] = useState(() => defaultMinutes * 60);
  const [remainingSeconds, setRemainingSeconds] = useState(() => defaultMinutes * 60);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const targetEndRef = useRef<number | null>(null);

  useEffect(() => {
    if (!running) {
      targetEndRef.current = null;
      return;
    }

    targetEndRef.current = Date.now() + remainingSeconds * 1000;
    const id = window.setInterval(() => {
      if (targetEndRef.current === null) return;
      const next = Math.max(0, Math.round((targetEndRef.current - Date.now()) / 1000));
      setRemainingSeconds(next);
      if (next <= 0) {
        setRunning(false);
        setFinished(true);
        targetEndRef.current = null;
      }
    }, 250);

    return () => window.clearInterval(id);
    // Intentionally depend on running only so targetEndRef drives drift-free countdown.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  const toggle = useCallback(() => {
    setFinished(false);
    setRunning((prev) => {
      if (!prev && remainingSeconds <= 0) {
        setRemainingSeconds(totalSeconds);
      }
      return !prev;
    });
  }, [remainingSeconds, totalSeconds]);

  const reset = useCallback(
    (mins?: number) => {
      const nextTotal = Math.max(60, Math.round((mins ?? defaultMinutes) * 60));
      setRunning(false);
      setFinished(false);
      setTotalSeconds(nextTotal);
      setRemainingSeconds(nextTotal);
    },
    [defaultMinutes]
  );

  const adjustMinutes = useCallback((delta: number) => {
    const deltaSecs = delta * 60;
    setFinished(false);
    setRemainingSeconds((prev) => {
      const next = Math.max(60, Math.min(240 * 60, prev + deltaSecs));
      if (targetEndRef.current !== null) {
        targetEndRef.current = Date.now() + next * 1000;
      }
      setTotalSeconds((curTotal) => Math.max(curTotal, next));
      return next;
    });
  }, []);

  const selectTask = useCallback((nextTaskId: string | null, durationMins: number) => {
    const secs = Math.max(60, Math.round(durationMins * 60));
    setTaskId(nextTaskId);
    setRunning(false);
    setFinished(false);
    setTotalSeconds(secs);
    setRemainingSeconds(secs);
  }, []);

  return {
    taskId,
    totalSeconds,
    remainingSeconds,
    running,
    finished,
    toggle,
    reset,
    adjustMinutes,
    selectTask,
  };
}
