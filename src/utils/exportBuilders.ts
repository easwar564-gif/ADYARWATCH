import {
  ObservationRecord,
  ScoredZone,
  WhatIfSimulationState,
} from '../types/disaster';
import {
  ADYAR_RIVER_POLYLINE,
  SIMULATED_RISK_POLYGONS,
} from '../data/adyarCorridorData';

function csvEscape(val: string | number | boolean): string {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/**
 * Serializes scored corridor zones, session observations, and disclaimers as pretty JSON.
 */
export function buildJsonExportPayload(
  scoredZones: ScoredZone[],
  observations: ObservationRecord[],
  simulation: WhatIfSimulationState,
  exportedAt: string = new Date().toISOString()
): string {
  return JSON.stringify(
    {
      system: 'ADYARWATCH — Monsoon Atlas Disaster Command Centre',
      corridor: 'Adyar River Flood Corridor, Chennai, Tamil Nadu, India',
      exportedAt,
      provenance: 'MIXED_PROVENANCE_SEE_RECORDS',
      disclaimers: [
        'DEMONSTRATION PROTOTYPE: Corridor risk zones, road graphs, and baseline metrics are simulated demonstration data unless connected to verified external telemetry.',
        'AI-generated image assessments represent visual model estimates and require field confirmation.',
        'Exact GPS coordinates are never fabricated from image pixels alone.',
      ],
      dataProvenanceSummary: {
        verifiedExternalFeedsConnected: false,
        userUploadedObservationsCount: observations.length,
        aiEstimatesCount: observations.filter((o) => !o.isDemonstrationFallback).length,
        simulatedDemonstrationZonesCount: scoredZones.length,
      },
      whatIfSimulationParameters: simulation,
      spatialTriageScores: scoredZones.map((z) => ({
        id: z.id,
        name: z.name,
        coordinatesRef: { lat: z.lat, lng: z.lng },
        computedScore: z.computedScore,
        priorityTier: z.priorityTier,
        accessibilityStatus: z.accessibilityStatus,
        factorBreakdown: z.factorBreakdown,
        prioritizationRationale: z.prioritizationRationale,
        recommendedResponse: z.recommendedResponse,
        provenance: z.provenance,
      })),
      imageryObservations: observations.map((o) => ({
        id: o.id,
        timestamp: o.timestamp,
        locationName: o.locationName,
        disasterType: o.disasterType,
        imageModality: o.imageModality,
        imageLabel: o.imageLabel,
        observationNotes: o.observationNotes,
        provenance: o.provenance,
        isDemonstrationFallback: o.isDemonstrationFallback,
        agent1VisionAssessment: o.agent1,
        agent2Photogrammetry: o.agent2,
      })),
    },
    null,
    2
  );
}

/**
 * Serializes corridor triage scores and observations as an RFC-4180 compatible CSV string.
 */
export function buildCsvExportPayload(
  scoredZones: ScoredZone[],
  observations: ObservationRecord[],
  exportedAt: string = new Date().toISOString()
): string {
  const header = [
    'RecordType',
    'NameOrLocation',
    'Timestamp',
    'DisasterOrTier',
    'ComputedRiskScore',
    'AccessibilityOrConfidence',
    'Provenance',
    'SimulationDisclaimer',
    'SummaryOrRationale',
  ].join(',');

  const zoneRows = scoredZones.map((z) =>
    [
      'CORRIDOR_ZONE_TRIAGE',
      z.name,
      exportedAt,
      z.priorityTier,
      z.computedScore,
      z.accessibilityStatus,
      z.provenance,
      'SIMULATED DEMONSTRATION DATA — NOT LIVE TELEMETRY',
      z.prioritizationRationale,
    ]
      .map(csvEscape)
      .join(',')
  );

  const obsRows = observations.map((o) =>
    [
      'IMAGERY_OBSERVATION',
      o.locationName,
      o.timestamp,
      `${o.disasterType} (${o.imageModality})`,
      o.agent1.severityEstimate,
      o.agent1.confidenceLevel,
      o.isDemonstrationFallback ? 'SIMULATED_DEMO_FALLBACK' : o.provenance,
      o.isDemonstrationFallback
        ? 'DEMONSTRATION SAMPLE FALLBACK — NOT FROM UPLOADED IMAGE'
        : 'AI VISUAL ESTIMATE — REQUIRES FIELD VERIFICATION',
      o.agent1.visualSummary,
    ]
      .map(csvEscape)
      .join(',')
  );

  return [header, ...zoneRows, ...obsRows].join('\n');
}

/**
 * Serializes corridor centreline, study points, simulated flood polygons, and geocoded observations as RFC-7946 GeoJSON.
 */
export function buildGeoJsonExportPayload(
  scoredZones: ScoredZone[],
  observations: ObservationRecord[]
): string {
  const riverFeature = {
    type: 'Feature',
    properties: {
      id: 'adyar-river-corridor',
      name: 'Adyar River Flood Corridor (Approximate Alignment)',
      featureType: 'corridor_centreline',
      provenance: 'SIMULATED_DEMO',
      disclaimer: 'Simulated corridor alignment for demonstration only.',
    },
    geometry: {
      type: 'LineString',
      coordinates: ADYAR_RIVER_POLYLINE.map(([lat, lng]) => [lng, lat]),
    },
  };

  const zonePointFeatures = scoredZones.map((z) => ({
    type: 'Feature',
    properties: {
      id: z.id,
      name: z.name,
      corridorSegment: z.corridorSegment,
      computedScore: z.computedScore,
      priorityTier: z.priorityTier,
      accessibilityStatus: z.accessibilityStatus,
      provenance: z.provenance,
      disclaimer: 'Simulated demonstration zone — not live flood telemetry.',
    },
    geometry: {
      type: 'Point',
      coordinates: [z.lng, z.lat],
    },
  }));

  const riskPolygonFeatures = SIMULATED_RISK_POLYGONS.map((poly) => {
    const zone = scoredZones.find((z) => z.id === poly.zoneId);
    const ring = poly.coords.map(([lat, lng]) => [lng, lat]);
    if (ring.length > 0) ring.push(ring[0]);
    return {
      type: 'Feature',
      properties: {
        id: poly.id,
        name: poly.name,
        computedScore: zone?.computedScore ?? null,
        provenance: 'SIMULATED_DEMO',
        disclaimer: 'Simulated flood-risk overlay — not verified inundation.',
      },
      geometry: {
        type: 'Polygon',
        coordinates: [ring],
      },
    };
  });

  const obsPointFeatures = observations
    .filter(
      (o) => o.agent2.estimatedLat !== null && o.agent2.estimatedLon !== null
    )
    .map((o) => ({
      type: 'Feature',
      properties: {
        id: o.id,
        locationName: o.locationName,
        disasterType: o.disasterType,
        severityEstimate: o.agent1.severityEstimate,
        accuracyBanner: o.agent2.accuracyStatusBanner,
        provenance: o.provenance,
        disclaimer: o.agent2.positionalUncertaintyLabel,
      },
      geometry: {
        type: 'Point',
        coordinates: [o.agent2.estimatedLon!, o.agent2.estimatedLat!],
      },
    }));

  return JSON.stringify(
    {
      type: 'FeatureCollection',
      name: 'ADYARWATCH_Corridor_Export',
      provenance: 'MIXED_PROVENANCE_SEE_FEATURES',
      disclaimer:
        'Contains simulated demonstration corridor zones and unvalidated observation metadata.',
      features: [
        riverFeature,
        ...zonePointFeatures,
        ...riskPolygonFeatures,
        ...obsPointFeatures,
      ],
    },
    null,
    2
  );
}
