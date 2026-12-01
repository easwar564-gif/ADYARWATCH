import React from 'react';
import { Camera } from 'lucide-react';
import { CameraGpsMetadata, DisasterType, ImageModality } from '../../types/disaster';
import { STUDY_LOCATIONS } from '../../data/adyarCorridorData';

const DISASTER_TYPES: DisasterType[] = [
  'Flood',
  'Landslide',
  'Earthquake',
  'Cyclone',
  'Fire',
];

const IMAGE_MODALITIES: ImageModality[] = ['Optical', 'SAR', 'UAV'];

interface MetadataFormProps {
  disasterType: DisasterType;
  onChangeDisasterType: (val: DisasterType) => void;
  imageModality: ImageModality;
  onChangeImageModality: (val: ImageModality) => void;
  locationName: string;
  onChangeLocationName: (val: string) => void;
  observationNotes: string;
  onChangeObservationNotes: (val: string) => void;
  metadata: CameraGpsMetadata;
  onChangeMetadata: React.Dispatch<React.SetStateAction<CameraGpsMetadata>>;
}

export const MetadataForm: React.FC<MetadataFormProps> = ({
  disasterType,
  onChangeDisasterType,
  imageModality,
  onChangeImageModality,
  locationName,
  onChangeLocationName,
  observationNotes,
  onChangeObservationNotes,
  metadata,
  onChangeMetadata,
}) => (
  <>
    {/* Disaster Type */}
    <div className="space-y-2">
      <span
        id="disaster-type-label"
        className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-primary)]"
      >
        Disaster Type
      </span>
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
            onClick={() => onChangeDisasterType(dt)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                e.preventDefault();
                onChangeDisasterType(DISASTER_TYPES[(idx + 1) % DISASTER_TYPES.length]);
              } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                e.preventDefault();
                onChangeDisasterType(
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
      <span
        id="modality-label"
        className="block font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--text-primary)]"
      >
        Imagery Modality
      </span>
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
            onClick={() => onChangeImageModality(mod)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                e.preventDefault();
                onChangeImageModality(IMAGE_MODALITIES[(idx + 1) % IMAGE_MODALITIES.length]);
              } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                e.preventDefault();
                onChangeImageModality(
                  IMAGE_MODALITIES[(idx - 1 + IMAGE_MODALITIES.length) % IMAGE_MODALITIES.length]
                );
              }
            }}
            className={`px-3 py-2 border-2 border-[var(--border-ink)] font-mono text-xs uppercase cursor-pointer ${
              imageModality === mod
                ? 'bg-[#1B5E56] text-[#FAF5EB] font-bold'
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
          onChange={(e) => onChangeLocationName(e.target.value)}
          className="w-full border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)]"
        >
          {STUDY_LOCATIONS.map((loc) => (
            <option key={loc.id} value={loc.name}>
              {loc.name} — {loc.corridorSegment}
            </option>
          ))}
          <option value="Custom Chennai Corridor Zone">Custom Chennai Corridor Zone</option>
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
          onChange={(e) => onChangeObservationNotes(e.target.value)}
          placeholder="Note visible landmarks, roads, water margins, or capture context..."
          className="w-full border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]"
        />
      </div>
    </div>

    {/* Optional Camera / GPS Metadata for Agent 2 */}
    <div className="pt-3 border-t-2 border-[var(--border-ink)]/25 space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[11px] font-bold uppercase text-[var(--text-primary)] inline-flex items-center gap-1.5">
          <Camera className="w-3.5 h-3.5 text-[var(--safe-text)]" aria-hidden="true" />
          Camera &amp; GPS Telemetry (Optional)
        </span>
        <label
          htmlFor="assessment-has-gps"
          className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase cursor-pointer"
        >
          <input
            id="assessment-has-gps"
            type="checkbox"
            checked={metadata.hasGps}
            onChange={(e) =>
              onChangeMetadata((prev) => ({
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
          <div>
            <label
              htmlFor="assessment-gps-lat"
              className="block font-mono text-[11px] uppercase text-[var(--text-secondary)] mb-1"
            >
              Latitude
            </label>
            <input
              id="assessment-gps-lat"
              type="text"
              placeholder="e.g. 13.0124"
              value={metadata.latitude}
              onChange={(e) => onChangeMetadata((p) => ({ ...p, latitude: e.target.value }))}
              className="w-full border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-mono"
            />
          </div>
          <div>
            <label
              htmlFor="assessment-gps-lon"
              className="block font-mono text-[11px] uppercase text-[var(--text-secondary)] mb-1"
            >
              Longitude
            </label>
            <input
              id="assessment-gps-lon"
              type="text"
              placeholder="e.g. 80.1758"
              value={metadata.longitude}
              onChange={(e) => onChangeMetadata((p) => ({ ...p, longitude: e.target.value }))}
              className="w-full border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-mono"
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label
            htmlFor="assessment-altitude-m"
            className="block font-mono text-[11px] uppercase text-[var(--text-secondary)] mb-1"
          >
            Altitude AGL (m)
          </label>
          <input
            id="assessment-altitude-m"
            type="number"
            placeholder="120"
            value={metadata.altitudeMeters}
            onChange={(e) =>
              onChangeMetadata((p) => ({
                ...p,
                altitudeMeters: e.target.value,
              }))
            }
            className="w-full border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-mono"
          />
        </div>
        <div>
          <label
            htmlFor="assessment-pitch-deg"
            className="block font-mono text-[11px] uppercase text-[var(--text-secondary)] mb-1"
          >
            Pitch / Tilt (deg)
          </label>
          <input
            id="assessment-pitch-deg"
            type="number"
            placeholder="0"
            value={metadata.pitchDegrees}
            onChange={(e) => onChangeMetadata((p) => ({ ...p, pitchDegrees: e.target.value }))}
            className="w-full border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-2.5 py-1.5 text-xs font-mono"
          />
        </div>
      </div>
    </div>
  </>
);
