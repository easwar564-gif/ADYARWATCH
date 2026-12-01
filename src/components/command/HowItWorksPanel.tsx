import React from 'react';
import { AgentPipelineState, NavSection } from '../../types/disaster';

interface HowItWorksPanelProps {
  agentPipeline: AgentPipelineState;
  onNavigate: (section: NavSection) => void;
}

export const HowItWorksPanel: React.FC<HowItWorksPanelProps> = ({
  agentPipeline,
  onNavigate,
}) => (
  <section aria-label="How ADYARWATCH works" className="atlas-card p-5 space-y-4">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[var(--border-ink)] pb-2.5">
      <div>
        <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
          How It Works — From Imagery to Rescue Priority
        </h2>
        <p className="text-xs text-[var(--text-secondary)]">
          Four-stage pipeline connecting field photography, specialist AI modules, deterministic
          scoring, and route planning.
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase">
        <span className="px-2 py-0.5 border border-[var(--border-ink)] bg-[var(--bg-surface-deep)]">
          A01 Vision: <strong>{agentPipeline.agent1}</strong>
        </span>
        <span className="px-2 py-0.5 border border-[var(--border-ink)] bg-[var(--bg-surface-deep)]">
          A02 Geo: <strong>{agentPipeline.agent2}</strong>
        </span>
        <span className="px-2 py-0.5 border border-[var(--border-ink)] bg-[var(--bg-surface-deep)]">
          A03 Triage: <strong>{agentPipeline.agent3}</strong>
        </span>
      </div>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
      <button
        type="button"
        onClick={() => onNavigate('assessment')}
        className="atlas-card-flat bg-[var(--bg-surface-deep)] hover:bg-[var(--sand)]/45 p-3.5 text-left space-y-1 transition-colors cursor-pointer"
      >
        <div className="font-mono text-[11px] font-bold uppercase text-[var(--monsoon-indigo)]">
          01 · Imagery Intake
        </div>
        <div className="font-display font-bold text-sm text-[var(--text-primary)]">
          Upload Satellite or UAV
        </div>
        <p className="text-[var(--text-secondary)] leading-relaxed">
          Submit JPEG, PNG, or WebP imagery with disaster type, modality, and optional camera/GPS
          metadata.
        </p>
      </button>

      <button
        type="button"
        onClick={() => onNavigate('intelligence')}
        className="atlas-card-flat bg-[var(--bg-surface-deep)] hover:bg-[var(--sand)]/45 p-3.5 text-left space-y-1 transition-colors cursor-pointer"
      >
        <div className="font-mono text-[11px] font-bold uppercase text-[var(--safe-text)]">
          02 · Agent Assessment
        </div>
        <div className="font-display font-bold text-sm text-[var(--text-primary)]">
          Vision &amp; Photogrammetry
        </div>
        <p className="text-[var(--text-secondary)] leading-relaxed">
          Agent 01 inspects visible water, damage, and blocked lanes; Agent 02 computes footprint
          and uncertainty.
        </p>
      </button>

      <button
        type="button"
        onClick={() => onNavigate('map')}
        className="atlas-card-flat bg-[var(--bg-surface-deep)] hover:bg-[var(--sand)]/45 p-3.5 text-left space-y-1 transition-colors cursor-pointer"
      >
        <div className="font-mono text-[11px] font-bold uppercase text-[var(--clay-text)]">
          03 · Deterministic Risk Score
        </div>
        <div className="font-display font-bold text-sm text-[var(--text-primary)]">
          Transparent Multi-Factor
        </div>
        <p className="text-[var(--text-secondary)] leading-relaxed">
          Agent 03 combines Hazard (35%), Exposure (25%), Vulnerability (25%), and Access (15%) into
          0–100 scores.
        </p>
      </button>

      <button
        type="button"
        onClick={() => onNavigate('rescue')}
        className="atlas-card-flat bg-[var(--bg-surface-deep)] hover:bg-[var(--sand)]/45 p-3.5 text-left space-y-1 transition-colors cursor-pointer"
      >
        <div className="font-mono text-[11px] font-bold uppercase text-[var(--alert-text)]">
          04 · Rescue Priority &amp; Route
        </div>
        <div className="font-display font-bold text-sm text-[var(--text-primary)]">
          Triage &amp; Dijkstra Demo
        </div>
        <p className="text-[var(--text-secondary)] leading-relaxed">
          Rank priority locations, test What-If flood surges, block road links, and export
          JSON/CSV/GeoJSON.
        </p>
      </button>
    </div>
  </section>
);
