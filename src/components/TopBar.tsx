import { Plus } from 'lucide-react';
import type { ViewMode } from '../types/schedule';

interface TopBarProps {
  view: ViewMode;
  onChangeView: (view: ViewMode) => void;
  onAddTask: () => void;
}

const NAV_ITEMS: { id: ViewMode; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'widget', label: 'Widget' },
  { id: 'settings', label: 'Settings' },
];

export function TopBar({ view, onChangeView, onAddTask }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--oled-border)] bg-[#030503]/92 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-4 px-4 py-3 sm:gap-8 sm:px-6">
        <button
          type="button"
          onClick={() => onChangeView('today')}
          className="font-display text-lg font-bold tracking-tight text-[var(--oled-text)] hover:text-[var(--neon)] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--neon)] rounded"
        >
          Cyber-deck
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeView(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--neon)] rounded ${
                  active
                    ? 'text-[var(--neon)]'
                    : 'text-[var(--oled-text-muted)] hover:text-[var(--oled-text)]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[13px] h-[2px] bg-[var(--neon)]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onAddTask}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--neon)] px-3.5 py-2 text-xs font-semibold text-[#030503] hover:brightness-110 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--neon)]"
          >
            <Plus className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
            <span>Add Task</span>
          </button>
        </div>
      </div>

      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center justify-around border-t border-[var(--oled-border)] px-2"
      >
        {NAV_ITEMS.map((item) => {
          const active = view === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeView(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`relative flex-1 py-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active ? 'text-[var(--neon)]' : 'text-[var(--oled-text-muted)]'
              }`}
            >
              {item.label}
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-3 bottom-0 h-[2px] bg-[var(--neon)]"
                />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
