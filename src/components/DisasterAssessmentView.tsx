import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  ScanSearch,
  AlertCircle,
  CheckCircle2,
  Camera,
  MapPin,
  Droplets,
  Building2,
  TrafficCone,
  Info,
} from 'lucide-react';
import {
  CameraGpsMetadata,
  DisasterType,
  ImageModality,
  NavSection,
  ObservationRecord,
} from '../types/disaster';
import {
  SAMPLE_IMAGERY_PRESETS,
  STUDY_LOCATIONS,
  buildDemonstrationFallbackAssessment,
  computeAgent2Photogrammetry,
} from '../data/adyarCorridorData';
import {
  KolamEmptyIllustration,
  ProvenanceTag,
  SheetCornerMarks,
} from './AtlasMotifs';

interface DisasterAssessmentViewProps {
  latestObservation: ObservationRecord | null;
  onAssessmentStart?: () => void;
  onAssessmentComplete: (record: ObservationRecord) => void;
  onNavigate: (section: NavSection) => void;
}

const DISASTER_TYPES: DisasterType[] = [
  'Flood',
  'Landslide',
  'Earthquake',
  'Cyclone',
  'Fire',
];

const IMAGE_MODALITIES: ImageModality[] = ['Optical', 'SAR', 'UAV'];

export const DisasterAssessmentView: React.FC<DisasterAssessmentViewProps> = ({
  latestObservation,
  onAssessmentStart,
  onAssessmentComplete,
  onNavigate,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [disasterType, setDisasterType] = useState<DisasterType>('Flood');
  const [imageModality, setImageModality] = useState<ImageModality>('UAV');
  const [locationName, setLocationName] = useState<string>('Manapakkam');
  const [observationNotes, setObservationNotes] = useState<string>('');
  const [imageDataUrl, setImageDataUrl] = useState<string>('');
  const [imageLabel, setImageLabel] = useState<string>('');
  const [imageMimeType, setImageMimeType] = useState<string>('image/jpeg');

  const [metadata, setMetadata] = useState<CameraGpsMetadata>({
    hasGps: false,
    latitude: '',
    longitude: '',
    altitudeMeters: '',
    pitchDegrees: '0',
    rollDegrees: '0',
    yawDegrees: '0',
    focalLengthMm: '8.8',
    sensorWidthMm: '13.2',
    imageWidthPx: 1920,
    imageHeightPx: 1080,
    gcpCount: 0,
    referenceDatumAvailable: false,
  });

  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const measureImageDimensions = (dataUrl: string) => {
    const img = new Image();
    img.onload = () => {
      setMetadata((prev) => ({
        ...prev,
        imageWidthPx: img.naturalWidth || 1920,
        imageHeightPx: img.naturalHeight || 1080,
      }));
    };
    img.src = dataUrl;
  };

  const handleFileChange = (file: File | null) => {
    if (!file) return;
    setErrorMsg(null);
    setSuccessMsg(null);

    if (
      !['image/png', 'image/jpeg', 'image/webp'].includes(
        file.type.toLowerCase()
      )
    ) {
      setErrorMsg('Please select a valid JPEG, PNG, or WebP image file.');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('Image exceeds 10 MB limit. Please upload a smaller image.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (result) {
        setImageDataUrl(result);
        setImageLabel(file.name);
        setImageMimeType(file.type || 'image/jpeg');
        measureImageDimensions(result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleLoadSamplePreset = async (presetId: string) => {
    const preset = SAMPLE_IMAGERY_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;

    setErrorMsg(null);
    setSuccessMsg(null);
    setDisasterType(preset.disasterType);
    setImageModality(preset.imageModality);
    setLocationName(preset.locationName);
    setObservationNotes(preset.defaultNotes);
    setImageLabel(preset.label);
    setImageMimeType('image/jpeg');

    try {
      const res = await fetch(preset.imageUrl);
      const blob = await res.blob();
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = typeof reader.result === 'string' ? reader.result : '';
        if (dataUrl) {
          setImageDataUrl(dataUrl);
          measureImageDimensions(dataUrl);
        }
      };
      reader.readAsDataURL(blob);
    } catch {
      setImageDataUrl(preset.imageUrl);
    }

    setMetadata((prev) => ({
      ...prev,
      ...preset.suggestedMeta,
    }));
  };

  const handleAnalyseDisaster = async () => {
    if (!imageDataUrl) {
      setErrorMsg(
        'Upload an image or load one of the sample corridor frames first.'
      );
      return;
    }

    setIsAnalyzing(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    onAssessmentStart?.();

    const sanitizedLocation = locationName.replace(/[<>]/g, '').trim().slice(0, 100);
    const sanitizedNotes = observationNotes.replace(/[<>]/g, '').trim().slice(0, 500);
    const agent2 = computeAgent2Photogrammetry(metadata);

    try {
      const response = await fetch('/api/assess', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: imageDataUrl,
          mimeType: imageMimeType,
          disasterType,
          imageType: imageModality,
          locationName: sanitizedLocation,
          observationNotes: sanitizedNotes,
        }),
      });

      const payload = await response.json();

      if (response.ok && payload.geminiAvailable && payload.assessment) {
        const record: ObservationRecord = {
          id: `obs-${Date.now()}`,
          timestamp: payload.generatedAt || new Date().toISOString(),
          locationName,
          disasterType,
          imageModality,
          imageLabel: imageLabel || 'Uploaded imagery',
          imageDataUrl,
          observationNotes,
          provenance: 'AI_ESTIMATE',
          isDemonstrationFallback: false,
          modelUsed: payload.model,
          agent1: payload.assessment,
          agent2,
        };
        onAssessmentComplete(record);
        setSuccessMsg(
          'Gemini Vision assessment recorded. Review structured estimates below or proceed to Step 03 AI Intelligence.'
        );
      } else if (response.status >= 400 && response.status < 500) {
        setErrorMsg(
          payload.error || 'Upload validation failed. Check file format and size (max 10 MB).'
        );
      } else {
        const reason =
          payload.notice ||
          payload.error ||
          'Gemini AI service was unavailable for this request.';
        const fallbackAgent1 =
          payload.assessment ||
          buildDemonstrationFallbackAssessment(
            disasterType,
            imageModality,
            sanitizedLocation
          );
        const record: ObservationRecord = {
          id: `obs-${Date.now()}`,
          timestamp: payload.generatedAt || new Date().toISOString(),
          locationName: sanitizedLocation,
          disasterType,
          imageModality,
          imageLabel: imageLabel || 'Uploaded imagery',
          imageDataUrl,
          observationNotes: sanitizedNotes,
          provenance: 'SIMULATED_DEMO',
          isDemonstrationFallback: true,
          fallbackReason: reason,
          agent1: fallbackAgent1,
          agent2,
        };
        onAssessmentComplete(record);
        setErrorMsg(
          `Live Gemini analysis unavailable (${reason}). Displaying a clearly labeled DEMONSTRATION ANALYSIS sample — these sample findings did NOT come from analyzing your uploaded image.`
        );
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Network error';
      const fallbackAgent1 = buildDemonstrationFallbackAssessment(
        disasterType,
        imageModality,
        locationName
      );
      const record: ObservationRecord = {
        id: `obs-${Date.now()}`,
        timestamp: new Date().toISOString(),
        locationName,
        disasterType,
        imageModality,
        imageLabel: imageLabel || 'Uploaded imagery',
        imageDataUrl,
        observationNotes,
        provenance: 'SIMULATED_DEMO',
        isDemonstrationFallback: true,
        fallbackReason: msg,
        agent1: fallbackAgent1,
        agent2,
      };
      onAssessmentComplete(record);
      setErrorMsg(
        `Unable to reach assessment server (${msg}). Displaying clearly labeled DEMONSTRATION ANALYSIS sample.`
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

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
      <section className="atlas-card-deep p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs font-bold uppercase tracking-wider text-[var(--text-primary)]">
            Sample Corridor Reconnaissance Frames (Simulated Presets)
          </span>
          <span className="font-mono text-[10px] uppercase text-[var(--text-secondary)]">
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
              <p className="font-display text-xs font-bold truncate">
                {preset.label}
              </p>
              <p className="font-mono text-[10px] uppercase opacity-80 mt-1">
                {preset.locationName} · {preset.disasterType} · {preset.imageModality}
              </p>
            </button>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Intake Sheet */}
        <section className="xl:col-span-5 atlas-card p-5 space-y-5">
          <SheetCornerMarks sheetLabel="FIELD INTAKE · SURVEY FORM" />

          <div className="space-y-2">
            <label className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-primary)]">
              Satellite / Drone Image File
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
              className="hidden"
            />
            {!imageDataUrl ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full h-48 border-2 border-dashed border-[var(--border-ink)] bg-[var(--bg-surface-deep)] hover:bg-[var(--sand)]/45 transition-colors flex flex-col items-center justify-center gap-2 p-4 cursor-pointer"
              >
                <UploadCloud className="w-8 h-8 text-[var(--monsoon-indigo)]" strokeWidth={1.6} />
                <span className="font-display text-sm font-bold text-[var(--text-primary)]">
                  Click to upload satellite or UAV imagery
                </span>
                <span className="font-mono text-[10px] uppercase text-[var(--text-secondary)]">
                  PNG, JPEG, WebP · Max 10 MB
                </span>
              </button>
            ) : (
              <div className="border-2 border-[var(--border-ink)] bg-[var(--bg-surface-deep)]">
                <img
                  src={imageDataUrl}
                  alt={
                    imageLabel
                      ? `Uploaded disaster imagery preview: ${imageLabel}`
                      : 'Uploaded disaster imagery preview'
                  }
                  referrerPolicy="no-referrer"
                  className="w-full h-52 object-cover border-b-2 border-[var(--border-ink)]"
                />
                <div className="p-2.5 flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-[11px] truncate text-[var(--text-primary)]">
                    {imageLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="font-mono text-[11px] font-bold uppercase text-[var(--monsoon-indigo)] underline cursor-pointer shrink-0"
                  >
                    Replace
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Disaster Type */}
          <div className="space-y-2">
            <label
              id="disaster-type-label"
              className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-primary)]"
            >
              Disaster Type
            </label>
            <div
              role="radiogroup"
              aria-labelledby="disaster-type-label"
              className="flex flex-wrap gap-1.5"
            >
              {DISASTER_TYPES.map((dt, idx) => (
                <button
                  key={dt}
                  type="button"
                  role="radio"
                  aria-checked={disasterType === dt}
                  onClick={() => setDisasterType(dt)}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                      e.preventDefault();
                      setDisasterType(DISASTER_TYPES[(idx + 1) % DISASTER_TYPES.length]);
                    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                      e.preventDefault();
                      setDisasterType(
                        DISASTER_TYPES[(idx - 1 + DISASTER_TYPES.length) % DISASTER_TYPES.length]
                      );
                    }
                  }}
                  className={`px-3 py-1.5 border-2 border-[var(--border-ink)] font-mono text-xs uppercase cursor-pointer whitespace-nowrap ${
                    disasterType === dt
                      ? 'bg-[var(--monsoon-indigo)] text-[var(--brand-contrast)] font-bold'
                      : 'bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-deep)]'
                  }`}
                >
                  {dt}
                </button>
              ))}
            </div>
          </div>

          {/* Image Modality */}
          <div className="space-y-2">
            <label
              id="modality-label"
              className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-primary)]"
            >
              Imagery Modality
            </label>
            <div
              role="radiogroup"
              aria-labelledby="modality-label"
              className="grid grid-cols-3 gap-2"
            >
              {IMAGE_MODALITIES.map((mod, idx) => (
                <button
                  key={mod}
                  type="button"
                  role="radio"
                  aria-checked={imageModality === mod}
                  onClick={() => setImageModality(mod)}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                      e.preventDefault();
                      setImageModality(IMAGE_MODALITIES[(idx + 1) % IMAGE_MODALITIES.length]);
                    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                      e.preventDefault();
                      setImageModality(
                        IMAGE_MODALITIES[(idx - 1 + IMAGE_MODALITIES.length) % IMAGE_MODALITIES.length]
                      );
                    }
                  }}
                  className={`px-3 py-2 border-2 border-[var(--border-ink)] font-mono text-xs uppercase cursor-pointer ${
                    imageModality === mod
                      ? 'bg-[var(--verdigris)] text-[#FAF5EB] font-bold'
                      : 'bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-deep)]'
                  }`}
                >
                  {mod}
                </button>
              ))}
            </div>
          </div>

          {/* Location & Observation Notes */}
          <div className="space-y-3">
            <div>
              <label
                htmlFor="corridor-location-select"
                className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-primary)] mb-1"
              >
                Study Location / Corridor Tag
              </label>
              <select
                id="corridor-location-select"
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                className="w-full border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)]"
              >
                {STUDY_LOCATIONS.map((loc) => (
                  <option key={loc.id} value={loc.name}>
                    {loc.name} — {loc.corridorSegment}
                  </option>
                ))}
                <option value="Custom Chennai Corridor Zone">
                  Custom Chennai Corridor Zone
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="observation-notes"
                className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-primary)] mb-1"
              >
                Observation Details
              </label>
              <textarea
                id="observation-notes"
                rows={3}
                maxLength={500}
                value={observationNotes}
                onChange={(e) => setObservationNotes(e.target.value)}
                placeholder="Note visible landmarks, roads, water margins, or capture context..."
                className="w-full border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]"
              />
            </div>
          </div>

          {/* Optional Camera / GPS Metadata for Agent 2 */}
          <div className="pt-3 border-t-2 border-[var(--border-ink)]/25 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-bold uppercase text-[var(--text-primary)] inline-flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-[var(--verdigris)]" />
                Camera &amp; GPS Telemetry (Optional)
              </span>
              <label className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase cursor-pointer">
                <input
                  type="checkbox"
                  checked={metadata.hasGps}
                  onChange={(e) =>
                    setMetadata((prev) => ({
                      ...prev,
                      hasGps: e.target.checked,
                    }))
                  }
                />
                GPS Present
              </label>
            </div>

            {metadata.hasGps && (
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Lat (e.g. 13.0124)"
                  value={metadata.latitude}
                  onChange={(e) =>
                    setMetadata((p) => ({ ...p, latitude: e.target.value }))
                  }
                  className="border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-mono"
                />
                <input
                  type="text"
                  placeholder="Lon (e.g. 80.1758)"
                  value={metadata.longitude}
                  onChange={(e) =>
                    setMetadata((p) => ({ ...p, longitude: e.target.value }))
                  }
                  className="border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-mono"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-mono text-[10px] uppercase text-[var(--text-secondary)] mb-1">
                  Altitude AGL (m)
                </label>
                <input
                  type="number"
                  placeholder="120"
                  value={metadata.altitudeMeters}
                  onChange={(e) =>
                    setMetadata((p) => ({
                      ...p,
                      altitudeMeters: e.target.value,
                    }))
                  }
                  className="w-full border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-mono"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-[var(--text-secondary)] mb-1">
                  Pitch / Tilt (deg)
                </label>
                <input
                  type="number"
                  placeholder="0"
                  value={metadata.pitchDegrees}
                  onChange={(e) =>
                    setMetadata((p) => ({ ...p, pitchDegrees: e.target.value }))
                  }
                  className="w-full border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-mono"
                />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAnalyseDisaster}
            disabled={isAnalyzing}
            className="atlas-btn-primary w-full py-3.5 px-5 text-sm font-mono uppercase tracking-[0.1em] flex items-center justify-center gap-2.5 cursor-pointer"
          >
            <ScanSearch className="w-5 h-5" strokeWidth={2} />
            <span>{isAnalyzing ? 'ANALYSING IMAGERY...' : 'ANALYSE DISASTER'}</span>
          </button>
        </section>

        {/* Right: Structured Assessment Slip */}
        <section className="xl:col-span-7 space-y-4">
          {/* Stamped Paper Notification Slips with aria-live */}
          {errorMsg && (
            <div
              role="alert"
              aria-live="assertive"
              className="atlas-card p-4 bg-[var(--bg-surface)] border-[var(--vermilion)] flex items-start gap-3 text-xs"
            >
              <AlertCircle className="w-5 h-5 text-[var(--vermilion)] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-mono font-bold uppercase text-[var(--vermilion)]">
                  STAMPED NOTICE · DEMONSTRATION ANALYSIS FALLBACK ACTIVE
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
              <CheckCircle2 className="w-5 h-5 text-[var(--verdigris)] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <p className="font-mono font-bold uppercase text-[var(--verdigris)]">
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
                        latestObservation.isDemonstrationFallback
                          ? 'SIMULATED_DEMO'
                          : 'AI_ESTIMATE'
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
                  <div className="font-mono text-[10px] uppercase text-[var(--text-secondary)]">
                    Severity Estimate
                  </div>
                  <div className="font-display font-bold text-lg text-[var(--vermilion)]">
                    {latestObservation.agent1.severityEstimate}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <ProvenanceTag provenance="USER_OBSERVATION" labelOverride="ACTUAL UPLOADED IMAGE" />
                  <div className="border-2 border-[var(--border-ink)] overflow-hidden mt-1.5">
                    <img
                      src={latestObservation.imageDataUrl}
                      alt={`Assessed disaster imagery for ${latestObservation.locationName}: ${latestObservation.imageLabel}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-44 object-cover"
                    />
                  </div>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <span className="font-mono text-[10px] font-bold uppercase text-[var(--text-secondary)]">
                      Visual Summary
                    </span>
                    <p className="text-[var(--text-primary)] leading-relaxed mt-1">
                      {latestObservation.agent1.visualSummary}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-[var(--border-ink)]/25">
                    <span className="font-mono text-[10px] font-bold uppercase text-[var(--text-secondary)]">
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
                  <div className="font-mono text-[11px] font-bold uppercase text-[var(--verdigris)] flex items-center gap-1.5">
                    <Droplets className="w-3.5 h-3.5" />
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
                  <div className="font-mono text-[11px] font-bold uppercase text-[var(--clay)] flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5" />
                    <span>Structures</span>
                  </div>
                  <ul className="space-y-1 text-[var(--text-primary)]">
                    {latestObservation.agent1.structuralDamageIndicators.findings.map(
                      (f, idx) => (
                        <li key={idx} className="leading-relaxed">
                          • {f}
                        </li>
                      )
                    )}
                  </ul>
                </div>

                <div className="atlas-card-flat bg-[var(--bg-surface-deep)] p-3.5 space-y-1.5">
                  <div className="font-mono text-[11px] font-bold uppercase text-[var(--vermilion)] flex items-center gap-1.5">
                    <TrafficCone className="w-3.5 h-3.5" />
                    <span>Roads &amp; Access</span>
                  </div>
                  <ul className="space-y-1 text-[var(--text-primary)]">
                    {latestObservation.agent1.roadAndAccessObstructions.findings.map(
                      (f, idx) => (
                        <li key={idx} className="leading-relaxed">
                          • {f}
                        </li>
                      )
                    )}
                  </ul>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[var(--border-ink)]/25 text-xs">
                <div className="space-y-1">
                  <span className="font-mono text-[10px] font-bold uppercase text-[var(--text-secondary)]">
                    Detected Objects &amp; Assets
                  </span>
                  <p className="text-[var(--text-primary)] leading-relaxed">
                    {latestObservation.agent1.detectedObjectsAndAssets.join(' · ')}
                  </p>
                </div>

                <div className="space-y-1">
                  <span className="font-mono text-[10px] font-bold uppercase text-[var(--text-secondary)] flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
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
                  <Info className="w-3.5 h-3.5 text-[var(--monsoon-indigo)]" />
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
      </div>
    </div>
  );
};
