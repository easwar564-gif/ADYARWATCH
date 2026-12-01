import { z } from 'zod';
import { Agent1VisionAssessment, DataProvenance, DisasterType, ImageModality } from './disaster';

/**
 * Runtime Zod schema validating Agent 01 Gemini Vision structured assessment output.
 */
export const Agent1VisionAssessmentSchema = z.object({
  visualSummary: z.string().min(1),
  severityEstimate: z.string().min(1),
  confidenceLevel: z.string().min(1),
  confidenceRationale: z.string().min(1),
  visibleWaterIndicators: z.object({
    detected: z.boolean(),
    extentDescription: z.string().min(1),
    estimatedCoveragePercent: z.number().finite().min(0).max(100),
  }),
  structuralDamageIndicators: z.object({
    detected: z.boolean(),
    findings: z.array(z.string()),
  }),
  roadAndAccessObstructions: z.object({
    detected: z.boolean(),
    findings: z.array(z.string()),
  }),
  detectedObjectsAndAssets: z.array(z.string()),
  affectedAreasSummary: z.string().min(1),
  triageAdvisory: z.string().min(1),
  limitationsNote: z.string().min(1),
});

/**
 * Validates an unknown parsed JSON payload against the Agent 01 assessment contract.
 */
export function parseAgent1VisionAssessment(raw: unknown): Agent1VisionAssessment | null {
  const result = Agent1VisionAssessmentSchema.safeParse(raw);
  return result.success ? result.data : null;
}

export interface HealthResponse {
  status: 'operational';
  geminiConfigured: boolean;
  model: string | null;
  adkIntegrated: boolean;
  mode: 'DEMONSTRATION_MODE';
  timestamp: string;
}

export interface AssessSuccessResponse {
  geminiAvailable: true;
  isDemonstrationFallback: false;
  model: string;
  provenance: Extract<DataProvenance, 'AI_ESTIMATE'>;
  generatedAt: string;
  sanitizedInput: {
    disasterType: DisasterType;
    imageType: ImageModality;
    locationName: string;
    observationNotes: string;
  };
  assessment: Agent1VisionAssessment;
}

export interface AssessFallbackResponse {
  geminiAvailable: false;
  isDemonstrationFallback: true;
  provenance: Extract<DataProvenance, 'SIMULATED_DEMO'>;
  reason: 'API_KEY_NOT_CONFIGURED';
  notice: string;
  generatedAt: string;
  sanitizedInput: {
    disasterType: string;
    imageType: string;
    locationName: string;
    observationNotes: string;
  };
  assessment: Agent1VisionAssessment;
}

export interface AssessErrorResponse {
  geminiAvailable: false;
  reason?: string;
  error: string;
}

export type AssessApiResponse =
  | AssessSuccessResponse
  | AssessFallbackResponse
  | AssessErrorResponse;

export interface LiveConditionsResponse {
  provenance: Extract<DataProvenance, 'VERIFIED_EXTERNAL'>;
  available: boolean;
  status: 'LIVE' | 'PARTIAL' | 'DATA_UNAVAILABLE';
  source: string;
  coordinates: { lat: number; lon: number };
  fetchedAt: string;
  cacheHit: boolean;
  precipitationMm: number | null;
  rainMm: number | null;
  weatherCode: number | null;
  riverDischargeM3s: number | null;
  notice: string;
}
