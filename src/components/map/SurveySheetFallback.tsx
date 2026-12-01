import React from 'react';
import { Map as MapIcon } from 'lucide-react';
import { ScoredZone } from '../../types/disaster';
import { ADYAR_RIVER_POLYLINE } from '../../data/adyarCorridorData';
import { getRiskStyle } from '../AtlasMotifs';

export type MapLayerFilter =
  | 'all'
  | 'flood-risk'
  | 'infrastructure'
  | 'rescue-priorities'
  | 'observations';

interface SurveySheetFallbackProps {
  scoredZones: ScoredZone[];
  activeFilter: MapLayerFilter;
  selectedZone: ScoredZone | null;
  onSelectZone: (zone: ScoredZone) => void;
}

const MIN_LAT = 12.955;
const MAX_LAT = 13.038;
const MIN_LNG = 80.05;
const MAX_LNG = 80.285;
const SVG_PLOT_WIDTH = 740;
const SVG_PLOT_HEIGHT = 360;
const SVG_PADDING = 30;

function projectToSvg(lat: number, lng: number) {
  const x = ((lng - MIN_LNG) / (MAX_LNG - MIN_LNG)) * SVG_PLOT_WIDTH + SVG_PADDING;
  const y = ((MAX_LAT - lat) / (MAX_LAT - MIN_LAT)) * SVG_PLOT_HEIGHT + SVG_PADDING;
  return { x, y };
}

export const SurveySheetFallback: React.FC<SurveySheetFallbackProps> = ({
  scoredZones,
  activeFilter,
  selectedZone,
  onSelectZone,
}) => (
  <div className="w-full bg-[var(--paper)] p-4 flex flex-col gap-3">
    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] uppercase text-[var(--text-secondary)]">
      <span className="inline-flex items-center gap-1.5 font-bold text-[var(--monsoon-indigo)]">
        <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
        Vector Survey Sheet Fallback (Zero External Tiles Required)
      </span>
      <span>SCALE ~ 1 : 125,000</span>
    </div>

    <svg
      viewBox="0 0 800 420"
      className="w-full h-[320px] lg:h-[360px] border border-[var(--border-ink)] bg-[var(--bg-surface)]"
      role="img"
      aria-label="Survey vector map of Adyar River study locations"
    >
      <g stroke="var(--border-ink)" strokeOpacity="0.18" strokeWidth="1" strokeDasharray="3 4">
        <line x1="0" y1="105" x2="800" y2="105" />
        <line x1="0" y1="210" x2="800" y2="210" />
        <line x1="0" y1="315" x2="800" y2="315" />
        <line x1="200" y1="0" x2="200" y2="420" />
        <line x1="400" y1="0" x2="400" y2="420" />
        <line x1="600" y1="0" x2="600" y2="420" />
      </g>

      {(activeFilter === 'all' || activeFilter === 'flood-risk') &&
        scoredZones.map((z) => {
          const pt = projectToSvg(z.lat, z.lng);
          const rs = getRiskStyle(z.computedScore);
          return (
            <circle
              key={`halo-${z.id}`}
              cx={pt.x}
              cy={pt.y}
              r={30}
              fill={`url(#${rs.patternId})`}
              fillOpacity={0.6}
              stroke="var(--border-ink)"
              strokeDasharray="3 2"
              strokeWidth={1.2}
            />
          );
        })}

      <polyline
        fill="none"
        stroke="#2F8F83"
        strokeWidth="5"
        points={ADYAR_RIVER_POLYLINE.map(([la, ln]) => {
          const p = projectToSvg(la, ln);
          return `${p.x},${p.y}`;
        }).join(' ')}
      />

      {(activeFilter === 'all' || activeFilter === 'infrastructure') &&
        scoredZones.map((z) => {
          const pt = projectToSvg(z.lat + 0.0024, z.lng - 0.0022);
          return (
            <polygon
              key={`infra-${z.id}`}
              points={`${pt.x},${pt.y - 7} ${pt.x + 7},${pt.y} ${pt.x},${pt.y + 7} ${pt.x - 7},${pt.y}`}
              fill="#B5654A"
              stroke="#1C1A17"
              strokeWidth="1.5"
            />
          );
        })}

      {scoredZones.map((z) => {
        const pt = projectToSvg(z.lat, z.lng);
        const rs = getRiskStyle(z.computedScore);
        const isSel = selectedZone?.id === z.id;
        return (
          <g
            key={z.id}
            role="button"
            tabIndex={0}
            aria-label={`Select ${z.name}, risk score ${z.computedScore} out of 100`}
            className="cursor-pointer"
            onClick={() => onSelectZone(z)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectZone(z);
              }
            }}
          >
            <polygon
              points={`${pt.x},${pt.y - 10} ${pt.x + 9},${pt.y + 7} ${pt.x - 9},${pt.y + 7}`}
              fill={rs.color}
              stroke="#1C1A17"
              strokeWidth={isSel ? 2.5 : 1.5}
            />
            <text
              x={pt.x}
              y={pt.y - 15}
              textAnchor="middle"
              fill="var(--text-primary)"
              fontSize="11"
              fontFamily="JetBrains Mono, monospace"
              fontWeight="700"
            >
              {z.name} ({z.computedScore})
            </text>
          </g>
        );
      })}
    </svg>

    {/* Keyboard-operable accessible tabular alternative */}
    <div className="overflow-x-auto border border-[var(--border-ink)] bg-[var(--bg-surface)]">
      <table className="w-full text-left text-xs border-collapse" aria-label="Corridor stations survey table">
        <thead>
          <tr className="border-b border-[var(--border-ink)] bg-[var(--bg-surface-deep)] font-mono text-[11px] uppercase text-[var(--text-secondary)]">
            <th className="py-2 px-3">Station</th>
            <th className="py-2 px-3">Score</th>
            <th className="py-2 px-3">Priority Tier</th>
            <th className="py-2 px-3">Access</th>
            <th className="py-2 px-3">Inspect</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--border-ink)]/20">
          {scoredZones.map((zone) => {
            const isSelected = selectedZone?.id === zone.id;
            return (
              <tr
                key={zone.id}
                className={isSelected ? 'bg-[var(--turmeric)]/25' : 'hover:bg-[var(--bg-surface-deep)]/40'}
              >
                <td className="py-2 px-3 font-display font-bold text-[var(--text-primary)]">
                  {zone.name}
                </td>
                <td className="py-2 px-3 font-mono font-bold tabular-nums">{zone.computedScore}/100</td>
                <td className="py-2 px-3 font-mono text-[11px]">{zone.priorityTier}</td>
                <td className="py-2 px-3 font-mono text-[11px]">{zone.accessibilityStatus}</td>
                <td className="py-2 px-3">
                  <button
                    type="button"
                    onClick={() => onSelectZone(zone)}
                    aria-pressed={isSelected}
                    className="atlas-btn-secondary px-2.5 py-1 font-mono text-[11px] uppercase cursor-pointer"
                  >
                    {isSelected ? 'Selected' : 'Select'}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  </div>
);
