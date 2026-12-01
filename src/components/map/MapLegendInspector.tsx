import React from 'react';
import { Info } from 'lucide-react';
import { ScoredZone } from '../../types/disaster';
import { ProvenanceTag, RiskScoreSwatch, SheetCornerMarks } from '../AtlasMotifs';

interface MapLegendInspectorProps {
  scoredZones: ScoredZone[];
  selectedZone: ScoredZone | null;
  onJumpToZone: (zone: ScoredZone) => void;
}

export const MapLegendInspector: React.FC<MapLegendInspectorProps> = ({
  scoredZones,
  selectedZone,
  onJumpToZone,
}) => (
  <aside aria-label="Selected station details" className="xl:col-span-4 atlas-card p-5 space-y-4">
    <SheetCornerMarks sheetLabel="MAP LEGEND CARD · SIMULATED" />
    <div className="border-b-2 border-[var(--border-ink)] pb-3 space-y-1">
      <ProvenanceTag provenance="SIMULATED_DEMO" />
      <h2 className="font-display text-2xl font-black text-[var(--text-primary)] pt-1">
        {selectedZone ? selectedZone.name : 'Select Station'}
      </h2>
      <p className="font-mono text-[11px] uppercase text-[var(--text-secondary)]">
        {selectedZone?.corridorSegment}
      </p>
    </div>

    {selectedZone && (
      <div className="space-y-4 text-xs">
        <div className="grid grid-cols-2 gap-3">
          <div className="atlas-card-flat bg-[var(--bg-surface-deep)] p-3">
            <div className="font-mono text-[11px] uppercase text-[var(--text-secondary)]">
              Risk Score
            </div>
            <div className="mt-1">
              <RiskScoreSwatch score={selectedZone.computedScore} />
            </div>
          </div>
          <div className="atlas-card-flat bg-[var(--bg-surface-deep)] p-3">
            <div className="font-mono text-[11px] uppercase text-[var(--text-secondary)]">
              Ref Coordinates
            </div>
            <div className="font-mono font-bold text-[var(--text-primary)] mt-1">
              {selectedZone.lat.toFixed(4)}, {selectedZone.lng.toFixed(4)}
            </div>
          </div>
        </div>

        <div className="space-y-1">
          <span className="font-mono text-[11px] font-bold uppercase text-[var(--text-secondary)]">
            Priority &amp; Access Status
          </span>
          <p className="font-semibold text-[var(--text-primary)]">
            {selectedZone.priorityTier} · {selectedZone.accessibilityStatus}
          </p>
        </div>

        <div className="space-y-1">
          <span className="font-mono text-[11px] font-bold uppercase text-[var(--text-secondary)]">
            Simulated Hazard Context
          </span>
          <p className="text-[var(--text-secondary)] leading-relaxed">
            {selectedZone.hazardDescription}
          </p>
        </div>

        <div className="space-y-1">
          <span className="font-mono text-[11px] font-bold uppercase text-[var(--text-secondary)]">
            Key Facilities (Demo Study Markers)
          </span>
          <ul className="space-y-1 text-[var(--text-primary)]">
            {selectedZone.keyFacilities.map((f, i) => (
              <li key={i}>• {f}</li>
            ))}
          </ul>
        </div>

        <div className="atlas-card-flat bg-[var(--sand)]/45 p-3 space-y-1">
          <div className="font-mono text-[11px] font-bold uppercase text-[var(--text-primary)] flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-[var(--monsoon-indigo)]" aria-hidden="true" />
            <span>Unconnected External Feeds</span>
          </div>
          <p className="font-mono text-[11px] text-[var(--text-secondary)]">
            Hospital Capacity: {selectedZone.hospitalCapacityStatus}
          </p>
          <p className="font-mono text-[11px] text-[var(--text-secondary)]">
            River Gauge: {selectedZone.liveGaugeStatus}
          </p>
        </div>

        <div className="pt-2 border-t border-[var(--border-ink)]/25">
          <p className="font-mono text-[11px] uppercase text-[var(--text-secondary)] mb-2">
            Jump to Study Station
          </p>
          <div className="flex flex-wrap gap-1.5">
            {scoredZones.map((z) => (
              <button
                key={z.id}
                type="button"
                onClick={() => onJumpToZone(z)}
                className={`px-2 py-1 border border-[var(--border-ink)] font-mono text-[11px] uppercase cursor-pointer ${
                  selectedZone.id === z.id
                    ? 'bg-[var(--turmeric)] text-[#1C1A17] font-bold'
                    : 'bg-[var(--bg-surface-deep)] text-[var(--text-primary)] hover:bg-[var(--sand)]'
                }`}
              >
                {z.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    )}
  </aside>
);
