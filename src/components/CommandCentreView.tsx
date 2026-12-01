import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckSquare,
  MapPin,
  SlidersHorizontal,
} from 'lucide-react';
import {
  AgentPipelineState,
  NavSection,
  ObservationRecord,
  ScoredZone,
  WhatIfSimulationState,
} from '../types/disaster';
import { LiveConditionsResponse } from '../types/api';
import {
  KolamDivider,
  KolamEmptyIllustration,
  ProvenanceTag,
  RiskScoreSwatch,
  SheetCornerMarks,
  getRiskStyle,
} from './AtlasMotifs';
import { TideDialGauge } from './command/TideDialGauge';
import { HowItWorksPanel } from './command/HowItWorksPanel';
import { SedimentStrataChart } from './command/SedimentStrataChart';
import { LiveConditionsCard } from './command/LiveConditionsCard';
import { ImpactLimitationsPanel } from './command/ImpactLimitationsPanel';

interface CommandCentreViewProps {
  scoredZones: ScoredZone[];
  observations: ObservationRecord[];
  geminiConfigured: boolean | null;
  simulation: WhatIfSimulationState;
  agentPipeline?: AgentPipelineState;
  liveConditions?: LiveConditionsResponse | null;
  conditionsLoading?: boolean;
  onRefreshConditions?: () => void;
  onNavigate: (section: NavSection) => void;
}

const HIGH_RISK_SCORE_THRESHOLD = 70;
const IMMEDIATE_PRIORITY_THRESHOLD = 82;

export const CommandCentreView: React.FC<CommandCentreViewProps> = ({
  scoredZones,
  observations,
  geminiConfigured,
  simulation,
  agentPipeline = { agent1: 'Idle', agent2: 'Idle', agent3: 'Complete' },
  liveConditions = null,
  conditionsLoading = false,
  onRefreshConditions = () => undefined,
  onNavigate,
}) => {
  const highRiskZones = scoredZones.filter((z) => z.computedScore >= HIGH_RISK_SCORE_THRESHOLD);
  const immediateZones = scoredZones.filter(
    (z) => z.computedScore >= IMMEDIATE_PRIORITY_THRESHOLD
  );
  const restrictedOrBlocked = scoredZones.filter(
    (z) => z.accessibilityStatus !== 'Accessible (Demo Graph)'
  );
  const avgScore = Math.round(
    scoredZones.reduce((acc, z) => acc + z.computedScore, 0) / Math.max(1, scoredZones.length)
  );

  const isSimModified =
    simulation.floodSeverityDelta !== 0 ||
    simulation.vulnerabilityMultiplier !== 1 ||
    simulation.blockedRoadIds.length > 0;

  return (
    <div className="space-y-6">
      {/* Asymmetric Hero Survey Sheet + Semicircular Tide-Dial Gauge */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        <section className="xl:col-span-8 atlas-card p-5 sm:p-7 flex flex-col justify-between gap-5">
          <div>
            <SheetCornerMarks sheetLabel="SHEET 66 C/12 · ADYAR CORRIDOR SURVEY · SIMULATED" />

            <div className="flex flex-wrap items-center gap-3 mt-2 mb-3">
              <span className="atlas-stamp">DEMONSTRATION MODE</span>
              <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--text-secondary)]">
                See the disaster · Identify the risk · Coordinate the rescue
              </span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.75rem] font-black tracking-tight text-[var(--text-primary)] leading-[1.06] text-balance">
              FROM DISASTER IMAGERY TO ACTIONABLE RESCUE INTELLIGENCE.
            </h1>

            <p className="mt-3 text-sm sm:text-base text-[var(--text-secondary)] max-w-2xl leading-relaxed">
              ADYARWATCH combines AI-assisted disaster assessment, geographic intelligence and
              transparent rescue prioritization to support emergency response across Chennai&apos;s
              Adyar River corridor.
            </p>
          </div>

          <div className="atlas-card-flat bg-[var(--bg-surface-deep)] p-3 space-y-2">
            <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
              <span>Adyar Basin Traverse (West &rarr; Bay of Bengal)</span>
              <span>Simulated Baseline</span>
            </div>
            <svg
              viewBox="0 0 700 72"
              className="w-full h-16"
              role="img"
              aria-label="Schematic traverse of seven Adyar River study locations"
            >
              <path
                d="M 28 32 Q 115 54, 195 40 T 360 28 T 520 34 T 672 30"
                fill="none"
                stroke="var(--verdigris)"
                strokeWidth="4"
                strokeLinecap="round"
                className="animate-stroke-draw"
              />
              {[
                { id: 'chembarambakkam', x: 35, y: 32, label: 'Chembarambakkam' },
                { id: 'thiruneermalai', x: 142, y: 45, label: 'Thiruneermalai' },
                { id: 'manapakkam', x: 248, y: 34, label: 'Manapakkam' },
                { id: 'jafferkhanpet', x: 355, y: 28, label: 'Jafferkhanpet' },
                { id: 'saidapet', x: 462, y: 31, label: 'Saidapet' },
                { id: 'kotturpuram', x: 568, y: 33, label: 'Kotturpuram' },
                { id: 'adyar-creek', x: 664, y: 30, label: 'Adyar Creek' },
              ].map((pt) => {
                const zone = scoredZones.find((z) => z.id === pt.id);
                const rs = getRiskStyle(zone?.computedScore ?? 65);
                return (
                  <g key={pt.id}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r="7"
                      fill={rs.color}
                      stroke="var(--border-ink)"
                      strokeWidth="2"
                    />
                    <text
                      x={pt.x}
                      y={pt.y + 21}
                      textAnchor="middle"
                      fill="var(--text-primary)"
                      fontSize="11"
                      fontFamily="JetBrains Mono, monospace"
                      fontWeight="600"
                    >
                      {pt.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('assessment')}
              className="atlas-btn-primary px-5 py-2.5 text-xs sm:text-sm font-mono uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <span>01 · Upload &amp; Assess Imagery</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('map')}
              className="atlas-btn-indigo px-4 py-2.5 text-xs font-mono uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <MapPin className="w-4 h-4" aria-hidden="true" />
              <span>Open Atlas Map</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('rescue')}
              className="atlas-btn-secondary px-4 py-2.5 text-xs font-mono uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
              <span>What-If &amp; Dijkstra</span>
            </button>
          </div>
        </section>

        <TideDialGauge avgScore={avgScore} isSimModified={isSimModified} />
      </div>

      {/* 5 Varied Editorial KPI Blocks */}
      <section aria-label="Corridor summary figures" className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="atlas-card p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-1">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
              Areas Assessed
            </span>
            <span className="font-mono text-[11px] uppercase px-1.5 py-0.5 border border-[var(--border-ink)] bg-[var(--bg-surface-deep)]">
              SIM
            </span>
          </div>
          <div className="font-display font-black text-4xl lg:text-5xl text-[var(--text-primary)] tabular-nums leading-none">
            0{scoredZones.length}
          </div>
          <p className="text-[11px] text-[var(--text-secondary)]">Adyar River study stations</p>
        </div>

        <div className="atlas-card p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-1">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
              Affected Zones
            </span>
            <span className="font-mono text-[11px] uppercase px-1.5 py-0.5 border border-[var(--border-ink)] bg-[var(--turmeric)] text-[#1C1A17] font-bold">
              SIM
            </span>
          </div>
          <div className="font-display font-black text-4xl lg:text-5xl text-[var(--alert-text)] tabular-nums leading-none">
            0{highRiskZones.length}
          </div>
          <p className="text-[11px] text-[var(--text-secondary)]">Zones scoring &ge; 70/100</p>
        </div>

        <div className="atlas-card p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-1">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
              Infra Alerts
            </span>
            <span className="font-mono text-[11px] uppercase px-1.5 py-0.5 border border-[var(--border-ink)] bg-[var(--bg-surface-deep)]">
              SIM
            </span>
          </div>
          <div className="font-display font-black text-4xl lg:text-5xl text-[var(--clay-text)] tabular-nums leading-none">
            0{restrictedOrBlocked.length}
          </div>
          <p className="text-[11px] text-[var(--text-secondary)]">Access / bridge constraints</p>
        </div>

        <div className="atlas-card p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-1">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
              Priority Sites
            </span>
            <span className="font-mono text-[11px] uppercase px-1.5 py-0.5 border border-[var(--border-ink)] bg-[var(--aubergine)] text-[#FAF5EB] font-bold">
              SIM
            </span>
          </div>
          <div className="font-display font-black text-4xl lg:text-5xl text-[var(--monsoon-indigo)] tabular-nums leading-none">
            0{immediateZones.length}
          </div>
          <p className="text-[11px] text-[var(--text-secondary)]">Extreme priority (&ge; 82)</p>
        </div>

        <div className="col-span-2 lg:col-span-1 atlas-card p-4 flex flex-col justify-between gap-2 bg-[var(--bg-surface-deep)]">
          <div className="flex items-center justify-between gap-1">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
              AI Status
            </span>
            <span className="font-mono text-[11px] uppercase px-1.5 py-0.5 border border-[var(--border-ink)] bg-[#1B5E56] text-[#FAF5EB] font-bold">
              SESSION
            </span>
          </div>
          <div className="font-display font-black text-3xl lg:text-4xl text-[var(--text-primary)] tabular-nums leading-none">
            {observations.length > 0
              ? `${observations.length} LOG`
              : geminiConfigured
                ? 'READY'
                : 'DEMO'}
          </div>
          <p className="text-[11px] text-[var(--text-secondary)] truncate">
            {observations.length > 0
              ? `Latest: ${observations[0].locationName}`
              : 'Awaiting image submission'}
          </p>
        </div>
      </section>

      <LiveConditionsCard
        conditions={liveConditions}
        loading={conditionsLoading}
        onRefresh={onRefreshConditions}
      />

      <KolamDivider label="HOW IT WORKS · IMAGERY TO RESCUE PRIORITY" />

      <HowItWorksPanel agentPipeline={agentPipeline} onNavigate={onNavigate} />

      <KolamDivider label="SEDIMENT STRATA RISK DISTRIBUTION & DISPATCH LOG" />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <SedimentStrataChart scoredZones={scoredZones} />

        <div className="xl:col-span-5 space-y-5">
          <section className="atlas-card p-5 space-y-3">
            <div className="flex items-center justify-between border-b-2 border-[var(--border-ink)] pb-2.5">
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
                <AlertTriangle
                  className="w-4 h-4 text-[var(--alert-text)]"
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
                Critical Alert Panel
              </h2>
              <span className="font-mono text-[11px] font-bold uppercase text-[var(--alert-text)]">
                SIMULATED
              </span>
            </div>

            <div className="space-y-2.5">
              {scoredZones.slice(0, 3).map((z) => (
                <div
                  key={z.id}
                  className="atlas-card-flat bg-[var(--bg-surface-deep)] p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-sm text-[var(--text-primary)]">
                      {z.name}
                    </span>
                    <RiskScoreSwatch score={z.computedScore} />
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                    {z.hazardDescription}
                  </p>
                  <div className="font-mono text-[11px] uppercase text-[var(--text-secondary)]">
                    Access: {z.accessibilityStatus}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="atlas-card p-5 space-y-3">
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)] flex items-center gap-2 border-b border-[var(--border-ink)]/30 pb-2">
              <CheckSquare
                className="w-4 h-4 text-[var(--monsoon-indigo)]"
                strokeWidth={1.8}
                aria-hidden="true"
              />
              Operational Recommendations
            </h2>
            <ul className="space-y-2.5 text-xs text-[var(--text-primary)] leading-relaxed">
              <li className="flex items-start gap-2">
                <span className="font-mono font-bold text-[var(--monsoon-indigo)]">01.</span>
                <span>
                  Task UAV reconnaissance over <strong>{scoredZones[0]?.name}</strong> and{' '}
                  <strong>{scoredZones[1]?.name}</strong> to verify approach road passability prior
                  to heavy vehicle dispatch.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-mono font-bold text-[var(--monsoon-indigo)]">02.</span>
                <span>
                  Official Chembarambakkam spillway gate telemetry is{' '}
                  <span className="font-mono font-bold">DATA UNAVAILABLE</span>; cross-check PWD
                  bulletins alongside Open-Meteo rainfall before issuing downstream advisories.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-mono font-bold text-[var(--monsoon-indigo)]">03.</span>
                <span>
                  Preserve the Sardar Patel / Anna Salai high-ground spine as the primary emergency
                  staging corridor in simulation runs.
                </span>
              </li>
            </ul>
          </section>
        </div>
      </div>

      <ImpactLimitationsPanel />

      {/* Vertical Survey Log */}
      <section className="atlas-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[var(--border-ink)] pb-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
              Recent Assessment Activity — Vertical Survey Log
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Chronological field imagery submissions and provenance audit trail.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('assessment')}
            className="atlas-btn-secondary px-3 py-1.5 text-xs font-mono uppercase cursor-pointer whitespace-nowrap"
          >
            + Log New Imagery
          </button>
        </div>

        {observations.length === 0 ? (
          <KolamEmptyIllustration
            title="Survey Log Empty — Awaiting First Observation"
            description="Upload a satellite, SAR, or UAV drone frame—or load one of our Adyar corridor sample images—in Disaster Assessment to populate the vertical survey log."
            actionLabel="Open 02 · Disaster Assessment"
            onAction={() => onNavigate('assessment')}
          />
        ) : (
          <div className="relative pl-6 border-l-2 border-[var(--border-ink)] space-y-4">
            {observations.map((obs) => (
              <div
                key={obs.id}
                className="relative atlas-card-flat bg-[var(--bg-surface-deep)] p-3.5 flex flex-wrap items-center justify-between gap-3"
              >
                <span
                  aria-hidden="true"
                  className="absolute -left-[31px] top-4 w-3 h-3 rounded-full border-2 border-[var(--border-ink)] bg-[var(--turmeric)]"
                />
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] font-bold text-[var(--text-secondary)]">
                      {new Date(obs.timestamp).toLocaleTimeString('en-IN', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}{' '}
                      IST
                    </span>
                    <span className="font-display font-bold text-sm text-[var(--text-primary)]">
                      {obs.locationName}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                      {obs.disasterType} · {obs.imageModality}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] line-clamp-2">
                    {obs.agent1.visualSummary}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <ProvenanceTag
                    provenance={obs.isDemonstrationFallback ? 'SIMULATED_DEMO' : 'AI_ESTIMATE'}
                    labelOverride={obs.isDemonstrationFallback ? 'DEMO FALLBACK' : 'AI ESTIMATE'}
                  />
                  <button
                    type="button"
                    onClick={() => onNavigate('intelligence')}
                    className="atlas-btn-secondary px-3 py-1 text-[11px] font-mono uppercase cursor-pointer"
                  >
                    Inspect Agents
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
