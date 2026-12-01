import React from 'react';
import { ProvenanceTag, RiskScoreSwatch, SheetCornerMarks, getRiskStyle } from '../AtlasMotifs';

interface TideDialGaugeProps {
  avgScore: number;
  isSimModified: boolean;
}

export const TideDialGauge: React.FC<TideDialGaugeProps> = ({ avgScore, isSimModified }) => {
  const dialAngleDeg = -90 + (avgScore / 100) * 180;
  const avgStyle = getRiskStyle(avgScore);

  return (
    <section
      aria-label="Disaster severity overview gauge"
      className="xl:col-span-4 atlas-card-deep p-5 flex flex-col justify-between gap-4"
    >
      <div>
        <SheetCornerMarks sheetLabel="TIDE-DIAL GAUGE · SIMULATED" />
        <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
          Disaster Severity Overview
        </h2>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
          Mean corridor hazard index across 7 study stations.
        </p>
      </div>

      <div className="flex flex-col items-center justify-center py-1">
        <svg
          viewBox="0 0 260 155"
          className="w-full max-w-[260px]"
          role="img"
          aria-label={`Tide dial showing corridor mean risk ${avgScore} out of 100 (${avgStyle.label})`}
        >
          <path d="M 26 130 A 104 104 0 0 1 65 49" fill="none" stroke="#E9D9A8" strokeWidth="20" />
          <path d="M 67 47 A 104 104 0 0 1 130 26" fill="none" stroke="#E6A817" strokeWidth="20" />
          <path d="M 132 26 A 104 104 0 0 1 195 49" fill="none" stroke="#D6361F" strokeWidth="20" />
          <path d="M 197 51 A 104 104 0 0 1 234 130" fill="none" stroke="#4A1F4F" strokeWidth="20" />

          <path
            d="M 16 130 A 114 114 0 0 1 244 130"
            fill="none"
            stroke="var(--border-ink)"
            strokeWidth="2"
          />
          <path
            d="M 36 130 A 94 94 0 0 1 224 130"
            fill="none"
            stroke="var(--border-ink)"
            strokeWidth="2"
          />

          {[0, 25, 50, 75, 100].map((tick) => {
            const rad = ((-180 + (tick / 100) * 180) * Math.PI) / 180;
            const x1 = 130 + 94 * Math.cos(rad);
            const y1 = 130 + 94 * Math.sin(rad);
            const x2 = 130 + 114 * Math.cos(rad);
            const y2 = 130 + 114 * Math.sin(rad);
            return (
              <line
                key={tick}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="var(--border-ink)"
                strokeWidth="2"
              />
            );
          })}

          <g transform={`translate(130, 130) rotate(${dialAngleDeg})`}>
            <polygon points="-4,0 4,0 0,-84" fill="var(--border-ink)" />
            <circle
              cx="0"
              cy="0"
              r="8"
              fill="var(--turmeric)"
              stroke="var(--border-ink)"
              strokeWidth="2"
            />
          </g>

          <text
            x="16"
            y="148"
            fontSize="11"
            fontFamily="JetBrains Mono, monospace"
            fill="var(--text-secondary)"
          >
            0
          </text>
          <text
            x="120"
            y="14"
            fontSize="11"
            fontFamily="JetBrains Mono, monospace"
            fill="var(--text-secondary)"
          >
            50
          </text>
          <text
            x="224"
            y="148"
            fontSize="11"
            fontFamily="JetBrains Mono, monospace"
            fill="var(--text-secondary)"
          >
            100
          </text>
        </svg>

        <div className="text-center -mt-1">
          <div className="font-display font-black text-4xl text-[var(--text-primary)] tabular-nums leading-none">
            {avgScore}
            <span className="text-base font-mono font-normal text-[var(--text-secondary)]">
              /100
            </span>
          </div>
          <div className="mt-1.5 flex items-center justify-center gap-2">
            <RiskScoreSwatch score={avgScore} />
            {isSimModified && (
              <span className="font-mono text-[11px] uppercase font-bold text-[var(--alert-text)]">
                · WHAT-IF ACTIVE
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="pt-2 border-t border-[var(--border-ink)]/25 flex items-center justify-between">
        <ProvenanceTag provenance="SIMULATED_DEMO" />
        <span className="font-mono text-[11px] uppercase text-[var(--text-secondary)]">
          Not Live Telemetry
        </span>
      </div>
    </section>
  );
};
