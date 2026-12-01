import { useCallback, useState } from 'react';
import {
  CameraGpsMetadata,
  DisasterType,
  ImageModality,
  ObservationRecord,
} from '../types/disaster';
import { AssessApiResponse } from '../types/api';
import {
  SAMPLE_IMAGERY_PRESETS,
  buildDemonstrationFallbackAssessment,
  computeAgent2Photogrammetry,
} from '../data/adyarCorridorData';

export const MAX_IMAGE_UPLOAD_BYTES = 10 * 1024 * 1024;
export const ALLOWED_CLIENT_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
const DEFAULT_IMAGE_WIDTH_PX = 1920;
const DEFAULT_IMAGE_HEIGHT_PX = 1080;
const MAX_LOCATION_CHARS = 100;
const MAX_NOTES_CHARS = 500;

export type AssessmentErrorKind = 'validation' | 'fallback' | null;

interface UseAssessmentOptions {
  onAssessmentStart?: () => void;
  onAssessmentComplete: (record: ObservationRecord) => void;
}

/**
 * Encapsulates disaster imagery intake state, client-side validation, sample preset loading,
 * and server `/api/assess` submission with safe fallback handling.
 */
export function useAssessment({
  onAssessmentStart,
  onAssessmentComplete,
}: UseAssessmentOptions) {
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
    imageWidthPx: DEFAULT_IMAGE_WIDTH_PX,
    imageHeightPx: DEFAULT_IMAGE_HEIGHT_PX,
    gcpCount: 0,
    referenceDatumAvailable: false,
  });

  const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorKind, setErrorKind] = useState<AssessmentErrorKind>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const measureImageDimensions = useCallback((dataUrl: string) => {
    const img = new Image();
    img.onload = () => {
      setMetadata((prev) => ({
        ...prev,
        imageWidthPx: img.naturalWidth || DEFAULT_IMAGE_WIDTH_PX,
        imageHeightPx: img.naturalHeight || DEFAULT_IMAGE_HEIGHT_PX,
      }));
    };
    img.src = dataUrl;
  }, []);

  const handleFileChange = useCallback(
    (file: File | null) => {
      if (!file) return;
      setErrorMsg(null);
      setErrorKind(null);
      setSuccessMsg(null);

      if (!ALLOWED_CLIENT_MIME_TYPES.includes(file.type.toLowerCase())) {
        setErrorKind('validation');
        setErrorMsg('Please select a valid JPEG, PNG, or WebP image file.');
        return;
      }

      if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
        setErrorKind('validation');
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
    },
    [measureImageDimensions]
  );

  const handleLoadSamplePreset = useCallback(
    async (presetId: string) => {
      const preset = SAMPLE_IMAGERY_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;

      setErrorMsg(null);
      setErrorKind(null);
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
    },
    [measureImageDimensions]
  );

  const handleAnalyseDisaster = useCallback(async () => {
    if (!imageDataUrl) {
      setErrorKind('validation');
      setErrorMsg('Upload an image or load one of the sample corridor frames first.');
      return;
    }

    setIsAnalyzing(true);
    setErrorMsg(null);
    setErrorKind(null);
    setSuccessMsg(null);
    onAssessmentStart?.();

    const sanitizedLocation = locationName.replace(/[<>]/g, '').trim().slice(0, MAX_LOCATION_CHARS);
    const sanitizedNotes = observationNotes.replace(/[<>]/g, '').trim().slice(0, MAX_NOTES_CHARS);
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

      const payload = (await response.json()) as AssessApiResponse;

      if (response.ok && payload.geminiAvailable && 'assessment' in payload) {
        const record: ObservationRecord = {
          id: `obs-${Date.now()}`,
          timestamp: payload.generatedAt || new Date().toISOString(),
          locationName: sanitizedLocation,
          disasterType,
          imageModality,
          imageLabel: imageLabel || 'Uploaded imagery',
          imageDataUrl,
          observationNotes: sanitizedNotes,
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
        setErrorKind('validation');
        setErrorMsg(
          ('error' in payload && payload.error) ||
            'Upload validation failed. Check file format and size (max 10 MB).'
        );
      } else {
        const reason =
          ('notice' in payload && payload.notice) ||
          ('error' in payload && payload.error) ||
          'Gemini AI service was unavailable for this request.';
        const fallbackAgent1 =
          ('assessment' in payload && payload.assessment) ||
          buildDemonstrationFallbackAssessment(disasterType, imageModality, sanitizedLocation);
        const record: ObservationRecord = {
          id: `obs-${Date.now()}`,
          timestamp:
            ('generatedAt' in payload && payload.generatedAt) || new Date().toISOString(),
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
        setErrorKind('fallback');
        setErrorMsg(
          `Live Gemini analysis unavailable (${reason}). Displaying a clearly labeled DEMONSTRATION ANALYSIS sample — these sample findings did NOT come from analyzing your uploaded image.`
        );
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Network error';
      const fallbackAgent1 = buildDemonstrationFallbackAssessment(
        disasterType,
        imageModality,
        sanitizedLocation
      );
      const record: ObservationRecord = {
        id: `obs-${Date.now()}`,
        timestamp: new Date().toISOString(),
        locationName: sanitizedLocation,
        disasterType,
        imageModality,
        imageLabel: imageLabel || 'Uploaded imagery',
        imageDataUrl,
        observationNotes: sanitizedNotes,
        provenance: 'SIMULATED_DEMO',
        isDemonstrationFallback: true,
        fallbackReason: msg,
        agent1: fallbackAgent1,
        agent2,
      };
      onAssessmentComplete(record);
      setErrorKind('fallback');
      setErrorMsg(
        `Unable to reach assessment server (${msg}). Displaying clearly labeled DEMONSTRATION ANALYSIS sample.`
      );
    } finally {
      setIsAnalyzing(false);
    }
  }, [
    disasterType,
    imageDataUrl,
    imageLabel,
    imageMimeType,
    imageModality,
    locationName,
    metadata,
    observationNotes,
    onAssessmentComplete,
    onAssessmentStart,
  ]);

  return {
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
  };
}
