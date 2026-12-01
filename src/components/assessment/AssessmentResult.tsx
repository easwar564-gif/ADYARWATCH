import React from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Droplets,
  Info,
  MapPin,
  TrafficCone,
} from 'lucide-react';
import { ObservationRecord } from '../../types/disaster';
import { AssessmentErrorKind } from '../../hooks/useAssessment';
import { KolamEmptyIllustration, ProvenanceTag, SheetCornerMarks } from '../AtlasMotifs';

interface AssessmentResultProps {
  latestObservation: ObservationRecord | null;
  isAnalyzing: boolean;
  errorMsg: string | null;
  errorKind: AssessmentErrorKind;
  successMsg: string | null;
}

export const AssessmentResult: React.FC<AssessmentResultProps> = ({
  latestObservation,
  isAnalyzing,
  errorMsg,
  errorKind,
  successMsg,
}) => (
  <section className="xl:col-span-7 space-y-4" aria-label="Assessment findings">
    <div aria-live="polite" className="sr-only">
      {isAnalyzing ? 'Analysing submitted disaster imagery. Please wait.' : ''}
    </div>

    {errorMsg && (
      <div
        role="alert"
        aria-live="assertive"
        className="atlas-card p-4 bg-[var(--bg-surface)] border-[var(--vermilion)] flex items-start gap-3 text-xs"
      >
        <AlertCircle
          className="w-5 h-5 text-[var(--alert-text)] shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="space-y-1">
          <p className="font-mono font-bold uppercase text-[var(--alert-text)]">
            {errorKind === 'validation'
              ? 'INPUT VALIDATION ERROR · ACTION REQUIRED'
              : 'STAMPED NOTICE · DEMONSTRATION ANALYSIS FALLBACK ACTIVE'}
          </p>
          <p className="text-[var(--text-primary)] leading-relaxed">{errorMsg}</p>
        </div>
      </div>
    )}

    {successMsg && (
      <div
        role="status"
        aria-live="polite"
        className="atlas-card p-4 bg-[var(--bg-surface)] border-[var(--verdigris)] flex items-start gap-3 text-xs"
      >
        <CheckCircle2
          className="w-5 h-5 text-[var(--safe-text)] shrink-0 mt-0.5"
          aria-hidden="true"
        />
        <div className="space-y-1">
          <p className="font-mono font-bold uppercase text-[var(--safe-text)]">
            SURVEY RECORDED · GEMINI VISION ESTIMATE
          </p>
          <p className="text-[var(--text-primary)] leading-relaxed">{successMsg}</p>
        </div>
      </div>
    )}

    {!latestObservation ? (
      <div className="atlas-card p-6">
        <SheetCornerMarks sheetLabel="ASSESSMENT DOSSIER · STANDBY" />
        <KolamEmptyIllustration
          title="No Imagery Analysed Yet"
          description="Load one of the sample Adyar corridor frames or upload your own satellite/UAV image on the left, then press ANALYSE DISASTER to generate structured findings."
        />
      </div>
    ) : (
      <div className="atlas-card p-5 space-y-5">
        <SheetCornerMarks sheetLabel="STRUCTURED ASSESSMENT DOSSIER" />

        <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-[var(--border-ink)] pb-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <ProvenanceTag
                provenance={
                  latestObservation.isDemonstrationFallback ? 'SIMULATED_DEMO' : 'AI_ESTIMATE'
                }
                labelOverride={
                  latestObservation.isDemonstrationFallback
                    ? 'DEMONSTRATION SAMPLE (NOT FROM IMAGE)'
                    : 'AI-GENERATED ESTIMATE (GEMINI)'
                }
              />
              <span className="font-mono text-[11px] uppercase text-[var(--text-secondary)]">
                {latestObservation.locationName} · {latestObservation.disasterType} ·{' '}
                {latestObservation.imageModality}
              </span>
            </div>
            <h2 className="font-display text-2xl font-black text-[var(--text-primary)]">
              Visual Assessment Findings
            </h2>
          </div>

          <div className="text-right">
            <div className="font-mono text-[11px] uppercase text-[var(--text-secondary)]">
              Severity Estimate
            </div>
            <div className="font-display font-bold text-lg text-[var(--alert-text)]">
              {latestObservation.agent1.severityEstimate}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <ProvenanceTag
              provenance="USER_OBSERVATION"
              labelOverride="ACTUAL UPLOADED IMAGE"
            />
            <div className="border-2 border-[var(--border-ink)] overflow-hidden mt-1.5">
              <img
                src={latestObservation.imageDataUrl}
                alt={`Assessed disaster imagery for ${latestObservation.locationName}: ${latestObservation.imageLabel}`}
                width={1280}
                height={714}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="w-full h-44 object-cover"
              />
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <span className="font-mono text-[11px] font-bold uppercase text-[var(--text-secondary)]">
                Visual Summary
              </span>
              <p className="text-[var(--text-primary)] leading-relaxed mt-1">
                {latestObservation.agent1.visualSummary}
              </p>
            </div>
            <div className="pt-2 border-t border-[var(--border-ink)]/25">
              <span className="font-mono text-[11px] font-bold uppercase text-[var(--text-secondary)]">
                Model Confidence &amp; Basis
              </span>
              <p className="font-mono font-bold text-[var(--monsoon-indigo)] mt-0.5">
                {latestObservation.agent1.confidenceLevel}
              </p>
              <p className="text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                {latestObservation.agent1.confidenceRationale}
              </p>
            </div>
          </div>
        </div>

        {/* Structured Detections */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="atlas-card-flat bg-[var(--bg-surface-deep)] p-3.5 space-y-1.5">
            <div className="font-mono text-[11px] font-bold uppercase text-[var(--safe-text)] flex items-center gap-1.5">
              <Droplets className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Visible Water</span>
            </div>
            <p className="text-[var(--text-primary)] leading-relaxed">
              {latestObservation.agent1.visibleWaterIndicators.extentDescription}
            </p>
            <p className="font-mono text-[11px] font-bold text-[var(--text-secondary)]">
              Coverage est.:{' '}
              {latestObservation.agent1.visibleWaterIndicators.detected
                ? `${latestObservation.agent1.visibleWaterIndicators.estimatedCoveragePercent}%`
                : 'Not detected'}
            </p>
          </div>

          <div className="atlas-card-flat bg-[var(--bg-surface-deep)] p-3.5 space-y-1.5">
            <div className="font-mono text-[11px] font-bold uppercase text-[var(--clay-text)] flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Structures</span>
            </div>
            <ul className="space-y-1 text-[var(--text-primary)]">
              {latestObservation.agent1.structuralDamageIndicators.findings.map((f, idx) => (
                <li key={idx} className="leading-relaxed">
                  • {f}
                </li>
              ))}
            </ul>
          </div>

          <div className="atlas-card-flat bg-[var(--bg-surface-deep)] p-3.5 space-y-1.5">
            <div className="font-mono text-[11px] font-bold uppercase text-[var(--alert-text)] flex items-center gap-1.5">
              <TrafficCone className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Roads &amp; Access</span>
            </div>
            <ul className="space-y-1 text-[var(--text-primary)]">
              {latestObservation.agent1.roadAndAccessObstructions.findings.map((f, idx) => (
                <li key={idx} className="leading-relaxed">
                  • {f}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[var(--border-ink)]/25 text-xs">
          <div className="space-y-1">
            <span className="font-mono text-[11px] font-bold uppercase text-[var(--text-secondary)]">
              Detected Objects &amp; Assets
            </span>
            <p className="text-[var(--text-primary)] leading-relaxed">
              {latestObservation.agent1.detectedObjectsAndAssets.join(' · ')}
            </p>
          </div>

          <div className="space-y-1">
            <span className="font-mono text-[11px] font-bold uppercase text-[var(--text-secondary)] flex items-center gap-1">
              <MapPin className="w-3 h-3" aria-hidden="true" />
              Pixel-to-GPS Integrity Guardrail
            </span>
            <p className="text-[var(--text-primary)] leading-relaxed">
              {latestObservation.agent2.coordinatesStatus === 'ESTIMATED_FROM_TELEMETRY'
                ? `Telemetry provided (${latestObservation.agent2.estimatedLat?.toFixed(5)}, ${latestObservation.agent2.estimatedLon?.toFixed(5)}). ${latestObservation.agent2.accuracyStatusBanner}.`
                : 'No GPS metadata supplied. Exact coordinates are never invented from image pixels.'}
            </p>
          </div>
        </div>

        <div className="atlas-card-flat bg-[var(--sand)]/40 p-3.5 text-xs space-y-1">
          <div className="font-mono text-[11px] font-bold uppercase text-[var(--text-primary)] flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-[var(--monsoon-indigo)]" aria-hidden="true" />
            <span>Advisory &amp; Verification Caveat</span>
          </div>
          <p className="text-[var(--text-primary)]">
            <strong>Field Verification:</strong> {latestObservation.agent1.triageAdvisory}
          </p>
          <p className="text-[var(--text-secondary)]">
            <strong>Limitation:</strong> {latestObservation.agent1.limitationsNote}
          </p>
        </div>
      </div>
    )}
  </section>
);
