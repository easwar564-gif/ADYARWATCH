import { describe, it, expect } from 'vitest';
import {
  DEFAULT_SIMULATION_STATE,
  STUDY_LOCATIONS,
  computeZoneRiskScores,
  runDijkstraRoute,
} from '../data/adyarCorridorData';
import { CorridorStudyZone } from '../types/disaster';

describe('Dijkstra Shortest-Path Routing', () => {
  it('computes the shortest path on the baseline sample road graph', () => {
    const result = runDijkstraRoute('node-depot', 'node-kottur', []);
    expect(result.reachable).toBe(true);
    // Shortest path: node-depot -> node-relief-anna (2.9) -> node-kottur (1.4) = 4.3 km
    expect(result.totalDistanceKm).toBe(4.3);
    expect(result.pathNodeIds).toEqual([
      'node-depot',
      'node-relief-anna',
      'node-kottur',
    ]);
    expect(result.steps).toHaveLength(2);
  });

  it('reroutes around a blocked road segment dynamically', () => {
    // Block edge-depot-relief (2.9 km), forcing path via Saidapet (2.3 + 2.2 = 4.5 km)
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

  it('reports unreachable when all incident edges to destination are blocked', () => {
    // Block all edges connected to node-chem: edge-orr-chem and edge-chem-thiru
    const noRoute = runDijkstraRoute('node-depot', 'node-chem', [
      'edge-orr-chem',
      'edge-chem-thiru',
    ]);
    expect(noRoute.reachable).toBe(false);
    expect(noRoute.pathNodeIds).toEqual([]);
    expect(noRoute.steps).toEqual([]);
    expect(noRoute.totalDistanceKm).toBe(0);
  });
});

describe('Deterministic Risk Scoring & What-If Simulation', () => {
  it('produces exact deterministic scores for known inputs', () => {
    const sampleZone: CorridorStudyZone = {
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

    const [scored] = computeZoneRiskScores([sampleZone], DEFAULT_SIMULATION_STATE);
    // 80*0.35 (28) + 60*0.25 (15) + 40*0.25 (10) + 20*0.15 (3) = 56
    expect(scored.computedScore).toBe(56);
    expect(scored.factorBreakdown.hazardWeighted).toBe(28);
    expect(scored.factorBreakdown.exposureWeighted).toBe(15);
    expect(scored.factorBreakdown.vulnerabilityWeighted).toBe(10);
    expect(scored.factorBreakdown.accessibilityWeighted).toBe(3);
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

  it('produces identical outputs across repeated What-If simulation runs with the same inputs', () => {
    const sim = {
      floodSeverityDelta: 25,
      vulnerabilityMultiplier: 1.3,
      blockedRoadIds: ['edge-saidapet-kottur', 'edge-mana-jaffer'],
    };

    const runA = computeZoneRiskScores(STUDY_LOCATIONS, sim);
    const runB = computeZoneRiskScores(STUDY_LOCATIONS, sim);

    expect(runA).toEqual(runB);
  });
});
