import React from 'react';
import { Compass, ShieldCheck } from 'lucide-react';
import { SheetCornerMarks } from '../AtlasMotifs';

export const ImpactLimitationsPanel: React.FC = () => (
  <section aria-label="Operational impact and prototype limitations" className="atlas-card p-5 space-y-4">
    <SheetCornerMarks sheetLabel="OPERATIONAL SCOPE · IMPACT & LIMITATIONS" />
    <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[var(--border-ink)] pb-2.5">
      <h2 className="font-display text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
        <ShieldCheck className="w-4 h-4 text-[var(--safe-text)]" aria-hidden="true" />
        Impact &amp; Limitations
      </h2>
      <span className="font-mono text-[11px] uppercase text-[var(--text-secondary)]">
        Decision-Support Prototype · Human-in-the-Loop
      </span>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
      <div className="atlas-card-flat bg-[var(--bg-surface-deep)] p-3.5 space-y-1.5">
        <div className="font-mono text-[11px] font-bold uppercase text-[var(--monsoon-indigo)] flex items-center gap-1.5">
          <Compass className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Who Benefits</span>
        </div>
        <p className="text-[var(--text-primary)] leading-relaxed">
          Built for <strong>emergency field responders</strong>, <strong>NDRF rescue teams</strong>,
          and <strong>Greater Chennai Corporation (GCC)</strong> control rooms coordinating rapid
          flood reconnaissance along the Adyar River basin.
        </p>
      </div>

      <div className="atlas-card-flat bg-[var(--bg-surface-deep)] p-3.5 space-y-1.5">
        <div className="font-mono text-[11px] font-bold uppercase text-[var(--safe-text)]">
          How Decisions Are Supported
        </div>
        <p className="text-[var(--text-primary)] leading-relaxed">
          Converts raw satellite/UAV imagery into structured water, obstruction, and damage cues,
          combines them with transparent weighted corridor scores and Open-Meteo rainfall feeds, and
          demonstrates alternate staging routes when bridges close.
        </p>
      </div>

      <div className="atlas-card-flat bg-[var(--bg-surface-deep)] p-3.5 space-y-1.5">
        <div className="font-mono text-[11px] font-bold uppercase text-[var(--alert-text)]">
          What Is Simulated vs. Verified
        </div>
        <p className="text-[var(--text-secondary)] leading-relaxed">
          Corridor baseline risk tiers, flood polygons, and the road network graph are{' '}
          <strong className="text-[var(--text-primary)]">simulated demonstration data</strong>.
          Hospital bed capacity, physical PWD sluice telemetry, and sub-10 m GPS accuracy remain
          unconnected and must be confirmed by field teams before dispatch.
        </p>
      </div>
    </div>
  </section>
);
