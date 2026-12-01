import { describe, it, expect } from 'vitest';
import {
  DEFAULT_SIMULATION_STATE,
  ROAD_GRAPH_EDGES,
  ROAD_GRAPH_NODES,
  STUDY_LOCATIONS,
  buildDemonstrationFallbackAssessment,
  computeAgent2Photogrammetry,
  computeZoneRiskScores,
  runDijkstraRoute,
} from '../data/adyarCorridorData';
import { CorridorStudyZone } from '../types/disaster';

describe('Dijkstra Shortest-Path Routing', () => {
  it('computes the shortest path on the baseline sample road graph', () => {
    const result = runDijkstraRoute('node-depot', 'node-kottur', []);
    expect(result.reachable).toBe(true);
    expect(result.totalDistanceKm).toBe(4.3);
    expect(result.pathNodeIds).toEqual([
      'node-depot',
      'node-relief-anna',
      'node-kottur',
    ]);
    expect(result.steps).toHaveLength(2);
  });

  it('reroutes around a blocked road segment dynamically', () => {
    const rerouted = runDijkstraRoute('node-depot', 'node-kottur', [
      'edge-depot-relief',
    ]);
    expect(rerouted.reachable).toBe(true);
    expect(rerouted.totalDistanceKm).toBe(4.5);
    expect(rerouted.pathNodeIds).toEqual([
      'node-depot',
      'node-saidapet',
      'node-kottur',
    ]);
    expect(rerouted.pathEdgeIds).not.toContain('edge-depot-relief');
  });

  it('reroutes across multiple blockages via alternative corridor paths', () => {
    const multiBlocked = runDijkstraRoute('node-depot', 'node-kottur', [
      'edge-depot-relief',
      'edge-guindy-saidapet',
    ]);
    expect(multiBlocked.reachable).toBe(true);
    expect(multiBlocked.pathEdgeIds).not.toContain('edge-depot-relief');
    expect(multiBlocked.pathEdgeIds).not.toContain('edge-guindy-saidapet');
    expect(multiBlocked.totalDistanceKm).toBe(12.2);
  });

  it('returns 0 km and empty steps when origin equals destination', () => {
    const same = runDijkstraRoute('node-saidapet', 'node-saidapet', []);
    expect(same.reachable).toBe(true);
    expect(same.totalDistanceKm).toBe(0);
    expect(same.steps).toEqual([]);
    expect(same.pathNodeIds).toEqual(['node-saidapet']);
  });

  it('reports unreachable when all incident edges or origin/destination nodes are blocked/unknown', () => {
    const noRoute = runDijkstraRoute('node-depot', 'node-chem', [
      'edge-orr-chem',
      'edge-chem-thiru',
    ]);
    expect(noRoute.reachable).toBe(false);
    expect(noRoute.pathNodeIds).toEqual([]);
    expect(noRoute.steps).toEqual([]);
    expect(noRoute.totalDistanceKm).toBe(0);

    expect(runDijkstraRoute('node-depot', 'node-nonexistent', []).reachable).toBe(false);
    expect(runDijkstraRoute('node-nonexistent', 'node-kottur', []).reachable).toBe(false);
  });

  it('contains all 7 Adyar study locations and valid road graph edge references', () => {
    const names = STUDY_LOCATIONS.map((z) => z.name);
    expect(names).toEqual([
      'Chembarambakkam Reservoir',
      'Thiruneermalai',
      'Manapakkam',
      'Jafferkhanpet',
      'Saidapet',
      'Kotturpuram',
      'Adyar Creek',
    ]);
    const nodeIds = new Set(ROAD_GRAPH_NODES.map((n) => n.id));
    for (const edge of ROAD_GRAPH_EDGES) {
      expect(nodeIds.has(edge.from)).toBe(true);
      expect(nodeIds.has(edge.to)).toBe(true);
      expect(edge.distanceKm).toBeGreaterThan(0);
    }
  });
});

describe('Deterministic Risk Scoring, Live Rainfall Modifier & What-If Simulation', () => {
  const baseZone: CorridorStudyZone = {
    ...STUDY_LOCATIONS[0],
    id: 'test-zone',
    name: 'Test Zone',
    baselineFactors: {
      hazardSeverity: 80,
      potentialExposure: 60,
      infrastructureVulnerability: 40,
      accessibilityConstraint: 20,
    },
    adjacentRoadIds: ['edge-orr-chem', 'edge-chem-thiru'],
  };

  it('produces exact deterministic scores for known inputs', () => {
    const [scored] = computeZoneRiskScores([baseZone], DEFAULT_SIMULATION_STATE);
    expect(scored.computedScore).toBe(56);
    expect(scored.priorityTier).toBe('Priority 3 — Elevated');
    expect(scored.accessibilityStatus).toBe('Accessible (Demo Graph)');
    expect(scored.factorBreakdown.hazardWeighted).toBe(28);
    expect(scored.factorBreakdown.exposureWeighted).toBe(15);
    expect(scored.factorBreakdown.vulnerabilityWeighted).toBe(10);
    expect(scored.factorBreakdown.accessibilityWeighted).toBe(3);
    expect(scored.factorBreakdown.rainfallHazardBonus).toBe(0);
  });

  it('assigns all four priority tiers at exact thresholds and clamps [0, 100]', () => {
    const zones: CorridorStudyZone[] = [
      {
        ...baseZone,
        id: 't1',
        baselineFactors: {
          hazardSeverity: 82,
          potentialExposure: 82,
          infrastructureVulnerability: 82,
          accessibilityConstraint: 82,
        },
      },
      {
        ...baseZone,
        id: 't2',
        baselineFactors: {
          hazardSeverity: 70,
          potentialExposure: 70,
          infrastructureVulnerability: 70,
          accessibilityConstraint: 70,
        },
      },
      {
        ...baseZone,
        id: 't3',
        baselineFactors: {
          hazardSeverity: 55,
          potentialExposure: 55,
          infrastructureVulnerability: 55,
          accessibilityConstraint: 55,
        },
      },
      {
        ...baseZone,
        id: 't4',
        baselineFactors: {
          hazardSeverity: 40,
          potentialExposure: 40,
          infrastructureVulnerability: 40,
          accessibilityConstraint: 40,
        },
      },
    ];

    const scored = computeZoneRiskScores(zones, DEFAULT_SIMULATION_STATE);
    expect(scored.find((z) => z.id === 't1')?.priorityTier).toBe('Priority 1 — Immediate');
    expect(scored.find((z) => z.id === 't2')?.priorityTier).toBe('Priority 2 — Urgent');
    expect(scored.find((z) => z.id === 't3')?.priorityTier).toBe('Priority 3 — Elevated');
    expect(scored.find((z) => z.id === 't4')?.priorityTier).toBe('Priority 4 — Monitor');

    const highAccessZone: CorridorStudyZone = {
      ...baseZone,
      id: 't-max',
      baselineFactors: {
        hazardSeverity: 90,
        potentialExposure: 90,
        infrastructureVulnerability: 90,
        accessibilityConstraint: 80,
      },
    };
    const [maxClamped] = computeZoneRiskScores([highAccessZone], {
      floodSeverityDelta: 200,
      vulnerabilityMultiplier: 5,
      blockedRoadIds: ['edge-orr-chem', 'edge-chem-thiru'],
    });
    expect(maxClamped.computedScore).toBe(100);

    const [minClamped] = computeZoneRiskScores([baseZone], {
      floodSeverityDelta: -200,
      vulnerabilityMultiplier: 0,
      blockedRoadIds: [],
    });
    expect(minClamped.computedScore).toBeGreaterThanOrEqual(0);
    expect(minClamped.computedScore).toBeLessThanOrEqual(100);
  });

  it('tracks Partially Restricted and Cut Off / Blocked accessibility statuses and sorts descending', () => {
    const partial = computeZoneRiskScores([baseZone], {
      ...DEFAULT_SIMULATION_STATE,
      blockedRoadIds: ['edge-orr-chem'],
    })[0];
    expect(partial.accessibilityStatus).toBe('Partially Restricted (Demo)');

    const cutOff = computeZoneRiskScores([baseZone], {
      ...DEFAULT_SIMULATION_STATE,
      blockedRoadIds: ['edge-orr-chem', 'edge-chem-thiru'],
    })[0];
    expect(cutOff.accessibilityStatus).toBe('Cut Off / Blocked (Simulated)');

    const allScored = computeZoneRiskScores(STUDY_LOCATIONS, DEFAULT_SIMULATION_STATE);
    for (let i = 1; i < allScored.length; i += 1) {
      expect(allScored[i - 1].computedScore).toBeGreaterThanOrEqual(allScored[i].computedScore);
    }
  });

  it('guarantees raising flood severity never lowers any zone score', () => {
    const lowSim = { ...DEFAULT_SIMULATION_STATE, floodSeverityDelta: -20 };
    const baseSim = { ...DEFAULT_SIMULATION_STATE, floodSeverityDelta: 0 };
    const surgeSim = { ...DEFAULT_SIMULATION_STATE, floodSeverityDelta: 40 };

    const lowScores = computeZoneRiskScores(STUDY_LOCATIONS, lowSim);
    const baseScores = computeZoneRiskScores(STUDY_LOCATIONS, baseSim);
    const surgeScores = computeZoneRiskScores(STUDY_LOCATIONS, surgeSim);

    for (const zone of STUDY_LOCATIONS) {
      const low = lowScores.find((z) => z.id === zone.id)!.computedScore;
      const base = baseScores.find((z) => z.id === zone.id)!.computedScore;
      const surge = surgeScores.find((z) => z.id === zone.id)!.computedScore;

      expect(base).toBeGreaterThanOrEqual(low);
      expect(surge).toBeGreaterThanOrEqual(base);
    }
  });

  it('applies verified Open-Meteo precipitation deterministically and caps bonus at +15', () => {
    const [dry] = computeZoneRiskScores([baseZone], DEFAULT_SIMULATION_STATE, 0);
    const [rain10] = computeZoneRiskScores([baseZone], DEFAULT_SIMULATION_STATE, 10);
    const [rain100] = computeZoneRiskScores([baseZone], DEFAULT_SIMULATION_STATE, 100);
    const [invalidRain] = computeZoneRiskScores([baseZone], DEFAULT_SIMULATION_STATE, Number.NaN);

    expect(dry.factorBreakdown.rainfallHazardBonus).toBe(0);
    expect(rain10.factorBreakdown.rainfallHazardBonus).toBe(5);
    expect(rain10.computedScore).toBeGreaterThan(dry.computedScore);
    expect(rain10.prioritizationRationale).toContain('Open-Meteo rainfall');
    expect(rain100.factorBreakdown.rainfallHazardBonus).toBe(15);
    expect(invalidRain.factorBreakdown.rainfallHazardBonus).toBe(0);
  });

  it('produces identical outputs across repeated What-If simulation runs with the same inputs', () => {
    const sim = {
      floodSeverityDelta: 25,
      vulnerabilityMultiplier: 1.3,
      blockedRoadIds: ['edge-saidapet-kottur', 'edge-mana-jaffer'],
    };

    const runA = computeZoneRiskScores(STUDY_LOCATIONS, sim, 8.0);
    const runB = computeZoneRiskScores(STUDY_LOCATIONS, sim, 8.0);

    expect(runA).toEqual(runB);
  });
});

describe('Agent 2 Photogrammetry & Demonstration Fallback', () => {
  const baseMeta = {
    hasGps: true,
    latitude: '13.0124',
    longitude: '80.1758',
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
  };

  it('computes exact nadir GSD, swath, and zero offset without claiming validated accuracy', () => {
    const res = computeAgent2Photogrammetry(baseMeta);
    expect(res.coordinatesStatus).toBe('ESTIMATED_FROM_TELEMETRY');
    expect(res.estimatedLat).toBe(13.0124);
    expect(res.estimatedLon).toBe(80.1758);
    expect(res.gsdCmPerPixel).toBe(4.5);
    expect(res.groundSwathWidthM).toBe(180);
    expect(res.groundSwathHeightM).toBe(135);
    expect(res.nadirOffsetEstimateM).toBe(0);
    expect(res.accuracyValidated).toBe(false);
    expect(res.accuracyStatusBanner).toBe('REFERENCE DATA REQUIRED — ACCURACY NOT VALIDATED');
  });

  it('increases GSD and nadir offset for oblique pitch and never sets accuracyValidated=true even with GCPs', () => {
    const oblique = computeAgent2Photogrammetry({
      ...baseMeta,
      pitchDegrees: '30',
      gcpCount: 5,
      referenceDatumAvailable: true,
    });
    expect(oblique.gsdCmPerPixel!).toBeGreaterThan(4.5);
    expect(oblique.nadirOffsetEstimateM!).toBeGreaterThan(60);
    expect(oblique.accuracyValidated).toBe(false);
    expect(oblique.accuracyStatusBanner).toContain('APPROXIMATE PROJECTION');
  });

  it('returns INSUFFICIENT_TELEMETRY and null coordinates/footprint when GPS or optics are missing', () => {
    const noGps = computeAgent2Photogrammetry({
      ...baseMeta,
      hasGps: false,
      altitudeMeters: '',
    });
    expect(noGps.coordinatesStatus).toBe('INSUFFICIENT_TELEMETRY');
    expect(noGps.estimatedLat).toBeNull();
    expect(noGps.estimatedLon).toBeNull();
    expect(noGps.gsdCmPerPixel).toBeNull();
    expect(noGps.groundSwathWidthM).toBeNull();
  });

  it('rejects out-of-range GPS coordinates and caps extreme oblique pitch at 85 deg', () => {
    const outOfRange = computeAgent2Photogrammetry({
      ...baseMeta,
      latitude: '999',
      longitude: '-250',
      pitchDegrees: '95',
    });
    expect(outOfRange.coordinatesStatus).toBe('INSUFFICIENT_TELEMETRY');
    expect(outOfRange.estimatedLat).toBeNull();
    expect(outOfRange.estimatedLon).toBeNull();
    expect(Number.isFinite(outOfRange.gsdCmPerPixel)).toBe(true);
    expect(Number.isFinite(outOfRange.nadirOffsetEstimateM)).toBe(true);
  });

  it('builds a clearly labelled demonstration fallback assessment object', () => {
    const fallback = buildDemonstrationFallbackAssessment('Flood', 'UAV', 'Manapakkam');
    expect(fallback.visualSummary).toContain('DEMONSTRATION ANALYSIS');
    expect(fallback.limitationsNote).toContain('NOT generated from the uploaded image');
  });
});
