import React from 'react';
import { DataProvenance } from '../types/disaster';

/**
 * Global SVG <defs> providing risograph hatch patterns for risk severity encoding:
 * sand (dots) -> turmeric (diagonal hatch) -> vermilion (dense diagonal) -> aubergine (cross-hatch)
 * Ensures risk meaning never relies on colour alone.
 */
export const SvgHatchDefs: React.FC = () => (
  <svg
    aria-hidden="true"
    width="0"
    height="0"
    className="absolute pointer-events-none opacity-0"
  >
    <defs>
      <pattern
        id="pattern-sand"
        width="8"
        height="8"
        patternUnits="userSpaceOnUse"
      >
        <rect width="8" height="8" fill="#E9D9A8" />
        <circle cx="2" cy="2" r="1" fill="#1C1A17" fillOpacity="0.28" />
        <circle cx="6" cy="6" r="1" fill="#1C1A17" fillOpacity="0.28" />
      </pattern>

      <pattern
        id="pattern-turmeric"
        width="8"
        height="8"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(45)"
      >
        <rect width="8" height="8" fill="#E6A817" />
        <line
          x1="0"
          y1="0"
          x2="0"
          y2="8"
          stroke="#1C1A17"
          strokeWidth="1.5"
          strokeOpacity="0.25"
        />
      </pattern>

      <pattern
        id="pattern-vermilion"
        width="6"
        height="6"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(-45)"
      >
        <rect width="6" height="6" fill="#D6361F" />
        <line
          x1="0"
          y1="0"
          x2="0"
          y2="6"
          stroke="#FAF5EB"
          strokeWidth="1.5"
          strokeOpacity="0.32"
        />
      </pattern>

      <pattern
        id="pattern-aubergine"
        width="7"
        height="7"
        patternUnits="userSpaceOnUse"
      >
        <rect width="7" height="7" fill="#4A1F4F" />
        <path
          d="M0 0 L7 7 M7 0 L0 7"
          stroke="#FAF5EB"
          strokeWidth="1"
          strokeOpacity="0.35"
        />
      </pattern>

      <pattern
        id="pattern-verdigris"
        width="10"
        height="6"
        patternUnits="userSpaceOnUse"
      >
        <rect width="10" height="6" fill="#2F8F83" />
        <path
          d="M0 3 Q2.5 1 5 3 T10 3"
          fill="none"
          stroke="#FAF5EB"
          strokeWidth="1"
          strokeOpacity="0.35"
        />
      </pattern>
    </defs>
  </svg>
);

export const SheetCornerMarks: React.FC<{ sheetLabel?: string }> = ({
  sheetLabel = 'SHEET 66 C/12 · SIMULATED',
}) => (
  <>
    <span
      aria-hidden="true"
      className="pointer-events-none absolute top-1.5 left-1.5 w-2.5 h-2.5 border-t-2 border-l-2 border-[var(--border-ink)] opacity-45"
    />
    <span
      aria-hidden="true"
      className="pointer-events-none absolute top-1.5 right-1.5 w-2.5 h-2.5 border-t-2 border-r-2 border-[var(--border-ink)] opacity-45"
    />
    <span
      aria-hidden="true"
      className="pointer-events-none absolute bottom-1.5 left-1.5 w-2.5 h-2.5 border-b-2 border-l-2 border-[var(--border-ink)] opacity-45"
    />
    <span
      aria-hidden="true"
      className="pointer-events-none absolute bottom-1.5 right-1.5 w-2.5 h-2.5 border-b-2 border-r-2 border-[var(--border-ink)] opacity-45"
    />
    <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-secondary)] block mb-1.5">
      + {sheetLabel}
    </span>
  </>
);

/**
 * Kolam-inspired geometric dot-and-line section divider
 */
export const KolamDivider: React.FC<{ label?: string }> = ({ label }) => (
  <div className="flex items-center gap-3 my-2" aria-hidden={!label}>
    <div className="h-[1.5px] flex-1 bg-[var(--border-ink)] opacity-25" />
    <svg
      width="44"
      height="16"
      viewBox="0 0 44 16"
      className="shrink-0 text-[var(--monsoon-indigo)]"
      aria-hidden="true"
    >
      <circle cx="6" cy="8" r="1.6" fill="currentColor" />
      <circle cx="22" cy="4" r="1.6" fill="currentColor" />
      <circle cx="22" cy="12" r="1.6" fill="currentColor" />
      <circle cx="38" cy="8" r="1.6" fill="currentColor" />
      <path
        d="M2 8 Q12 1 22 8 T42 8 M2 8 Q12 15 22 8 T42 8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
      />
    </svg>
    {label && (
      <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-secondary)] whitespace-nowrap">
        {label}
      </span>
    )}
    <div className="h-[1.5px] flex-1 bg-[var(--border-ink)] opacity-25" />
  </div>
);

/**
 * Kolam-inspired geometric empty state illustration
 */
export const KolamEmptyIllustration: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ title, description, actionLabel, onAction }) => (
  <div className="atlas-card-flat p-6 text-center flex flex-col items-center gap-3">
    <svg
      width="84"
      height="84"
      viewBox="0 0 84 84"
      className="text-[var(--monsoon-indigo)]"
      aria-hidden="true"
    >
      {/* 3x3 kolam pulli dots */}
      {[22, 42, 62].map((cx) =>
        [22, 42, 62].map((cy) => (
          <circle
            key={`${cx}-${cy}`}
            cx={cx}
            cy={cy}
            r="2"
            fill="var(--clay)"
          />
        ))
      )}
      {/* Interlaced kolam loop */}
      <path
        d="M42 10 C56 10, 74 28, 74 42 C74 56, 56 74, 42 74 C28 74, 10 56, 10 42 C10 28, 28 10, 42 10 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path
        d="M22 22 Q42 6 62 22 Q78 42 62 62 Q42 78 22 62 Q6 42 22 22 Z"
        fill="none"
        stroke="var(--verdigris)"
        strokeWidth="1.4"
        strokeDasharray="3 3"
      />
      <rect
        x="32"
        y="32"
        width="20"
        height="20"
        transform="rotate(45 42 42)"
        fill="none"
        stroke="var(--turmeric)"
        strokeWidth="1.6"
      />
    </svg>

    <div className="space-y-1 max-w-md">
      <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
        {title}
      </h3>
      <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
        {description}
      </p>
    </div>

    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="atlas-btn-primary px-4 py-2 text-xs cursor-pointer"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export const ProvenanceTag: React.FC<{ provenance: DataProvenance; labelOverride?: string }> = ({
  provenance,
  labelOverride,
}) => {
  const config: Record<
    DataProvenance,
    { label: string; bg: string; fg: string; code: string }
  > = {
    VERIFIED_EXTERNAL: {
      label: 'VERIFIED EXTERNAL',
      bg: '#1B5E56',
      fg: '#FAF5EB',
      code: '01',
    },
    USER_OBSERVATION: {
      label: 'USER OBSERVATION',
      bg: '#2B2D6E',
      fg: '#FAF5EB',
      code: '02',
    },
    AI_ESTIMATE: {
      label: 'AI-GENERATED ESTIMATE',
      bg: '#E6A817',
      fg: '#1C1A17',
      code: '03',
    },
    SIMULATED_DEMO: {
      label: 'SIMULATED DATA',
      bg: '#E8DCC6',
      fg: '#1C1A17',
      code: '04',
    },
  };

  const c = config[provenance];
  return (
    <span
      style={{ backgroundColor: c.bg, color: c.fg }}
      className="inline-flex items-center gap-1.5 px-2 py-0.5 border border-[var(--border-ink)] rounded-[2px] font-mono text-[11px] font-bold uppercase tracking-[0.06em] whitespace-nowrap shrink-0"
    >
      <span>[{c.code}]</span>
      <span>{labelOverride ?? c.label}</span>
    </span>
  );
};

export function getRiskStyle(score: number): {
  label: string;
  color: string;
  textColor: string;
  patternId: string;
} {
  if (score >= 82) {
    return {
      label: 'EXTREME',
      color: '#4A1F4F',
      textColor: '#FAF5EB',
      patternId: 'pattern-aubergine',
    };
  }
  if (score >= 70) {
    return {
      label: 'CRITICAL',
      color: '#D6361F',
      textColor: '#FAF5EB',
      patternId: 'pattern-vermilion',
    };
  }
  if (score >= 55) {
    return {
      label: 'ELEVATED',
      color: '#E6A817',
      textColor: '#1C1A17',
      patternId: 'pattern-turmeric',
    };
  }
  return {
    label: 'WATCH',
    color: '#E9D9A8',
    textColor: '#1C1A17',
    patternId: 'pattern-sand',
  };
}

export const RiskScoreSwatch: React.FC<{ score: number }> = ({ score }) => {
  const rs = getRiskStyle(score);
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <svg width="14" height="14" className="border border-[var(--border-ink)] shrink-0" aria-hidden="true">
        <rect width="14" height="14" fill={`url(#${rs.patternId})`} />
      </svg>
      <span className="font-mono text-xs font-bold tabular-nums text-[var(--text-primary)]">
        {score}/100
      </span>
      <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
        {rs.label}
      </span>
    </span>
  );
};
