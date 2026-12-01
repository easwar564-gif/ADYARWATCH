import React from 'react';
import { ScoredZone } from '../../types/disaster';
import { ProvenanceTag, RiskScoreSwatch } from '../AtlasMotifs';

interface SedimentStrataChartProps {
  scoredZones: ScoredZone[];
}

export const SedimentStrataChart: React.FC<SedimentStrataChartProps> = ({ scoredZones }) => (
  <section className="xl:col-span-7 atlas-card p-5 space-y-4">
    <div className="flex flex-wrap items-start justify-between gap-2 border-b-2 border-[var(--border-ink)] pb-3">
      <div>
        <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
          Risk Distribution — Sediment Strata Chart
        </h2>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
          Transparent weighted factors: Hazard (35%) + Exposure (25%) + Vulnerability (25%) +
          Access (15%).
        </p>
      </div>
      <ProvenanceTag provenance="SIMULATED_DEMO" labelOverride="SIMULATED DATA" />
    </div>

    <div className="space-y-3.5">
      {scoredZones.map((zone) => {
        const fb = zone.factorBreakdown;
        return (
          <div key={zone.id} className="space-y-1">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-display font-bold text-sm text-[var(--text-primary)]">
                  {zone.name}
                </span>
                <span className="font-mono text-[11px] uppercase text-[var(--text-secondary)] truncate">
                  · {zone.corridorSegment}
                </span>
              </div>
              <RiskScoreSwatch score={zone.computedScore} />
            </div>

            <div className="border-2 border-[var(--border-ink)] bg-[var(--bg-surface-deep)] h-5">
              <svg
                viewBox="0 0 100 10"
                preserveAspectRatio="none"
                className="w-full h-full block"
                role="img"
                aria-label={`${zone.name} risk score ${zone.computedScore} out of 100`}
              >
                <rect x="0" y="0" width={fb.hazardWeighted} height="10" fill="url(#pattern-vermilion)" />
                <rect
                  x={fb.hazardWeighted}
                  y="0"
                  width={fb.exposureWeighted}
                  height="10"
                  fill="url(#pattern-turmeric)"
                />
                <rect
                  x={fb.hazardWeighted + fb.exposureWeighted}
                  y="0"
                  width={fb.vulnerabilityWeighted}
                  height="10"
                  fill="url(#pattern-aubergine)"
                />
                <rect
                  x={fb.hazardWeighted + fb.exposureWeighted + fb.vulnerabilityWeighted}
                  y="0"
                  width={fb.accessibilityWeighted}
                  height="10"
                  fill="url(#pattern-sand)"
                />
              </svg>
            </div>
          </div>
        );
      })}
    </div>

    <div className="pt-3 border-t border-[var(--border-ink)]/25 flex flex-wrap items-center gap-4 text-[11px] font-mono">
      <span className="inline-flex items-center gap-1.5">
        <svg width="14" height="14" className="border border-[var(--border-ink)]" aria-hidden="true">
          <rect width="14" height="14" fill="url(#pattern-vermilion)" />
        </svg>
        Hazard (35%)
      </span>
      <span className="inline-flex items-center gap-1.5">
        <svg width="14" height="14" className="border border-[var(--border-ink)]" aria-hidden="true">
          <rect width="14" height="14" fill="url(#pattern-turmeric)" />
        </svg>
        Exposure (25%)
      </span>
      <span className="inline-flex items-center gap-1.5">
        <svg width="14" height="14" className="border border-[var(--border-ink)]" aria-hidden="true">
          <rect width="14" height="14" fill="url(#pattern-aubergine)" />
        </svg>
        Infra Vuln (25%)
      </span>
      <span className="inline-flex items-center gap-1.5">
        <svg width="14" height="14" className="border border-[var(--border-ink)]" aria-hidden="true">
          <rect width="14" height="14" fill="url(#pattern-sand)" />
        </svg>
        Access (15%)
      </span>
    </div>
  </section>
);
