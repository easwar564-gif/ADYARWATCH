import React, { useState } from 'react';
import {
  Eye,
  Compass,
  ShieldAlert,
  AlertTriangle,
  Code2,
  ArrowRight,
} from 'lucide-react';
import {
  AgentPipelineState,
  CameraGpsMetadata,
  NavSection,
  ObservationRecord,
  ScoredZone,
} from '../types/disaster';
import { computeAgent2Photogrammetry } from '../data/adyarCorridorData';
import {
  KolamEmptyIllustration,
  ProvenanceTag,
  RiskScoreSwatch,
  SheetCornerMarks,
} from './AtlasMotifs';

interface AiIntelligenceViewProps {
  latestObservation: ObservationRecord | null;
  scoredZones: ScoredZone[];
  agentPipeline?: AgentPipelineState;
  onNavigate: (section: NavSection) => void;
}

export const AiIntelligenceView: React.FC<AiIntelligenceViewProps> = ({
  latestObservation,
  scoredZones,
  agentPipeline = { agent1: 'Idle', agent2: 'Idle', agent3: 'Complete' },
  onNavigate,
}) => {
  const [showRawJson, setShowRawJson] = useState<boolean>(false);

  const [geoInput, setGeoInput] = useState<CameraGpsMetadata>(() => ({
    hasGps: latestObservation?.agent2.inputsEvaluated.hasGps ?? false,
    latitude:
      latestObservation?.agent2.estimatedLat !== null &&
      latestObservation?.agent2.estimatedLat !== undefined
        ? String(latestObservation.agent2.estimatedLat)
        : '13.0124',
    longitude:
      latestObservation?.agent2.estimatedLon !== null &&
      latestObservation?.agent2.estimatedLon !== undefined
        ? String(latestObservation.agent2.estimatedLon)
        : '80.1758',
    altitudeMeters: '120',
    pitchDegrees: '8',
    rollDegrees: '2',
    yawDegrees: '145',
    focalLengthMm: '8.8',
    sensorWidthMm: '13.2',
    imageWidthPx: 4000,
    imageHeightPx: 3000,
    gcpCount: latestObservation?.agent2.inputsEvaluated.gcpCount ?? 0,
    referenceDatumAvailable:
      latestObservation?.agent2.inputsEvaluated.referenceDatumAvailable ?? false,
  }));

  const liveAgent2 = computeAgent2Photogrammetry(geoInput);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--monsoon-indigo)] font-bold">
            STATION 03 · MODULAR ANALYSIS PIPELINE (NO ADK CLAIMED)
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-[var(--text-primary)] mt-1">
            Three AI Intelligence Modules
          </h1>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            Distinct specialist analysis modules with explicit factor transparency and strict photogrammetry validation gates.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('map')}
          className="atlas-btn-primary px-4 py-2 text-xs font-mono uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <span>Station 04 · Atlas Map</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Explicit Agentic Workflow Pipeline Strip (Status, Inputs, Outputs) */}
      <section
        aria-label="Agentic workflow pipeline status"
        className="atlas-card-deep p-4 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-ink)]/30 pb-2">
          <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-primary)]">
            Agentic Workflow Pipeline — Live Execution State
          </span>
          <span className="font-mono text-[11px] uppercase text-[var(--text-secondary)]">
            3 Modular Agents (No ADK Claimed)
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="atlas-card-flat bg-[var(--bg-surface)] p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-bold uppercase text-[var(--monsoon-indigo)]">
                AGENT 01 · VISION
              </span>
              <span className="font-mono text-[11px] font-bold uppercase px-2 py-0.5 border border-[var(--border-ink)] bg-[var(--bg-surface-deep)]">
                Status: {agentPipeline.agent1}
              </span>
            </div>
            <p className="text-[var(--text-secondary)]">
              <strong className="text-[var(--text-primary)]">Inputs:</strong> Uploaded JPEG/PNG/WebP image, disaster type, modality, operator notes.
            </p>
            <p className="text-[var(--text-secondary)]">
              <strong className="text-[var(--text-primary)]">Outputs:</strong>{' '}
              {latestObservation
                ? `${latestObservation.agent1.severityEstimate} · Water/damage/access JSON`
                : 'Awaiting image upload'}
            </p>
          </div>

          <div className="atlas-card-flat bg-[var(--bg-surface)] p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-bold uppercase text-[var(--safe-text)]">
                AGENT 02 · GEOLOCATION
              </span>
              <span className="font-mono text-[11px] font-bold uppercase px-2 py-0.5 border border-[var(--border-ink)] bg-[var(--bg-surface-deep)]">
                Status: {agentPipeline.agent2}
              </span>
            </div>
            <p className="text-[var(--text-secondary)]">
              <strong className="text-[var(--text-primary)]">Inputs:</strong> GPS telemetry, altitude AGL, pitch, focal length, sensor width, GCP count.
            </p>
            <p className="text-[var(--text-secondary)]">
              <strong className="text-[var(--text-primary)]">Outputs:</strong>{' '}
              {liveAgent2.gsdCmPerPixel !== null
                ? `GSD ${liveAgent2.gsdCmPerPixel} cm/px · ${liveAgent2.accuracyStatusBanner}`
                : liveAgent2.accuracyStatusBanner}
            </p>
          </div>

          <div className="atlas-card-flat bg-[var(--bg-surface)] p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-bold uppercase text-[var(--alert-text)]">
                AGENT 03 · SPATIAL TRIAGE
              </span>
              <span className="font-mono text-[11px] font-bold uppercase px-2 py-0.5 border border-[var(--border-ink)] bg-[var(--bg-surface-deep)]">
                Status: {agentPipeline.agent3}
              </span>
            </div>
            <p className="text-[var(--text-secondary)]">
              <strong className="text-[var(--text-primary)]">Inputs:</strong> 7 Adyar zones, hazard/exposure/vulnerability factors, What-If &amp; blocked roads.
            </p>
            <p className="text-[var(--text-secondary)]">
              <strong className="text-[var(--text-primary)]">Outputs:</strong>{' '}
              Top Priority: {scoredZones[0]?.name} ({scoredZones[0]?.computedScore}/100)
            </p>
          </div>
        </div>
      </section>

      {/* AGENT 01 — VISION & DAMAGE ASSESSMENT (MONSOON INDIGO ACCENT) */}
      <section className="atlas-card p-5 space-y-4">
        <SheetCornerMarks sheetLabel="MODULE A-01 · VISION & DAMAGE" />
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[var(--border-ink)] pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 border-2 border-[var(--border-ink)] bg-[var(--monsoon-indigo)] text-[var(--brand-contrast)] flex items-center justify-center shrink-0 shadow-[2px_2px_0_var(--shadow-ink)]">
              <Eye className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--monsoon-indigo)]">
                AGENT 01 · VISION &amp; DAMAGE ASSESSMENT
              </span>
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                Optical &amp; UAV Surface Inspection
              </h2>
            </div>
          </div>

          {latestObservation && (
            <button
              type="button"
              onClick={() => setShowRawJson((v) => !v)}
              className="atlas-btn-secondary px-3 py-1.5 font-mono text-[11px] uppercase inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>{showRawJson ? 'Hide JSON Output' : 'Inspect JSON Output'}</span>
            </button>
          )}
        </div>

        {!latestObservation ? (
          <KolamEmptyIllustration
            title="Agent 01 Standby — No Imagery Submitted"
            description="Upload a satellite or UAV image in Station 02 to inspect structured water, structural damage, and road blockage JSON results."
            actionLabel="Go to Station 02 · Assessment"
            onAction={() => onNavigate('assessment')}
          />
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <ProvenanceTag
                provenance={
                  latestObservation.isDemonstrationFallback
                    ? 'SIMULATED_DEMO'
                    : 'AI_ESTIMATE'
                }
                labelOverride={
                  latestObservation.isDemonstrationFallback
                    ? 'DEMO SAMPLE FALLBACK'
                    : `AI ESTIMATE (${latestObservation.modelUsed ?? 'Gemini'})`
                }
              />
              <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                Target: {latestObservation.locationName} · Modality: {latestObservation.imageModality} · Confidence: {latestObservation.agent1.confidenceLevel}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="atlas-card-flat bg-[var(--bg-surface-deep)] p-3.5 space-y-1.5">
                <p className="font-mono text-[11px] font-bold uppercase text-[var(--monsoon-indigo)]">
                  Affected Areas Summary
                </p>
                <p className="text-[var(--text-primary)] leading-relaxed">
                  {latestObservation.agent1.affectedAreasSummary}
                </p>
              </div>
              <div className="atlas-card-flat bg-[var(--bg-surface-deep)] p-3.5 space-y-1.5">
                <p className="font-mono text-[11px] font-bold uppercase text-[var(--safe-text)]">
                  Floodwater &amp; Blocked Roads
                </p>
                <p className="text-[var(--text-primary)] leading-relaxed">
                  {latestObservation.agent1.visibleWaterIndicators.extentDescription}
                </p>
                <p className="font-semibold text-[var(--alert-text)] mt-1">
                  {latestObservation.agent1.roadAndAccessObstructions.findings[0]}
                </p>
              </div>
              <div className="atlas-card-flat bg-[var(--bg-surface-deep)] p-3.5 space-y-1.5">
                <p className="font-mono text-[11px] font-bold uppercase text-[var(--clay-text)]">
                  Damage &amp; Caveats
                </p>
                <p className="text-[var(--text-primary)] leading-relaxed">
                  {latestObservation.agent1.structuralDamageIndicators.findings[0]}
                </p>
                <p className="text-[var(--text-secondary)] mt-1">
                  {latestObservation.agent1.limitationsNote}
                </p>
              </div>
            </div>

            {showRawJson && (
              <pre className="p-4 border-2 border-[var(--border-ink)] bg-[var(--bg-surface-deep)] font-mono text-[11px] text-[var(--text-primary)] overflow-x-auto max-h-72">
                {JSON.stringify(latestObservation.agent1, null, 2)}
              </pre>
            )}
          </div>
        )}
      </section>

      {/* AGENT 02 — GEOLOCATION & PHOTOGRAMMETRY (VERDIGRIS ACCENT) */}
      <section className="atlas-card p-5 space-y-4">
        <SheetCornerMarks sheetLabel="MODULE A-02 · PHOTOGRAMMETRY" />
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[var(--border-ink)] pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 border-2 border-[var(--border-ink)] bg-[#1B5E56] text-[#FAF5EB] flex items-center justify-center shrink-0 shadow-[2px_2px_0_var(--shadow-ink)]">
              <Compass className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--safe-text)]">
                AGENT 02 · GEOLOCATION &amp; PHOTOGRAMMETRY
              </span>
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                Camera Projection &amp; Positional Uncertainty
              </h2>
            </div>
          </div>

          <span className="font-mono text-[11px] font-bold uppercase px-2.5 py-1 border-2 border-[var(--border-ink)] bg-[var(--sand)] text-[#1C1A17]">
            {liveAgent2.accuracyStatusBanner}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-6 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-bold uppercase text-[var(--text-primary)]">
                Camera &amp; Reference Inputs
              </span>
              <label
                htmlFor="geo-has-gps"
                className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase cursor-pointer"
              >
                <input
                  id="geo-has-gps"
                  type="checkbox"
                  checked={geoInput.hasGps}
                  onChange={(e) =>
                    setGeoInput((p) => ({ ...p, hasGps: e.target.checked }))
                  }
                />
                GPS Telemetry Present
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div>
                <label
                  htmlFor="geo-lat"
                  className="block font-mono text-[11px] uppercase text-[var(--text-secondary)] mb-1"
                >
                  Latitude
                </label>
                <input
                  id="geo-lat"
                  type="text"
                  disabled={!geoInput.hasGps}
                  value={geoInput.latitude}
                  onChange={(e) =>
                    setGeoInput((p) => ({ ...p, latitude: e.target.value }))
                  }
                  className="w-full border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] disabled:opacity-45 px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label
                  htmlFor="geo-lon"
                  className="block font-mono text-[11px] uppercase text-[var(--text-secondary)] mb-1"
                >
                  Longitude
                </label>
                <input
                  id="geo-lon"
                  type="text"
                  disabled={!geoInput.hasGps}
                  value={geoInput.longitude}
                  onChange={(e) =>
                    setGeoInput((p) => ({ ...p, longitude: e.target.value }))
                  }
                  className="w-full border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] disabled:opacity-45 px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label
                  htmlFor="geo-alt"
                  className="block font-mono text-[11px] uppercase text-[var(--text-secondary)] mb-1"
                >
                  Altitude (m)
                </label>
                <input
                  id="geo-alt"
                  type="number"
                  value={geoInput.altitudeMeters}
                  onChange={(e) =>
                    setGeoInput((p) => ({
                      ...p,
                      altitudeMeters: e.target.value,
                    }))
                  }
                  className="w-full border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label
                  htmlFor="geo-pitch"
                  className="block font-mono text-[11px] uppercase text-[var(--text-secondary)] mb-1"
                >
                  Pitch (deg)
                </label>
                <input
                  id="geo-pitch"
                  type="number"
                  value={geoInput.pitchDegrees}
                  onChange={(e) =>
                    setGeoInput((p) => ({
                      ...p,
                      pitchDegrees: e.target.value,
                    }))
                  }
                  className="w-full border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label
                  htmlFor="geo-focal"
                  className="block font-mono text-[11px] uppercase text-[var(--text-secondary)] mb-1"
                >
                  Focal (mm)
                </label>
                <input
                  id="geo-focal"
                  type="number"
                  step="0.1"
                  value={geoInput.focalLengthMm}
                  onChange={(e) =>
                    setGeoInput((p) => ({
                      ...p,
                      focalLengthMm: e.target.value,
                    }))
                  }
                  className="w-full border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label
                  htmlFor="geo-sensor-w"
                  className="block font-mono text-[11px] uppercase text-[var(--text-secondary)] mb-1"
                >
                  Sensor W (mm)
                </label>
                <input
                  id="geo-sensor-w"
                  type="number"
                  step="0.1"
                  value={geoInput.sensorWidthMm}
                  onChange={(e) =>
                    setGeoInput((p) => ({
                      ...p,
                      sensorWidthMm: e.target.value,
                    }))
                  }
                  className="w-full border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-2.5 py-1.5 font-mono"
                />
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="geo-gcp-count"
                  className="font-mono text-[11px] uppercase text-[var(--text-secondary)]"
                >
                  GCP Count:
                </label>
                <input
                  id="geo-gcp-count"
                  type="number"
                  min={0}
                  max={25}
                  value={geoInput.gcpCount}
                  onChange={(e) =>
                    setGeoInput((p) => ({
                      ...p,
                      gcpCount: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="w-16 border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-2 py-1 font-mono"
                />
              </div>
              <label
                htmlFor="geo-ref-datum"
                className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase cursor-pointer"
              >
                <input
                  id="geo-ref-datum"
                  type="checkbox"
                  checked={geoInput.referenceDatumAvailable}
                  onChange={(e) =>
                    setGeoInput((p) => ({
                      ...p,
                      referenceDatumAvailable: e.target.checked,
                    }))
                  }
                />
                DEM / Reference Orthomosaic Available
              </label>
            </div>
          </div>

          <div className="lg:col-span-6 atlas-card-flat bg-[var(--bg-surface-deep)] p-4 space-y-3 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums">
              <div>
                <div className="text-[11px] uppercase text-[var(--text-secondary)]">
                  Coordinates
                </div>
                <div className="font-bold text-[var(--text-primary)] mt-0.5">
                  {liveAgent2.estimatedLat !== null && liveAgent2.estimatedLon !== null
                    ? `${liveAgent2.estimatedLat.toFixed(4)}, ${liveAgent2.estimatedLon.toFixed(4)}`
                    : 'DATA UNAVAILABLE'}
                </div>
              </div>
              <div>
                <div className="text-[11px] uppercase text-[var(--text-secondary)]">
                  GSD
                </div>
                <div className="font-bold text-[var(--safe-text)] mt-0.5">
                  {liveAgent2.gsdCmPerPixel !== null
                    ? `${liveAgent2.gsdCmPerPixel} cm/px`
                    : 'N/A'}
                </div>
              </div>
              <div>
                <div className="text-[11px] uppercase text-[var(--text-secondary)]">
                  Ground Swath
                </div>
                <div className="font-bold text-[var(--text-primary)] mt-0.5">
                  {liveAgent2.groundSwathWidthM !== null
                    ? `${liveAgent2.groundSwathWidthM}m × ${liveAgent2.groundSwathHeightM}m`
                    : 'N/A'}
                </div>
              </div>
              <div>
                <div className="text-[11px] uppercase text-[var(--text-secondary)]">
                  Nadir Offset
                </div>
                <div className="font-bold text-[var(--text-primary)] mt-0.5">
                  {liveAgent2.nadirOffsetEstimateM !== null
                    ? `${liveAgent2.nadirOffsetEstimateM} m`
                    : 'N/A'}
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-[var(--border-ink)]/25 space-y-1.5">
              <div className="font-mono text-[11px] font-bold uppercase text-[var(--alert-text)] flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Positional Uncertainty Audit</span>
              </div>
              <p className="text-[var(--text-primary)] font-medium leading-relaxed">
                {liveAgent2.positionalUncertaintyLabel}
              </p>
              <p className="text-[var(--text-secondary)] leading-relaxed">
                {liveAgent2.explanation}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* AGENT 03 — SPATIAL TRIAGE & RESCUE COMMANDER (VERMILION ACCENT + SEGMENTED FACTOR BARS) */}
      <section className="atlas-card p-5 space-y-4">
        <SheetCornerMarks sheetLabel="MODULE A-03 · SPATIAL TRIAGE" />
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[var(--border-ink)] pb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 border-2 border-[var(--border-ink)] bg-[#B82814] text-[#FAF5EB] flex items-center justify-center shrink-0 shadow-[2px_2px_0_var(--shadow-ink)]">
              <ShieldAlert className="w-5 h-5" strokeWidth={1.75} aria-hidden="true" />
            </div>
            <div>
              <span className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--alert-text)]">
                AGENT 03 · SPATIAL TRIAGE &amp; RESCUE COMMANDER
              </span>
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                Transparent Multi-Factor Scoring &amp; Compass Factor Profile
              </h2>
            </div>
          </div>

          <ProvenanceTag provenance="SIMULATED_DEMO" labelOverride="SIMULATED SCENARIO" />
        </div>

        {/* Segmented Radial / Factor Cards for Top Locations */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {scoredZones.map((zone, idx) => {
            const fb = zone.factorBreakdown;
            const factors = [
              { label: 'HAZ', val: fb.effectiveHazard, fill: 'url(#pattern-vermilion)' },
              { label: 'EXP', val: fb.effectiveExposure, fill: 'url(#pattern-turmeric)' },
              { label: 'VLN', val: fb.effectiveVulnerability, fill: 'url(#pattern-aubergine)' },
              { label: 'ACC', val: fb.effectiveAccessibility, fill: 'url(#pattern-sand)' },
            ];
            return (
              <div
                key={zone.id}
                className="atlas-card-flat bg-[var(--bg-surface-deep)] p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2 border-b border-[var(--border-ink)]/25 pb-2">
                  <div>
                    <span className="font-mono text-[11px] uppercase text-[var(--text-secondary)]">
                      Rank #{idx + 1} · {zone.elevationBandM}
                    </span>
                    <h3 className="font-display text-base font-bold text-[var(--text-primary)]">
                      {zone.name}
                    </h3>
                  </div>
                  <RiskScoreSwatch score={zone.computedScore} />
                </div>

                {/* 4 Segmented Factor Bars */}
                <div className="space-y-1.5">
                  {factors.map((f) => (
                    <div key={f.label} className="flex items-center gap-2 text-[11px] font-mono">
                      <span className="w-7 font-bold text-[var(--text-secondary)]">
                        {f.label}
                      </span>
                      <div className="flex-1 h-3 border border-[var(--border-ink)] bg-[var(--bg-surface)]">
                        <svg width="100%" height="100%" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
                          <rect x="0" y="0" width={f.val} height="10" fill={f.fill} />
                        </svg>
                      </div>
                      <span className="w-7 text-right tabular-nums font-bold text-[var(--text-primary)]">
                        {f.val}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="text-xs text-[var(--text-secondary)] space-y-1 pt-1">
                  <p className="font-medium text-[var(--text-primary)]">
                    {zone.priorityTier}
                  </p>
                  <p className="leading-relaxed">{zone.prioritizationRationale}</p>
                  <p className="font-mono text-[11px] text-[var(--text-secondary)]">
                    Facilities: {zone.keyFacilities[0]}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
