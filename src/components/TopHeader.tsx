import React, { useEffect, useState } from 'react';
import { Compass, Moon, Sun, ScanSearch } from 'lucide-react';

interface TopHeaderProps {
  geminiConfigured: boolean | null;
  theme: 'paper' | 'night-watch';
  onToggleTheme: () => void;
  onStartAssessment: () => void;
  floodSeverityDelta: number;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  geminiConfigured,
  theme,
  onToggleTheme,
  onStartAssessment,
  floodSeverityDelta,
}) => {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formattedDate = now.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const formattedTime = now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

  // Map floodSeverityDelta (-20..+40) to tide ruler percentage (25%..95%)
  const tidePercent = Math.max(
    18,
    Math.min(96, Math.round(48 + floodSeverityDelta * 1.15))
  );

  const tickerText =
    'SIMULATED DEMONSTRATION SCENARIO ACTIVE · CHENNAI ADYAR RIVER CORRIDOR (SHEET 66 C/12) · NO LIVE RESERVOIR GAUGES OR HOSPITAL FEEDS CONNECTED · AI OUTPUTS ARE VISUAL ESTIMATES REQUIRING FIELD VERIFICATION · EXACT GPS COORDINATES ARE NEVER INVENTED FROM PIXELS · ';

  return (
    <header className="sticky top-0 z-30 bg-[var(--bg-surface)] border-b-2 border-[var(--border-ink)]">
      {/* Survey Masthead */}
      <div className="px-3 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        {/* Left: Title Block + Stamp */}
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <div className="w-9 h-9 border-2 border-[var(--border-ink)] bg-[var(--turmeric)] flex items-center justify-center shrink-0 shadow-[2px_2px_0_var(--shadow-ink)]">
            <Compass className="w-5 h-5 text-[#1C1A17]" strokeWidth={1.75} />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="font-display font-black tracking-tight text-xl sm:text-2xl text-[var(--text-primary)] leading-none whitespace-nowrap">
                ADYARWATCH
              </span>
              <span className="atlas-stamp shrink-0">
                DEMONSTRATION MODE
              </span>
            </div>
            <p className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.12em] text-[var(--text-secondary)] mt-1 truncate">
              Adyar River Flood Corridor · Chennai · Survey Sheet 66 C/12
            </p>
          </div>
        </div>

        {/* Right: System Lamp, Live Clock, Night Watch Toggle, Primary CTA */}
        <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
          <div className="hidden lg:flex items-center gap-3 pr-2 border-r-2 border-[var(--border-ink)]/25">
            <div className="flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[var(--text-primary)]">
              <span
                className={`w-2.5 h-2.5 border border-[var(--border-ink)] inline-block ${
                  geminiConfigured === null
                    ? 'bg-[var(--turmeric)]'
                    : geminiConfigured
                      ? 'bg-[var(--verdigris)]'
                      : 'bg-[var(--clay)]'
                }`}
                aria-hidden="true"
              />
              <span>
                {geminiConfigured === null
                  ? 'SYS CHECK'
                  : geminiConfigured
                    ? 'GEMINI READY'
                    : 'DEMO FALLBACK'}
              </span>
            </div>

            <span className="text-[var(--text-secondary)]" aria-hidden="true">|</span>

            <span className="font-mono text-[11px] tabular-nums uppercase text-[var(--text-secondary)]">
              {formattedDate} · {formattedTime} IST
            </span>
          </div>

          {/* Mini Tide-Gauge Indicator in Header */}
          <div
            className="hidden sm:flex items-center gap-2 px-2 py-1 border border-[var(--border-ink)] bg-[var(--bg-surface-deep)]"
            title={`Simulated corridor tide-severity index: ${tidePercent}%`}
          >
            <span className="font-mono text-[9px] uppercase tracking-wider text-[var(--text-secondary)]">
              Tide Gauge
            </span>
            <div className="w-16 h-2.5 border border-[var(--border-ink)] bg-[var(--bg-surface)] relative overflow-hidden">
              <div
                style={{ width: `${tidePercent}%` }}
                className="h-full transition-all duration-300"
              >
                <svg width="100%" height="100%" aria-hidden="true">
                  <rect
                    width="100%"
                    height="100%"
                    fill={
                      tidePercent >= 75
                        ? 'url(#pattern-vermilion)'
                        : tidePercent >= 55
                          ? 'url(#pattern-turmeric)'
                          : 'url(#pattern-verdigris)'
                    }
                  />
                </svg>
              </div>
            </div>
            <span className="font-mono text-[10px] font-bold tabular-nums text-[var(--text-primary)]">
              {floodSeverityDelta > 0 ? `+${floodSeverityDelta}` : floodSeverityDelta}
            </span>
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={
              theme === 'paper'
                ? 'Switch to Night Watch aubergine theme'
                : 'Switch to Paper survey theme'
            }
            className="atlas-btn-secondary px-2.5 py-1.5 text-[11px] font-mono uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            {theme === 'paper' ? (
              <>
                <Moon className="w-3.5 h-3.5" strokeWidth={1.75} />
                <span className="hidden sm:inline">Night Watch</span>
              </>
            ) : (
              <>
                <Sun className="w-3.5 h-3.5 text-[var(--turmeric)]" strokeWidth={1.75} />
                <span className="hidden sm:inline">Paper Atlas</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onStartAssessment}
            className="atlas-btn-primary px-3.5 py-1.5 text-xs font-mono uppercase tracking-wider inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <ScanSearch className="w-3.5 h-3.5" strokeWidth={1.8} />
            <span>Analyse Disaster</span>
          </button>
        </div>
      </div>

      {/* Scrolling Data-Integrity & Simulation Ticker */}
      <div className="border-t border-[var(--border-ink)] bg-[var(--monsoon-indigo)] text-[var(--brand-contrast)] overflow-hidden py-1">
        <div className="atlas-ticker-track font-mono text-[10px] uppercase tracking-[0.14em] whitespace-nowrap">
          <span className="px-4">{tickerText}</span>
          <span className="px-4" aria-hidden="true">{tickerText}</span>
        </div>
      </div>
    </header>
  );
};
