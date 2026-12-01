export type NavSection =
  | 'command'
  | 'assessment'
  | 'intelligence'
  | 'map'
  | 'rescue'
  | 'exports';

export type DisasterType = 'Flood' | 'Landslide' | 'Earthquake' | 'Cyclone' | 'Fire';
export type ImageModality = 'Optical' | 'SAR' | 'UAV';

export type DataProvenance =
  | 'VERIFIED_EXTERNAL'
  | 'USER_OBSERVATION'
  | 'AI_ESTIMATE'
  | 'SIMULATED_DEMO';

export type AgentRunStatus = 'Idle' | 'Running' | 'Complete';

export interface AgentPipelineState {
  agent1: AgentRunStatus;
  agent2: AgentRunStatus;
  agent3: AgentRunStatus;
}

export interface CameraGpsMetadata {
  hasGps: boolean;
  latitude: string;
  longitude: string;
  altitudeMeters: string;
  pitchDegrees: string;
  rollDegrees: string;
  yawDegrees: string;
  focalLengthMm: string;
  sensorWidthMm: string;
  imageWidthPx: number;
  imageHeightPx: number;
  gcpCount: number;
  referenceDatumAvailable: boolean;
}

export interface Agent1VisionAssessment {
  visualSummary: string;
  severityEstimate: string;
  confidenceLevel: string;
  confidenceRationale: string;
  visibleWaterIndicators: {
    detected: boolean;
    extentDescription: string;
    estimatedCoveragePercent: number;
  };
  structuralDamageIndicators: {
    detected: boolean;
    findings: string[];
  };
  roadAndAccessObstructions: {
    detected: boolean;
    findings: string[];
  };
  detectedObjectsAndAssets: string[];
  affectedAreasSummary: string;
  triageAdvisory: string;
  limitationsNote: string;
}

export interface Agent2PhotogrammetryResult {
  coordinatesStatus: 'ESTIMATED_FROM_TELEMETRY' | 'INSUFFICIENT_TELEMETRY';
  estimatedLat: number | null;
  estimatedLon: number | null;
  gsdCmPerPixel: number | null;
  groundSwathWidthM: number | null;
  groundSwathHeightM: number | null;
  nadirOffsetEstimateM: number | null;
  positionalUncertaintyLabel: string;
  accuracyValidated: boolean;
  accuracyStatusBanner: string;
  explanation: string;
  inputsEvaluated: {
    hasGps: boolean;
    hasAltitude: boolean;
    hasCameraOptics: boolean;
    gcpCount: number;
    referenceDatumAvailable: boolean;
  };
}

export interface CorridorStudyZone {
  id: string;
  name: string;
  corridorSegment: string;
  lat: number;
  lng: number;
  elevationBandM: string;
  landUseProfile: string;
  keyFacilities: string[];
  baselineFactors: {
    hazardSeverity: number; // 0 - 100
    potentialExposure: number; // 0 - 100
    infrastructureVulnerability: number; // 0 - 100
    accessibilityConstraint: number; // 0 - 100 (higher = harder to access)
  };
  adjacentRoadIds: string[];
  hazardDescription: string;
  recommendedResponse: string;
  hospitalCapacityStatus: string;
  liveGaugeStatus: string;
  provenance: DataProvenance;
}

export interface ScoredZone extends CorridorStudyZone {
  computedScore: number;
  priorityTier: 'Priority 1 — Immediate' | 'Priority 2 — Urgent' | 'Priority 3 — Elevated' | 'Priority 4 — Monitor';
  accessibilityStatus: 'Accessible (Demo Graph)' | 'Partially Restricted (Demo)' | 'Cut Off / Blocked (Simulated)';
  factorBreakdown: {
    hazardWeighted: number;
    exposureWeighted: number;
    vulnerabilityWeighted: number;
    accessibilityWeighted: number;
    effectiveHazard: number;
    effectiveExposure: number;
    effectiveVulnerability: number;
    effectiveAccessibility: number;
    rainfallHazardBonus: number;
  };
  prioritizationRationale: string;
}

export interface RoadGraphNode {
  id: string;
  label: string;
  zoneId?: string;
  nodeType: 'depot' | 'corridor' | 'relief';
  lat: number;
  lng: number;
}

export interface RoadGraphEdge {
  id: string;
  from: string;
  to: string;
  roadName: string;
  distanceKm: number;
  isBridgeOrCauseway: boolean;
}

export interface DijkstraResult {
  reachable: boolean;
  pathNodeIds: string[];
  pathEdgeIds: string[];
  totalDistanceKm: number;
  blockedEdgesEncountered: number;
  steps: {
    fromLabel: string;
    toLabel: string;
    roadName: string;
    distanceKm: number;
  }[];
}

export interface WhatIfSimulationState {
  floodSeverityDelta: number; // -20 to +40
  vulnerabilityMultiplier: number; // 0.7 to 1.5
  blockedRoadIds: string[];
}

export interface ObservationRecord {
  id: string;
  timestamp: string;
  locationName: string;
  disasterType: DisasterType;
  imageModality: ImageModality;
  imageLabel: string;
  imageDataUrl: string;
  observationNotes: string;
  provenance: DataProvenance;
  isDemonstrationFallback: boolean;
  fallbackReason?: string;
  modelUsed?: string;
  agent1: Agent1VisionAssessment;
  agent2: Agent2PhotogrammetryResult;
}
