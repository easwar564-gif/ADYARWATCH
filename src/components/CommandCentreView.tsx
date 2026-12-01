import React from 'react';
import {
  ArrowRight,
  AlertTriangle,
  MapPin,
  SlidersHorizontal,
  CheckSquare,
} from 'lucide-react';
import {
  AgentPipelineState,
  NavSection,
  ObservationRecord,
  ScoredZone,
  WhatIfSimulationState,
} from '../types/disaster';
import {
  KolamDivider,
  KolamEmptyIllustration,
  ProvenanceTag,
  RiskScoreSwatch,
  SheetCornerMarks,
  getRiskStyle,
} from './AtlasMotifs';

interface CommandCentreViewProps {
  scoredZones: ScoredZone[];
  observations: ObservationRecord[];
  geminiConfigured: boolean | null;
  simulation: WhatIfSimulationState;
  agentPipeline?: AgentPipelineState;
  onNavigate: (section: NavSection) => void;
}

export const CommandCentreView: React.FC<CommandCentreViewProps> = ({
  scoredZones,
  observations,
  geminiConfigured,
  simulation,
  agentPipeline = { agent1: 'Idle', agent2: 'Idle', agent3: 'Complete' },
  onNavigate,
}) => {
  const highRiskZones = scoredZones.filter((z) => z.computedScore >= 70);
  const immediateZones = scoredZones.filter((z) => z.computedScore >= 82);
  const restrictedOrBlocked = scoredZones.filter(
    (z) => z.accessibilityStatus !== 'Accessible (Demo Graph)'
  );
  const avgScore = Math.round(
    scoredZones.reduce((acc, z) => acc + z.computedScore, 0) /
      Math.max(1, scoredZones.length)
  );

  const isSimModified =
    simulation.floodSeverityDelta !== 0 ||
    simulation.vulnerabilityMultiplier !== 1 ||
    simulation.blockedRoadIds.length > 0;

  // Tide dial needle angle (-90 deg at 0, +90 deg at 100)
  const dialAngleDeg = -90 + (avgScore / 100) * 180;
  const avgStyle = getRiskStyle(avgScore);

  return (
    <div className="space-y-6">
      {/* Asymmetric Hero Survey Sheet + Semicircular Tide-Dial Gauge */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Dominant Hero Atlas Panel */}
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
              ADYARWATCH combines AI-assisted disaster assessment, geographic intelligence and transparent rescue prioritization to support emergency response across Chennai&apos;s Adyar River corridor.
            </p>
          </div>

          {/* Hero Mini-Map Corridor Traverse Strip (7 study locations west -> east) */}
          <div className="atlas-card-flat bg-[var(--bg-surface-deep)] p-3 space-y-2">
            <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
              <span>Adyar Basin Traverse (West &rarr; Bay of Bengal)</span>
              <span>Simulated Baseline</span>
            </div>
            <svg
              viewBox="0 0 700 72"
              className="w-full h-16"
              role="img"
              aria-label="Schematic traverse of seven Adyar River study locations"
            >
              {/* River path in verdigris */}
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
                      y={pt.y + 20}
                      textAnchor="middle"
                      fill="var(--text-primary)"
                      fontSize="9"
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
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('map')}
              className="atlas-btn-indigo px-4 py-2.5 text-xs font-mono uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <MapPin className="w-4 h-4" />
              <span>Open Atlas Map</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('rescue')}
              className="atlas-btn-secondary px-4 py-2.5 text-xs font-mono uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>What-If &amp; Dijkstra</span>
            </button>
          </div>
        </section>

        {/* Right Companion Panel: Semicircular Tide-Dial / Severity Gauge */}
        <section className="xl:col-span-4 atlas-card-deep p-5 flex flex-col justify-between gap-4">
          <div>
            <SheetCornerMarks sheetLabel="TIDE-DIAL GAUGE · SIMULATED" />
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Disaster Severity Overview
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Mean corridor hazard index across 7 study stations.
            </p>
          </div>

          {/* Hand-Built SVG Semicircular Tide Dial */}
          <div className="flex flex-col items-center justify-center py-1">
            <svg
              viewBox="0 0 260 155"
              className="w-full max-w-[260px]"
              role="img"
              aria-label={`Tide dial showing corridor mean risk ${avgScore} out of 100 (${avgStyle.label})`}
            >
              {/* 4 Hatched Severity Arc Segments */}
              <path
                d="M 26 130 A 104 104 0 0 1 65 49"
                fill="none"
                stroke="#E9D9A8"
                strokeWidth="20"
              />
              <path
                d="M 67 47 A 104 104 0 0 1 130 26"
                fill="none"
                stroke="#E6A817"
                strokeWidth="20"
              />
              <path
                d="M 132 26 A 104 104 0 0 1 195 49"
                fill="none"
                stroke="#D6361F"
                strokeWidth="20"
              />
              <path
                d="M 197 51 A 104 104 0 0 1 234 130"
                fill="none"
                stroke="#4A1F4F"
                strokeWidth="20"
              />

              {/* Outer & Inner Ink Ring Outlines */}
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

              {/* Tick Marks */}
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

              {/* Gauge Needle */}
              <g transform={`translate(130, 130) rotate(${dialAngleDeg})`}>
                <polygon
                  points="-4,0 4,0 0,-84"
                  fill="var(--border-ink)"
                />
                <circle
                  cx="0"
                  cy="0"
                  r="8"
                  fill="var(--turmeric)"
                  stroke="var(--border-ink)"
                  strokeWidth="2"
                />
              </g>

              {/* Scale Labels */}
              <text x="16" y="148" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="var(--text-secondary)">0</text>
              <text x="122" y="14" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="var(--text-secondary)">50</text>
              <text x="228" y="148" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="var(--text-secondary)">100</text>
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
                  <span className="font-mono text-[10px] uppercase font-bold text-[var(--vermilion)]">
                    · WHAT-IF ACTIVE
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-[var(--border-ink)]/25 flex items-center justify-between">
            <ProvenanceTag provenance="SIMULATED_DEMO" />
            <span className="font-mono text-[10px] uppercase text-[var(--text-secondary)]">
              Not Live Telemetry
            </span>
          </div>
        </section>
      </div>

      {/* 5 Varied Editorial KPI Blocks with Oversized Serif Numerals */}
      <section aria-label="Corridor summary figures" className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="atlas-card p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-1">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
              Areas Assessed
            </span>
            <span className="font-mono text-[9px] uppercase px-1.5 py-0.5 border border-[var(--border-ink)] bg-[var(--bg-surface-deep)]">
              SIMULATED
            </span>
          </div>
          <div className="font-display font-black text-4xl lg:text-5xl text-[var(--text-primary)] tabular-nums leading-none">
            0{scoredZones.length}
          </div>
          <p className="text-[11px] text-[var(--text-secondary)]">
            Adyar River study stations
          </p>
        </div>

        <div className="atlas-card p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-1">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
              Affected Zones
            </span>
            <span className="font-mono text-[9px] uppercase px-1.5 py-0.5 border border-[var(--border-ink)] bg-[var(--turmeric)] text-[#1C1A17] font-bold">
              SIMULATED
            </span>
          </div>
          <div className="font-display font-black text-4xl lg:text-5xl text-[var(--vermilion)] tabular-nums leading-none">
            0{highRiskZones.length}
          </div>
          <p className="text-[11px] text-[var(--text-secondary)]">
            Zones scoring &ge; 70/100
          </p>
        </div>

        <div className="atlas-card p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-1">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
              Infra Alerts
            </span>
            <span className="font-mono text-[9px] uppercase px-1.5 py-0.5 border border-[var(--border-ink)] bg-[var(--bg-surface-deep)]">
              SIMULATED
            </span>
          </div>
          <div className="font-display font-black text-4xl lg:text-5xl text-[var(--clay)] tabular-nums leading-none">
            0{restrictedOrBlocked.length}
          </div>
          <p className="text-[11px] text-[var(--text-secondary)]">
            Access / bridge constraints
          </p>
        </div>

        <div className="atlas-card p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center justify-between gap-1">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
              Priority Sites
            </span>
            <span className="font-mono text-[9px] uppercase px-1.5 py-0.5 border border-[var(--border-ink)] bg-[var(--aubergine)] text-[#FAF5EB] font-bold">
              SIMULATED
            </span>
          </div>
          <div className="font-display font-black text-4xl lg:text-5xl text-[var(--monsoon-indigo)] tabular-nums leading-none">
            0{immediateZones.length}
          </div>
          <p className="text-[11px] text-[var(--text-secondary)]">
            Extreme priority (&ge; 82)
          </p>
        </div>

        <div className="col-span-2 lg:col-span-1 atlas-card p-4 flex flex-col justify-between gap-2 bg-[var(--bg-surface-deep)]">
          <div className="flex items-center justify-between gap-1">
            <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-secondary)]">
              AI Status
            </span>
            <span className="font-mono text-[9px] uppercase px-1.5 py-0.5 border border-[var(--border-ink)] bg-[var(--verdigris)] text-[#FAF5EB] font-bold">
              LIVE SESSION
            </span>
          </div>
          <div className="font-display font-black text-3xl lg:text-4xl text-[var(--text-primary)] tabular-nums leading-none">
            {observations.length > 0 ? `${observations.length} LOG` : geminiConfigured ? 'READY' : 'DEMO'}
          </div>
          <p className="text-[11px] text-[var(--text-secondary)] truncate">
            {observations.length > 0
              ? `Latest: ${observations[0].locationName}`
              : 'Awaiting image submission'}
          </p>
        </div>
      </section>

      <KolamDivider label="HOW IT WORKS · IMAGERY TO RESCUE PRIORITY" />

      {/* How It Works — 4-Step Operational Chain + Live Agentic Status */}
      <section
        aria-label="How ADYARWATCH works"
        className="atlas-card p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[var(--border-ink)] pb-2.5">
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              How It Works — From Imagery to Rescue Priority
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Four-stage pipeline connecting field photography, specialist AI modules, deterministic scoring, and route planning.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase">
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
            <div className="font-mono text-[10px] font-bold uppercase text-[var(--monsoon-indigo)]">
              01 · Imagery Intake
            </div>
            <div className="font-display font-bold text-sm text-[var(--text-primary)]">
              Upload Satellite or UAV
            </div>
            <p className="text-[var(--text-secondary)] leading-relaxed">
              Submit JPEG, PNG, or WebP imagery with disaster type, modality, and optional camera/GPS metadata.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('intelligence')}
            className="atlas-card-flat bg-[var(--bg-surface-deep)] hover:bg-[var(--sand)]/45 p-3.5 text-left space-y-1 transition-colors cursor-pointer"
          >
            <div className="font-mono text-[10px] font-bold uppercase text-[var(--verdigris)]">
              02 · Agent Assessment
            </div>
            <div className="font-display font-bold text-sm text-[var(--text-primary)]">
              Vision &amp; Photogrammetry
            </div>
            <p className="text-[var(--text-secondary)] leading-relaxed">
              Agent 01 inspects visible water, damage, and blocked lanes; Agent 02 computes footprint and uncertainty.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('map')}
            className="atlas-card-flat bg-[var(--bg-surface-deep)] hover:bg-[var(--sand)]/45 p-3.5 text-left space-y-1 transition-colors cursor-pointer"
          >
            <div className="font-mono text-[10px] font-bold uppercase text-[var(--clay)]">
              03 · Deterministic Risk Score
            </div>
            <div className="font-display font-bold text-sm text-[var(--text-primary)]">
              Transparent Multi-Factor
            </div>
            <p className="text-[var(--text-secondary)] leading-relaxed">
              Agent 03 combines Hazard (35%), Exposure (25%), Vulnerability (25%), and Access (15%) into 0–100 scores.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('rescue')}
            className="atlas-card-flat bg-[var(--bg-surface-deep)] hover:bg-[var(--sand)]/45 p-3.5 text-left space-y-1 transition-colors cursor-pointer"
          >
            <div className="font-mono text-[10px] font-bold uppercase text-[var(--vermilion)]">
              04 · Rescue Priority &amp; Route
            </div>
            <div className="font-display font-bold text-sm text-[var(--text-primary)]">
              Triage &amp; Dijkstra Demo
            </div>
            <p className="text-[var(--text-secondary)] leading-relaxed">
              Rank priority locations, test What-If flood surges, block road links, and export JSON/CSV/GeoJSON.
            </p>
          </button>
        </div>
      </section>

      <KolamDivider label="SEDIMENT STRATA RISK DISTRIBUTION & DISPATCH LOG" />

      {/* Asymmetric Middle Section: Sediment Strata Risk Chart + Critical Alert & Recommendations */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Sediment Strata Bar Chart */}
        <section className="xl:col-span-7 atlas-card p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b-2 border-[var(--border-ink)] pb-3">
            <div>
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                Risk Distribution — Sediment Strata Chart
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                Transparent weighted factors: Hazard (35%) + Exposure (25%) + Vulnerability (25%) + Access (15%).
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
                      <span className="font-mono text-[10px] uppercase text-[var(--text-secondary)] truncate">
                        · {zone.corridorSegment}
                      </span>
                    </div>
                    <RiskScoreSwatch score={zone.computedScore} />
                  </div>

                  {/* Hatched SVG Stacked Sediment Bar */}
                  <div className="border-2 border-[var(--border-ink)] bg-[var(--bg-surface-deep)] h-5">
                    <svg
                      viewBox="0 0 100 10"
                      preserveAspectRatio="none"
                      className="w-full h-full block"
                      role="img"
                      aria-label={`${zone.name} risk score ${zone.computedScore} out of 100`}
                    >
                      <rect
                        x="0"
                        y="0"
                        width={fb.hazardWeighted}
                        height="10"
                        fill="url(#pattern-vermilion)"
                      />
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

          {/* Pattern + Colour Legend (never colour alone) */}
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

        {/* Right Stack: Critical Alerts + Operational Recommendations */}
        <div className="xl:col-span-5 space-y-5">
          <section className="atlas-card p-5 space-y-3">
            <div className="flex items-center justify-between border-b-2 border-[var(--border-ink)] pb-2.5">
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[var(--vermilion)]" strokeWidth={1.8} />
                Critical Alert Panel
              </h2>
              <span className="font-mono text-[10px] font-bold uppercase text-[var(--vermilion)]">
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
                  <div className="font-mono text-[10px] uppercase text-[var(--text-secondary)]">
                    Access: {z.accessibilityStatus}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="atlas-card p-5 space-y-3">
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)] flex items-center gap-2 border-b border-[var(--border-ink)]/30 pb-2">
              <CheckSquare className="w-4 h-4 text-[var(--monsoon-indigo)]" strokeWidth={1.8} />
              Operational Recommendations
            </h2>
            <ul className="space-y-2.5 text-xs text-[var(--text-primary)] leading-relaxed">
              <li className="flex items-start gap-2">
                <span className="font-mono font-bold text-[var(--monsoon-indigo)]">01.</span>
                <span>
                  Task UAV reconnaissance over <strong>{scoredZones[0]?.name}</strong> and <strong>{scoredZones[1]?.name}</strong> to verify approach road passability prior to heavy vehicle dispatch.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-mono font-bold text-[var(--monsoon-indigo)]">02.</span>
                <span>
                  Official Chembarambakkam spillway telemetry is <span className="font-mono font-bold">DATA UNAVAILABLE</span>; cross-check PWD bulletins before issuing downstream advisories.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-mono font-bold text-[var(--monsoon-indigo)]">03.</span>
                <span>
                  Preserve the Sardar Patel / Anna Salai high-ground spine as the primary emergency staging corridor in simulation runs.
                </span>
              </li>
            </ul>
          </section>
        </div>
      </div>

      {/* Vertical Survey Log (Recent Assessment Activity) */}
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
                {/* Survey station dot on timeline */}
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
                    provenance={
                      obs.isDemonstrationFallback ? 'SIMULATED_DEMO' : 'AI_ESTIMATE'
                    }
                    labelOverride={
                      obs.isDemonstrationFallback
                        ? 'DEMO FALLBACK'
                        : 'AI ESTIMATE'
                    }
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
