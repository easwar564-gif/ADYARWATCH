import React, { useState } from 'react';
import {
  LayoutDashboard,
  ScanSearch,
  BrainCircuit,
  Map as MapIcon,
  Route,
  FileDown,
  MoreHorizontal,
  X,
  Moon,
  Sun,
} from 'lucide-react';
import { NavSection } from '../types/disaster';

interface SidebarNavProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  floodSeverityDelta: number;
  theme: 'paper' | 'night-watch';
  onToggleTheme: () => void;
}

const RAIL_ITEMS: {
  id: NavSection;
  index: string;
  shortLabel: string;
  fullLabel: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  {
    id: 'command',
    index: '01',
    shortLabel: 'COMMAND',
    fullLabel: 'Command Centre',
    icon: LayoutDashboard,
  },
  {
    id: 'assessment',
    index: '02',
    shortLabel: 'ASSESS',
    fullLabel: 'Disaster Assessment',
    icon: ScanSearch,
  },
  {
    id: 'intelligence',
    index: '03',
    shortLabel: 'AGENTS',
    fullLabel: 'AI Intelligence',
    icon: BrainCircuit,
  },
  {
    id: 'map',
    index: '04',
    shortLabel: 'ATLAS MAP',
    fullLabel: 'Geographic Map',
    icon: MapIcon,
  },
  {
    id: 'rescue',
    index: '05',
    shortLabel: 'RESCUE',
    fullLabel: 'Rescue Operations',
    icon: Route,
  },
  {
    id: 'exports',
    index: '06',
    shortLabel: 'EXPORTS',
    fullLabel: 'Reports & Exports',
    icon: FileDown,
  },
];

export const SidebarNav: React.FC<SidebarNavProps> = ({
  activeSection,
  onSelectSection,
  floodSeverityDelta,
  theme,
  onToggleTheme,
}) => {
  const [moreOpen, setMoreOpen] = useState(false);

  // Tide gauge ruler level (20% to 92%)
  const rulerFill = Math.max(
    20,
    Math.min(92, Math.round(50 + floodSeverityDelta * 1.1))
  );

  const mobilePrimary: NavSection[] = ['command', 'assessment', 'map', 'rescue'];

  const handleRailKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    let nextIndex: number | null = null;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
      nextIndex = (index + 1) % RAIL_ITEMS.length;
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
      nextIndex = (index - 1 + RAIL_ITEMS.length) % RAIL_ITEMS.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = RAIL_ITEMS.length - 1;
    }
    if (nextIndex !== null) {
      e.preventDefault();
      const target = RAIL_ITEMS[nextIndex];
      onSelectSection(target.id);
      const container = e.currentTarget.closest('nav');
      const buttons = container?.querySelectorAll<HTMLButtonElement>('button[data-rail-item]');
      buttons?.[nextIndex]?.focus();
    }
  };

  return (
    <>
      {/* Desktop Slim Vertical Rail with Rotated 90deg Mono Labels + Tide-Gauge Ruler */}
      <aside
        aria-label="Primary atlas navigation"
        className="hidden lg:flex w-16 shrink-0 border-r-2 border-[var(--border-ink)] bg-[var(--bg-surface-deep)] flex-col items-center justify-between py-3 relative"
      >
        {/* Thin Tide-Gauge Ruler along extreme left edge */}
        <div
          aria-hidden="true"
          className="absolute left-0 top-0 bottom-0 w-2 border-r border-[var(--border-ink)] bg-[var(--bg-surface)] flex flex-col justify-end"
          title={`Simulated flood-severity gauge: ${rulerFill}%`}
        >
          <div
            style={{ height: `${rulerFill}%` }}
            className="w-full transition-all duration-500 bg-[var(--verdigris)] border-t border-[var(--border-ink)]"
          />
        </div>

        <nav
          aria-label="Atlas stations"
          className="flex flex-col items-center gap-2 w-full pl-2 pr-1"
        >
          {RAIL_ITEMS.map((item, idx) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-rail-item={item.id}
                onClick={() => onSelectSection(item.id)}
                onKeyDown={(e) => handleRailKeyDown(e, idx)}
                title={`${item.index} ${item.fullLabel}`}
                aria-label={`${item.index} ${item.fullLabel}`}
                aria-current={isActive ? 'page' : undefined}
                className={`w-11 py-2.5 px-1 flex flex-col items-center gap-1.5 border-2 rounded-[2px] transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[var(--turmeric)] text-[#1C1A17] border-[var(--border-ink)] shadow-[3px_3px_0_var(--shadow-ink)]'
                    : 'bg-[var(--bg-surface)] text-[var(--text-primary)] border-transparent hover:border-[var(--border-ink)]'
                }`}
              >
                <span className="font-mono text-[11px] font-bold leading-none">
                  {item.index}
                </span>
                <Icon className="w-4 h-4 shrink-0" strokeWidth={1.6} aria-hidden="true" />
                <span className="rail-label-vertical font-mono text-[11px] font-bold uppercase tracking-[0.14em] leading-none py-0.5 whitespace-nowrap">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Bottom survey sheet marker */}
        <div className="pl-2 flex flex-col items-center gap-1 text-[var(--text-secondary)]">
          <span className="rail-label-vertical font-mono text-[11px] uppercase tracking-[0.12em]">
            TIDE {floodSeverityDelta >= 0 ? `+${floodSeverityDelta}` : floodSeverityDelta}
          </span>
        </div>
      </aside>

      {/* Mobile Bottom Tab Bar (<= 15% height) + "More" Sheet */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-14 border-t-2 border-[var(--border-ink)] bg-[var(--bg-surface)] grid grid-cols-5"
      >
        {RAIL_ITEMS.filter((i) => mobilePrimary.includes(i.id)).map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectSection(item.id);
                setMoreOpen(false);
              }}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-mono uppercase border-r border-[var(--border-ink)]/25 cursor-pointer ${
                isActive
                  ? 'bg-[var(--turmeric)] text-[#1C1A17] font-bold'
                  : 'text-[var(--text-primary)]'
              }`}
            >
              <Icon className="w-4 h-4" strokeWidth={1.6} aria-hidden="true" />
              <span className="truncate max-w-[64px]">{item.shortLabel}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setMoreOpen((v) => !v)}
          aria-expanded={moreOpen}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-mono uppercase cursor-pointer ${
            activeSection === 'intelligence' || activeSection === 'exports' || moreOpen
              ? 'bg-[var(--monsoon-indigo)] text-[var(--brand-contrast)] font-bold'
              : 'text-[var(--text-primary)]'
          }`}
        >
          <MoreHorizontal className="w-4 h-4" strokeWidth={1.6} aria-hidden="true" />
          <span>MORE</span>
        </button>
      </nav>

      {/* Mobile "More" Sheet */}
      {moreOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex flex-col justify-end bg-black/50">
          <div
            className="flex-1"
            onClick={() => setMoreOpen(false)}
            aria-hidden="true"
          />
          <div className="bg-[var(--bg-surface)] border-t-2 border-[var(--border-ink)] p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-[var(--border-ink)]/30 pb-2">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
                Additional Atlas Modules
              </span>
              <button
                type="button"
                onClick={() => setMoreOpen(false)}
                aria-label="Close more sheet"
                className="p-1 border border-[var(--border-ink)] bg-[var(--bg-surface-deep)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2">
              {RAIL_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectSection(item.id);
                      setMoreOpen(false);
                    }}
                    className={`flex items-center gap-3 px-3 py-2.5 border-2 border-[var(--border-ink)] text-left font-mono text-xs uppercase cursor-pointer ${
                      active
                        ? 'bg-[var(--turmeric)] text-[#1C1A17] font-bold'
                        : 'bg-[var(--bg-surface-deep)] text-[var(--text-primary)]'
                    }`}
                  >
                    <span className="font-bold">{item.index}</span>
                    <Icon className="w-4 h-4" strokeWidth={1.6} />
                    <span>{item.fullLabel}</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={onToggleTheme}
                className="flex items-center gap-3 px-3 py-2.5 border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] text-left font-mono text-xs uppercase cursor-pointer"
              >
                {theme === 'paper' ? (
                  <>
                    <Moon className="w-4 h-4" />
                    <span>Switch to Night Watch Theme</span>
                  </>
                ) : (
                  <>
                    <Sun className="w-4 h-4 text-[var(--turmeric)]" />
                    <span>Switch to Paper Atlas Theme</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
