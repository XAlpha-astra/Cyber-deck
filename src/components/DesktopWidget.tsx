import { useRef, useState } from 'react';
import {
  Check,
  Download,
  ExternalLink,
  GripHorizontal,
  Minimize2,
  Maximize2,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import type { FocusTimerState } from '../hooks/useFocusTimer';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { DayOfWeek, ScheduleTask } from '../types/schedule';
import {
  buildStandaloneWidgetHtml,
  computeProgress,
  formatTimer,
  sortTasksForDay,
} from '../utils/schedule';

interface FloatingWidgetProps {
  open: boolean;
  tasks: ScheduleTask[];
  todayDay: DayOfWeek;
  timer: FocusTimerState;
  onToggleComplete: (task: ScheduleTask) => void;
  onFocusTask: (task: ScheduleTask) => void;
  onClose: () => void;
}

export function FloatingMiniWidget({
  open,
  tasks,
  todayDay,
  timer,
  onToggleComplete,
  onFocusTask,
  onClose,
}: FloatingWidgetProps) {
  const [minimized, setMinimized] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  if (!open) return null;

  const todayTasks = sortTasksForDay(tasks.filter((t) => t.day === todayDay));
  const stats = computeProgress(todayTasks);
  const nextTask = todayTasks.find((t) => !t.completed) ?? todayTasks[0] ?? null;

  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: rect.left,
      origY: rect.top,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    const maxX = Math.max(8, window.innerWidth - 320);
    const maxY = Math.max(8, window.innerHeight - 80);
    setPos({
      x: Math.max(8, Math.min(maxX, dragRef.current.origX + dx)),
      y: Math.max(8, Math.min(maxY, dragRef.current.origY + dy)),
    });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const style: React.CSSProperties = pos
    ? { left: `${pos.x}px`, top: `${pos.y}px` }
    : { right: '16px', bottom: '16px' };

  return (
    <aside
      ref={containerRef}
      aria-label="Cyber-deck quick-access widget"
      data-testid="floating-mini-widget"
      style={style}
      className="fixed z-40 w-[308px] max-w-[calc(100vw-2rem)] rounded-2xl border border-[var(--neon-soft)]/60 bg-[#060b08] shadow-[var(--neon-shadow)] overflow-hidden"
    >
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="flex items-center justify-between gap-2 border-b border-[var(--oled-border)] px-3.5 py-2.5 cursor-grab active:cursor-grabbing select-none"
      >
        <div className="flex items-center gap-2 min-w-0">
          <GripHorizontal className="h-3.5 w-3.5 text-[var(--oled-text-dim)] shrink-0" aria-hidden="true" />
          <span className="font-display text-xs font-bold text-[var(--neon)] whitespace-nowrap">
            Cyber-deck
          </span>
          <span className="font-mono-num text-[11px] text-[var(--oled-text-muted)] truncate">
            {todayDay.slice(0, 3)} · {stats.completedCount}/{stats.totalCount}
          </span>
        </div>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setMinimized((m) => !m)}
            aria-label={minimized ? 'Expand widget' : 'Minimize widget'}
            className="rounded p-1 text-[var(--oled-text-muted)] hover:text-[var(--oled-text)] hover:bg-[#101c14] cursor-pointer"
          >
            {minimized ? (
              <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick-access widget"
            className="rounded p-1 text-[var(--oled-text-muted)] hover:text-[var(--oled-text)] hover:bg-[#101c14] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {minimized ? (
        <div className="flex items-center justify-between gap-3 px-3.5 py-2.5">
          <span className="font-mono-num text-sm font-semibold text-[var(--oled-text)]">
            {formatTimer(timer.remainingSeconds)}
          </span>
          <button
            type="button"
            onClick={timer.toggle}
            className="inline-flex items-center gap-1 rounded-md bg-[var(--neon)] px-2.5 py-1 text-[11px] font-semibold text-[#030503] cursor-pointer"
          >
            {timer.running ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            <span>{timer.running ? 'Pause' : 'Start'}</span>
          </button>
        </div>
      ) : (
        <div className="p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2 rounded-lg border border-[var(--oled-border)] bg-[#040705] px-3 py-2.5">
            <div>
              <p className="font-mono-num text-xl font-semibold text-[var(--oled-text)] leading-none">
                {formatTimer(timer.remainingSeconds)}
              </p>
              <p className="mt-1 text-[11px] text-[var(--oled-text-dim)] truncate max-w-[140px]">
                {nextTask ? nextTask.blockLabel : 'No pending block'}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={timer.toggle}
                aria-label={timer.running ? 'Pause widget timer' : 'Start widget timer'}
                className="inline-flex items-center gap-1 rounded-md bg-[var(--neon)] px-2.5 py-1.5 text-[11px] font-semibold text-[#030503] hover:brightness-110 cursor-pointer"
              >
                {timer.running ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                <span>{timer.running ? 'Pause' : 'Start'}</span>
              </button>
              <button
                type="button"
                onClick={() => timer.reset()}
                aria-label="Reset widget timer"
                className="rounded-md border border-[var(--oled-border-strong)] p-1.5 text-[var(--oled-text-muted)] hover:text-[var(--oled-text)] cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            </div>
          </div>

          <div className="max-h-48 overflow-y-auto oled-scrollbar space-y-1.5">
            {todayTasks.length === 0 ? (
              <p className="py-3 text-center text-xs text-[var(--oled-text-dim)]">
                No tasks scheduled for {todayDay}.
              </p>
            ) : (
              todayTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-start gap-2 rounded-lg px-2 py-1.5 hover:bg-[#0d1610] transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => onToggleComplete(task)}
                    aria-label={`Widget toggle complete: ${task.title}`}
                    className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer ${
                      task.completed
                        ? 'border-[var(--neon)] bg-[var(--neon)] text-[#030503]'
                        : 'border-[#2c4d36] text-transparent hover:border-[var(--neon-soft)]'
                    }`}
                  >
                    <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onFocusTask(task)}
                    className="min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <p
                      className={`text-xs font-medium truncate ${
                        task.completed
                          ? 'line-through text-[var(--oled-text-dim)]'
                          : 'text-[var(--oled-text)]'
                      }`}
                    >
                      {task.title}
                    </p>
                    <p className="font-mono-num text-[10px] text-[var(--oled-text-dim)]">
                      {task.startTime}–{task.endTime} · {task.blockLabel}
                    </p>
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </aside>
  );
}

interface WidgetHubViewProps {
  tasks: ScheduleTask[];
  todayDay: DayOfWeek;
  timer: FocusTimerState;
  floatingOpen: boolean;
  onToggleFloating: () => void;
  onToggleComplete: (task: ScheduleTask) => void;
  onFocusTask: (task: ScheduleTask) => void;
}

export function WidgetHubView({
  tasks,
  todayDay,
  timer,
  floatingOpen,
  onToggleFloating,
  onToggleComplete,
  onFocusTask,
}: WidgetHubViewProps) {
  const [pipNotice, setPipNotice] = useState('');
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const todayTasks = sortTasksForDay(tasks.filter((t) => t.day === todayDay));
  const stats = computeProgress(todayTasks);

  const handlePopOutPiP = async () => {
    setPipNotice('');
    const pipApi = (
      window as unknown as {
        documentPictureInPicture?: {
          requestWindow: (opts: { width: number; height: number }) => Promise<Window>;
        };
      }
    ).documentPictureInPicture;

    if (!pipApi) {
      if (!floatingOpen) onToggleFloating();
      setPipNotice(
        'Always-on-top Picture-in-Picture is not supported in this browser frame. The in-app floating mini-widget has been opened instead, or download the standalone widget file below.'
      );
      return;
    }

    try {
      const pipWin = await pipApi.requestWindow({ width: 340, height: 420 });
      const html = buildStandaloneWidgetHtml(tasks, todayDay);
      pipWin.document.open();
      pipWin.document.write(html);
      pipWin.document.close();
      setPipNotice('Floating desktop widget launched.');
    } catch {
      if (!floatingOpen) onToggleFloating();
      setPipNotice(
        'Could not open Picture-in-Picture window here. Opened the in-app floating mini-widget instead.'
      );
    }
  };

  const handleDownloadStandalone = () => {
    const html = buildStandaloneWidgetHtml(tasks, todayDay);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cyber-deck-widget-${todayDay.toLowerCase()}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-[var(--oled-border)] pb-5">
        <p className="font-mono-num text-xs text-[var(--oled-text-muted)]">
          Quick access while working in Konsole, TryHackMe, or Packet Tracer
        </p>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[var(--oled-text)]">
          Desktop Widget
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Live Preview */}
        <section
          aria-label="Desktop widget preview"
          className="lg:col-span-5 rounded-2xl border border-[var(--oled-border-strong)] bg-[var(--oled-surface)] overflow-hidden"
        >
          <div className="flex items-center justify-between border-b border-[var(--oled-border)] px-4 py-3">
            <span className="font-display text-sm font-bold text-[var(--neon)]">
              Cyber-deck Widget
            </span>
            <span className="font-mono-num text-xs text-[var(--oled-text-muted)]">
              {todayDay} · {stats.completedCount}/{stats.totalCount}
            </span>
          </div>

          <div className="flex items-center justify-between border-b border-[var(--oled-border)] px-4 py-4">
            <span className="font-mono-num text-3xl font-semibold text-[var(--oled-text)]">
              {formatTimer(timer.remainingSeconds)}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={timer.toggle}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--neon)] px-3.5 py-2 text-xs font-semibold text-[#030503] hover:brightness-110 cursor-pointer"
              >
                {timer.running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                <span>{timer.running ? 'Pause' : 'Start'}</span>
              </button>
              <button
                type="button"
                onClick={() => timer.reset()}
                aria-label="Reset preview timer"
                className="rounded-lg border border-[var(--oled-border-strong)] p-2 text-[var(--oled-text-muted)] hover:text-[var(--oled-text)] cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="divide-y divide-[#121e16]">
            {todayTasks.map((task) => (
              <div key={task.id} className="flex items-start gap-3 px-4 py-3">
                <button
                  type="button"
                  onClick={() => onToggleComplete(task)}
                  aria-label={`Complete ${task.title}`}
                  className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer ${
                    task.completed
                      ? 'border-[var(--neon)] bg-[var(--neon)] text-[#030503]'
                      : 'border-[#2c4d36] text-transparent hover:border-[var(--neon-soft)]'
                  }`}
                >
                  <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onFocusTask(task)}
                  className="min-w-0 flex-1 text-left cursor-pointer"
                >
                  <p
                    className={`text-sm font-medium ${
                      task.completed
                        ? 'line-through text-[var(--oled-text-dim)]'
                        : 'text-[var(--oled-text)] hover:text-[var(--neon)]'
                    }`}
                  >
                    {task.title}
                  </p>
                  <p className="mt-0.5 font-mono-num text-xs text-[var(--oled-text-muted)]">
                    {task.startTime}–{task.endTime} · {task.blockLabel} · {task.durationMins}m
                  </p>
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Launch Actions */}
        <div className="lg:col-span-7 space-y-4">
          <div className="rounded-xl border border-[var(--oled-border)] bg-[var(--oled-surface)] p-5 space-y-3">
            <h2 className="font-display text-base font-semibold text-[var(--oled-text)]">
              In-App Floating Mini-Widget
            </h2>
            <p className="text-sm text-[var(--oled-text-muted)] leading-relaxed">
              Pin a compact, draggable OLED widget inside Cyber-deck that stays visible across Today, Weekly, and Settings views so your timer and checkboxes stay one click away.
            </p>
            <button
              type="button"
              onClick={onToggleFloating}
              className="rounded-lg bg-[var(--neon)] px-4 py-2 text-xs font-semibold text-[#030503] hover:brightness-110 transition-all cursor-pointer"
            >
              {floatingOpen ? 'Hide Floating Widget' : 'Pin Floating Widget'}
            </button>
          </div>

          <div className="rounded-xl border border-[var(--oled-border)] bg-[var(--oled-surface)] p-5 space-y-3">
            <h2 className="font-display text-base font-semibold text-[var(--oled-text)]">
              Always-On-Top &amp; Standalone Desktop Widget
            </h2>
            <p className="text-sm text-[var(--oled-text-muted)] leading-relaxed">
              Pop out an always-on-top Picture-in-Picture window on desktop Chromium/Edge, or download a single self-contained HTML widget you can run locally on Linux/Parrot OS or pin as a browser app window.
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handlePopOutPiP}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--neon-soft)] bg-[var(--neon-tint)] px-4 py-2 text-xs font-semibold text-[var(--neon)] hover:bg-[var(--neon)]/20 transition-colors cursor-pointer"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Pop Out Widget Window</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadStandalone}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--oled-border-strong)] bg-[var(--oled-elevated)] px-4 py-2 text-xs font-medium text-[var(--oled-text)] hover:border-[var(--neon-soft)] transition-colors cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download Standalone Widget (.html)</span>
              </button>
            </div>
            {pipNotice && (
              <p className="text-xs text-[var(--oled-text-muted)] leading-relaxed">{pipNotice}</p>
            )}
          </div>

          <div className="rounded-xl border border-[var(--oled-border)] bg-[var(--oled-surface)] p-5 space-y-3">
            <h2 className="font-display text-base font-semibold text-[var(--oled-text)]">
              Install as Desktop / Mobile App
            </h2>
            <p className="text-sm text-[var(--oled-text-muted)] leading-relaxed">
              {isInstalled
                ? 'Cyber-deck is already running in standalone app mode.'
                : 'Install Cyber-deck as a standalone PWA window with offline access and no browser toolbar clutter.'}
            </p>
            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={install}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--oled-border-strong)] bg-[var(--oled-elevated)] px-4 py-2 text-xs font-semibold text-[var(--oled-text)] hover:border-[var(--neon-soft)] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Install Cyber-deck</span>
              </button>
            )}
            {!isInstalled && isIOS && (
              <button
                type="button"
                onClick={() => setShowIOSGuide((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--oled-border-strong)] px-4 py-2 text-xs font-medium text-[var(--oled-text)] cursor-pointer"
              >
                Install on iOS
              </button>
            )}
            {showIOSGuide && (
              <p className="text-xs text-[var(--oled-text-muted)] leading-relaxed">
                Tap Share in Safari, then choose Add to Home Screen.
              </p>
            )}
            {!isInstalled && !isInstallable && !isIOS && (
              <p className="text-xs text-[var(--oled-text-dim)] leading-relaxed">
                Tip: In Chrome, Edge, or Brave, open the browser menu and select Install Cyber-deck / Create shortcut (Open as window) for a dedicated desktop window.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
