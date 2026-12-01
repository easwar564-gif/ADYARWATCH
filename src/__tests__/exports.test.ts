import { describe, it, expect } from 'vitest';
import {
  DEFAULT_SIMULATION_STATE,
  STUDY_LOCATIONS,
  buildDemonstrationFallbackAssessment,
  computeAgent2Photogrammetry,
  computeZoneRiskScores,
} from '../data/adyarCorridorData';
import {
  buildCsvExportPayload,
  buildGeoJsonExportPayload,
  buildJsonExportPayload,
} from '../utils/exportBuilders';
import { ObservationRecord } from '../types/disaster';

const scoredZones = computeZoneRiskScores(
  STUDY_LOCATIONS,
  DEFAULT_SIMULATION_STATE
);

const sampleObservation: ObservationRecord = {
  id: 'obs-test-1',
  timestamp: '2026-11-30T10:00:00.000Z',
  locationName: 'Saidapet',
  disasterType: 'Flood',
  imageModality: 'UAV',
  imageLabel: 'saidapet-sample.jpg',
  imageDataUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
  observationNotes: 'Bridge deck clear in sample frame',
  provenance: 'SIMULATED_DEMO',
  isDemonstrationFallback: true,
  agent1: buildDemonstrationFallbackAssessment('Flood', 'UAV', 'Saidapet'),
  agent2: computeAgent2Photogrammetry({
    hasGps: true,
    latitude: '13.0215',
    longitude: '80.2238',
    altitudeMeters: '120',
    pitchDegrees: '0',
    rollDegrees: '0',
    yawDegrees: '0',
    focalLengthMm: '8.8',
    sensorWidthMm: '13.2',
    imageWidthPx: 4000,
    imageHeightPx: 3000,
    gcpCount: 0,
    referenceDatumAvailable: false,
  }),
};

describe('Report Export Builders (JSON, CSV, GeoJSON)', () => {
  it('generates JSON export with provenance and simulation disclaimers', () => {
    const jsonStr = buildJsonExportPayload(
      scoredZones,
      [sampleObservation],
      DEFAULT_SIMULATION_STATE
    );
    const parsed = JSON.parse(jsonStr);

    expect(parsed.provenance).toBeDefined();
    expect(Array.isArray(parsed.disclaimers)).toBe(true);
    expect(parsed.disclaimers.join(' ')).toMatch(/simulated demonstration/i);
    expect(parsed.spatialTriageScores).toHaveLength(7);
    expect(parsed.imageryObservations).toHaveLength(1);
    expect(parsed.spatialTriageScores[0].provenance).toBe('SIMULATED_DEMO');
  });

  it('generates CSV export containing provenance and simulation disclaimer columns', () => {
    const csvStr = buildCsvExportPayload(scoredZones, [sampleObservation]);
    const lines = csvStr.trim().split('\n');

    expect(lines[0]).toContain('Provenance');
    expect(lines[0]).toContain('SimulationDisclaimer');
    expect(lines.length).toBe(1 + 7 + 1);
    expect(csvStr).toContain('SIMULATED_DEMO');
    expect(csvStr).toContain('SIMULATED DEMONSTRATION DATA');
  });

  it('generates a valid GeoJSON FeatureCollection with provenance and disclaimers', () => {
    const geoStr = buildGeoJsonExportPayload(scoredZones, [sampleObservation]);
    const geo = JSON.parse(geoStr);

    expect(geo.type).toBe('FeatureCollection');
    expect(geo.provenance).toBeDefined();
    expect(geo.disclaimer).toMatch(/simulated demonstration/i);
    expect(Array.isArray(geo.features)).toBe(true);
    // 1 river LineString + 7 station Points + 7 risk Polygons + 1 geocoded observation Point = 16
    expect(geo.features.length).toBe(16);

    for (const feature of geo.features) {
      expect(feature.type).toBe('Feature');
      expect(feature.properties.provenance).toBeDefined();
      expect(feature.properties.disclaimer).toBeDefined();
      expect(feature.geometry).toBeDefined();
      expect(['LineString', 'Point', 'Polygon']).toContain(feature.geometry.type);
    }

    const polygon = geo.features.find(
      (f: { geometry: { type: string } }) => f.geometry.type === 'Polygon'
    );
    const ring = polygon.geometry.coordinates[0];
    expect(ring[0]).toEqual(ring[ring.length - 1]); // Closed linear ring
  });
});
