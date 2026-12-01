import React from 'react';
import { ScanSearch } from 'lucide-react';
import { NavSection, ObservationRecord } from '../types/disaster';
import { SAMPLE_IMAGERY_PRESETS } from '../data/adyarCorridorData';
import { useAssessment } from '../hooks/useAssessment';
import { SheetCornerMarks } from './AtlasMotifs';
import { ImageUploader } from './assessment/ImageUploader';
import { MetadataForm } from './assessment/MetadataForm';
import { AssessmentResult } from './assessment/AssessmentResult';

interface DisasterAssessmentViewProps {
  latestObservation: ObservationRecord | null;
  onAssessmentStart?: () => void;
  onAssessmentComplete: (record: ObservationRecord) => void;
  onNavigate: (section: NavSection) => void;
}

export const DisasterAssessmentView: React.FC<DisasterAssessmentViewProps> = ({
  latestObservation,
  onAssessmentStart,
  onAssessmentComplete,
  onNavigate,
}) => {
  const {
    disasterType,
    setDisasterType,
    imageModality,
    setImageModality,
    locationName,
    setLocationName,
    observationNotes,
    setObservationNotes,
    imageDataUrl,
    imageLabel,
    metadata,
    setMetadata,
    isAnalyzing,
    errorMsg,
    errorKind,
    successMsg,
    handleFileChange,
    handleLoadSamplePreset,
    handleAnalyseDisaster,
  } = useAssessment({ onAssessmentStart, onAssessmentComplete });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--monsoon-indigo)] font-bold">
            STATIONS 01 &amp; 02 · IMAGERY INTAKE &amp; VISION TRIAGE
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-[var(--text-primary)] mt-1">
            Disaster Imagery Upload &amp; Assessment
          </h1>
        </div>

        {latestObservation && (
          <button
            type="button"
            onClick={() => onNavigate('intelligence')}
            className="atlas-btn-indigo px-4 py-2 text-xs font-mono uppercase tracking-wider cursor-pointer whitespace-nowrap"
          >
            Station 03 · Review AI Modules &rarr;
          </button>
        )}
      </div>

      {/* Quick Sample Demonstration Presets */}
      <section aria-label="Sample corridor presets" className="atlas-card-deep p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
            Sample Corridor Reconnaissance Frames (Simulated Presets)
          </span>
          <span className="font-mono text-[11px] uppercase text-[var(--text-secondary)]">
            Or upload your own satellite / UAV file below
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {SAMPLE_IMAGERY_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleLoadSamplePreset(preset.id)}
              className={`p-3 border-2 border-[var(--border-ink)] text-left transition-colors cursor-pointer ${
                imageLabel === preset.label
                  ? 'bg-[var(--turmeric)] text-[#1C1A17] shadow-[3px_3px_0_var(--shadow-ink)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--sand)]'
              }`}
            >
              <p className="font-display text-xs font-bold truncate">{preset.label}</p>
              <p className="font-mono text-[11px] opacity-85 mt-1">
                {preset.locationName} · {preset.disasterType} · {preset.imageModality}
              </p>
            </button>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section aria-label="Imagery upload form" className="xl:col-span-5 atlas-card p-5 space-y-5">
          <SheetCornerMarks sheetLabel="FIELD INTAKE · SURVEY FORM" />

          <ImageUploader
            imageDataUrl={imageDataUrl}
            imageLabel={imageLabel}
            onFileSelected={handleFileChange}
          />

          <MetadataForm
            disasterType={disasterType}
            onChangeDisasterType={setDisasterType}
            imageModality={imageModality}
            onChangeImageModality={setImageModality}
            locationName={locationName}
            onChangeLocationName={setLocationName}
            observationNotes={observationNotes}
            onChangeObservationNotes={setObservationNotes}
            metadata={metadata}
            onChangeMetadata={setMetadata}
          />

          <button
            type="button"
            onClick={handleAnalyseDisaster}
            disabled={isAnalyzing}
            aria-busy={isAnalyzing}
            className="atlas-btn-primary w-full py-3.5 px-5 text-sm font-mono uppercase tracking-[0.1em] flex items-center justify-center gap-2.5 cursor-pointer"
          >
            <ScanSearch className="w-5 h-5" strokeWidth={2} aria-hidden="true" />
            <span>{isAnalyzing ? 'ANALYSING IMAGERY...' : 'ANALYSE DISASTER'}</span>
          </button>
        </section>

        <AssessmentResult
          latestObservation={latestObservation}
          isAnalyzing={isAnalyzing}
          errorMsg={errorMsg}
          errorKind={errorKind}
          successMsg={successMsg}
        />
      </div>
    </div>
  );
};
