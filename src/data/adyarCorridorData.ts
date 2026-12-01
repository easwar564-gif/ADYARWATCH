import {
  Agent1VisionAssessment,
  Agent2PhotogrammetryResult,
  CameraGpsMetadata,
  CorridorStudyZone,
  DijkstraResult,
  DisasterType,
  ImageModality,
  RoadGraphEdge,
  RoadGraphNode,
  ScoredZone,
  WhatIfSimulationState,
} from '../types/disaster';

// Approximate centreline of the Adyar River Flood Corridor (Chennai, Tamil Nadu)
// Used strictly for spatial context and demonstration mapping.
export const ADYAR_RIVER_POLYLINE: [number, number][] = [
  [13.0125, 80.0615], // Chembarambakkam Reservoir Outfall
  [13.0005, 80.0885], // Thirumudivakkam / Upstream channel
  [12.9665, 80.1195], // Thiruneermalai bend
  [12.9935, 80.1485], // Nandambakkam / Manapakkam reach
  [13.0115, 80.1755], // Ramapuram / Manapakkam bridge
  [13.0225, 80.2035], // Jafferkhanpet / Kasi Theatre reach
  [13.0218, 80.2235], // Saidapet Maraimalai Adigal Bridge
  [13.0172, 80.2422], // Kotturpuram reach
  [13.0135, 80.2585], // Adyar Bridge / Thiru-Vi-Ka Bridge
  [13.0148, 80.2735], // Adyar Creek / Estuary Outfall
];

export const STUDY_LOCATIONS: CorridorStudyZone[] = [
  {
    id: 'chembarambakkam',
    name: 'Chembarambakkam Reservoir',
    corridorSegment: 'Upper Basin Spillway Headworks',
    lat: 13.0118,
    lng: 80.0612,
    elevationBandM: '18m – 26m ASL (Simulated terrain band)',
    landUseProfile: 'Major drinking water reservoir, concrete spillway, peri-urban agricultural fringe',
    keyFacilities: [
      'Reservoir Spillway & Sluice Gates (Demo Marker)',
      'Outer Ring Road Approach',
      'Substation Perimeter Feed',
    ],
    baselineFactors: {
      hazardSeverity: 68,
      potentialExposure: 52,
      infrastructureVulnerability: 74,
      accessibilityConstraint: 35,
    },
    adjacentRoadIds: ['edge-orr-chem', 'edge-chem-thiru'],
    hazardDescription:
      'Simulated high spillway discharge scenario modeling downstream surge risk along upper Adyar channel.',
    recommendedResponse:
      'Verify gate release schedule with official PWD telemetry before issuing downstream warnings; stage pump inspection crew.',
    hospitalCapacityStatus: 'DATA UNAVAILABLE (No live hospital feed)',
    liveGaugeStatus: 'DATA UNAVAILABLE (Simulated scenario only)',
    provenance: 'SIMULATED_DEMO',
  },
  {
    id: 'thiruneermalai',
    name: 'Thiruneermalai',
    corridorSegment: 'Upper-Mid Floodplain Bend',
    lat: 12.9662,
    lng: 80.1192,
    elevationBandM: '10m – 16m ASL (Simulated terrain band)',
    landUseProfile: 'Low-lying residential layouts bordering river meander and temple hillock',
    keyFacilities: [
      'Thiruneermalai Main Road Causeway',
      'Primary Relief School Building (Demo)',
      'Local Distribution Feeder',
    ],
    baselineFactors: {
      hazardSeverity: 76,
      potentialExposure: 72,
      infrastructureVulnerability: 66,
      accessibilityConstraint: 58,
    },
    adjacentRoadIds: ['edge-chem-thiru', 'edge-thiru-mana', 'edge-depot-thiru'],
    hazardDescription:
      'Simulated overbank sheet flow across low-lying residential streets adjacent to river bend.',
    recommendedResponse:
      'Prioritize shallow-draft boat reconnaissance and verify passability of Thiruneermalai causeway.',
    hospitalCapacityStatus: 'DATA UNAVAILABLE (No live hospital feed)',
    liveGaugeStatus: 'DATA UNAVAILABLE (Simulated scenario only)',
    provenance: 'SIMULATED_DEMO',
  },
  {
    id: 'manapakkam',
    name: 'Manapakkam',
    corridorSegment: 'Mid-Corridor Airport & Commercial Reach',
    lat: 13.0124,
    lng: 80.1758,
    elevationBandM: '6m – 11m ASL (Simulated terrain band)',
    landUseProfile: 'Dense residential apartments, IT/commercial campuses, proximity to airport perimeter',
    keyFacilities: [
      'Manapakkam River Bridge',
      'Chennai Airport Perimeter Buffer (Demo)',
      'MIOT / Mount-Poonamallee Corridor Link',
    ],
    baselineFactors: {
      hazardSeverity: 82,
      potentialExposure: 84,
      infrastructureVulnerability: 78,
      accessibilityConstraint: 64,
    },
    adjacentRoadIds: ['edge-thiru-mana', 'edge-mana-jaffer', 'edge-depot-mana'],
    hazardDescription:
      'Simulated bank overflow affecting arterial bridge approaches and dense multi-storey residential blocks.',
    recommendedResponse:
      'Assess bridge deck clearance via UAV imagery; establish high-ground staging near Mount-Poonamallee junction.',
    hospitalCapacityStatus: 'DATA UNAVAILABLE (No live hospital feed)',
    liveGaugeStatus: 'DATA UNAVAILABLE (Simulated scenario only)',
    provenance: 'SIMULATED_DEMO',
  },
  {
    id: 'jafferkhanpet',
    name: 'Jafferkhanpet',
    corridorSegment: 'Urban Bottleneck & Causeway',
    lat: 13.0229,
    lng: 80.2038,
    elevationBandM: '4m – 9m ASL (Simulated terrain band)',
    landUseProfile: 'High-density urban housing along narrow river cross-section and bridge abutments',
    keyFacilities: [
      'Jafferkhanpet Bridge Crossing',
      '100 Feet Road / Jawaharlal Nehru Salai Link',
      'Local Municipal Shelter Zone (Demo)',
    ],
    baselineFactors: {
      hazardSeverity: 86,
      potentialExposure: 88,
      infrastructureVulnerability: 75,
      accessibilityConstraint: 70,
    },
    adjacentRoadIds: ['edge-mana-jaffer', 'edge-jaffer-saidapet'],
    hazardDescription:
      'Simulated channel constriction and backwater inundation impacting dense riverfront settlements.',
    recommendedResponse:
      'Inspect low-clearance lanes along bank; coordinate pedestrian evacuation routes toward 100 Feet Road.',
    hospitalCapacityStatus: 'DATA UNAVAILABLE (No live hospital feed)',
    liveGaugeStatus: 'DATA UNAVAILABLE (Simulated scenario only)',
    provenance: 'SIMULATED_DEMO',
  },
  {
    id: 'saidapet',
    name: 'Saidapet',
    corridorSegment: 'Central Arterial & Rail-River Crossing',
    lat: 13.0215,
    lng: 80.2238,
    elevationBandM: '4m – 8m ASL (Simulated terrain band)',
    landUseProfile: 'Major transit hub (Anna Salai bridge, suburban rail embankment, dense mixed-use wards)',
    keyFacilities: [
      'Maraimalai Adigal Bridge (Anna Salai)',
      'Saidapet Transit Interchange (Demo)',
      'Primary Medical Staging Point (Demo)',
    ],
    baselineFactors: {
      hazardSeverity: 80,
      potentialExposure: 90,
      infrastructureVulnerability: 82,
      accessibilityConstraint: 52,
    },
    adjacentRoadIds: ['edge-jaffer-saidapet', 'edge-saidapet-kottur', 'edge-guindy-saidapet'],
    hazardDescription:
      'Simulated floodwater encroachment near low-lying riverfront wards and critical arterial bridge approaches.',
    recommendedResponse:
      'Verify Anna Salai bridge structural clearance and keep central emergency spine open for ambulance transit.',
    hospitalCapacityStatus: 'DATA UNAVAILABLE (No live hospital feed)',
    liveGaugeStatus: 'DATA UNAVAILABLE (Simulated scenario only)',
    provenance: 'SIMULATED_DEMO',
  },
  {
    id: 'kotturpuram',
    name: 'Kotturpuram',
    corridorSegment: 'Lower Urban Floodplain',
    lat: 13.0169,
    lng: 80.2419,
    elevationBandM: '2m – 6m ASL (Simulated terrain band)',
    landUseProfile: 'Low-lying residential pockets, institutional campuses, and arterial bridge',
    keyFacilities: [
      'Kotturpuram Bridge & MRTS Corridor',
      'Anna University / Institutional High Ground (Demo)',
      'Stormwater Pumping Node (Demo)',
    ],
    baselineFactors: {
      hazardSeverity: 88,
      potentialExposure: 85,
      infrastructureVulnerability: 80,
      accessibilityConstraint: 74,
    },
    adjacentRoadIds: ['edge-saidapet-kottur', 'edge-kottur-adyar'],
    hazardDescription:
      'Simulated prolonged waterlogging in low-elevation housing blocks and bridge underpass approaches.',
    recommendedResponse:
      'Deploy high-capacity dewatering assessment team and prioritize ground-floor resident welfare checks.',
    hospitalCapacityStatus: 'DATA UNAVAILABLE (No live hospital feed)',
    liveGaugeStatus: 'DATA UNAVAILABLE (Simulated scenario only)',
    provenance: 'SIMULATED_DEMO',
  },
  {
    id: 'adyar-creek',
    name: 'Adyar Creek',
    corridorSegment: 'Estuary & Coastal Outfall',
    lat: 13.0145,
    lng: 80.2725,
    elevationBandM: '0m – 3m ASL (Simulated terrain band)',
    landUseProfile: 'Tidal creek, ecological wetland, coastal bridges, and fishing settlements',
    keyFacilities: [
      'Thiru-Vi-Ka Bridge / Adyar Estuary Mouth',
      'Coastal Sandbar Outfall Zone (Demo)',
      'Foreshore Relief Camp Site (Demo)',
    ],
    baselineFactors: {
      hazardSeverity: 74,
      potentialExposure: 68,
      infrastructureVulnerability: 70,
      accessibilityConstraint: 48,
    },
    adjacentRoadIds: ['edge-kottur-adyar', 'edge-adyar-relief'],
    hazardDescription:
      'Simulated tidal backwater interaction slowing river discharge into the Bay of Bengal.',
    recommendedResponse:
      'Monitor estuary sandbar mouth obstruction via optical/SAR imagery; advise coastal settlements on high-tide window.',
    hospitalCapacityStatus: 'DATA UNAVAILABLE (No live hospital feed)',
    liveGaugeStatus: 'DATA UNAVAILABLE (Simulated scenario only)',
    provenance: 'SIMULATED_DEMO',
  },
];

// Simulated flood-risk polygon zones along the river corridor (for demonstration layer)
export const SIMULATED_RISK_POLYGONS: {
  id: string;
  zoneId: string;
  name: string;
  coords: [number, number][];
}[] = [
  {
    id: 'poly-chem',
    zoneId: 'chembarambakkam',
    name: 'Chembarambakkam Outfall Buffer (Simulated)',
    coords: [
      [13.018, 80.052],
      [13.018, 80.072],
      [13.004, 80.074],
      [13.004, 80.054],
    ],
  },
  {
    id: 'poly-thiru',
    zoneId: 'thiruneermalai',
    name: 'Thiruneermalai Floodplain Zone (Simulated)',
    coords: [
      [12.974, 80.109],
      [12.974, 80.130],
      [12.958, 80.130],
      [12.958, 80.109],
    ],
  },
  {
    id: 'poly-mana',
    zoneId: 'manapakkam',
    name: 'Manapakkam Low-Lying Corridor (Simulated)',
    coords: [
      [13.021, 80.165],
      [13.021, 80.188],
      [13.003, 80.188],
      [13.003, 80.165],
    ],
  },
  {
    id: 'poly-jaffer',
    zoneId: 'jafferkhanpet',
    name: 'Jafferkhanpet Bank Inundation Zone (Simulated)',
    coords: [
      [13.030, 80.195],
      [13.030, 80.214],
      [13.015, 80.214],
      [13.015, 80.195],
    ],
  },
  {
    id: 'poly-saidapet',
    zoneId: 'saidapet',
    name: 'Saidapet Riverfront Sector (Simulated)',
    coords: [
      [13.029, 80.215],
      [13.029, 80.233],
      [13.013, 80.233],
      [13.013, 80.215],
    ],
  },
  {
    id: 'poly-kottur',
    zoneId: 'kotturpuram',
    name: 'Kotturpuram Detention Pocket (Simulated)',
    coords: [
      [13.024, 80.234],
      [13.024, 80.252],
      [13.009, 80.252],
      [13.009, 80.234],
    ],
  },
  {
    id: 'poly-adyar',
    zoneId: 'adyar-creek',
    name: 'Adyar Creek Tidal Backwater Zone (Simulated)',
    coords: [
      [13.022, 80.262],
      [13.022, 80.281],
      [13.007, 80.281],
      [13.007, 80.262],
    ],
  },
];

// Sample road network graph for Dijkstra routing demonstration
export const ROAD_GRAPH_NODES: RoadGraphNode[] = [
  { id: 'node-depot', label: 'Guindy Command & Staging Depot', nodeType: 'depot', lat: 13.0067, lng: 80.2102 },
  { id: 'node-orr', label: 'Outer Ring Road Junction', nodeType: 'depot', lat: 13.0255, lng: 80.0755 },
  { id: 'node-chem', label: 'Chembarambakkam Reservoir', zoneId: 'chembarambakkam', nodeType: 'corridor', lat: 13.0118, lng: 80.0612 },
  { id: 'node-thiru', label: 'Thiruneermalai', zoneId: 'thiruneermalai', nodeType: 'corridor', lat: 12.9662, lng: 80.1192 },
  { id: 'node-mana', label: 'Manapakkam', zoneId: 'manapakkam', nodeType: 'corridor', lat: 13.0124, lng: 80.1758 },
  { id: 'node-jaffer', label: 'Jafferkhanpet', zoneId: 'jafferkhanpet', nodeType: 'corridor', lat: 13.0229, lng: 80.2038 },
  { id: 'node-saidapet', label: 'Saidapet', zoneId: 'saidapet', nodeType: 'corridor', lat: 13.0215, lng: 80.2238 },
  { id: 'node-kottur', label: 'Kotturpuram', zoneId: 'kotturpuram', nodeType: 'corridor', lat: 13.0169, lng: 80.2419 },
  { id: 'node-adyar', label: 'Adyar Creek', zoneId: 'adyar-creek', nodeType: 'corridor', lat: 13.0145, lng: 80.2725 },
  { id: 'node-relief-anna', label: 'Anna Univ. High-Ground Relief Hub', nodeType: 'relief', lat: 13.0108, lng: 80.2355 },
];

export const ROAD_GRAPH_EDGES: RoadGraphEdge[] = [
  { id: 'edge-orr-chem', from: 'node-orr', to: 'node-chem', roadName: 'ORR Spillway Service Rd', distanceKm: 2.3, isBridgeOrCauseway: false },
  { id: 'edge-chem-thiru', from: 'node-chem', to: 'node-thiru', roadName: 'Kundrathur–Thiruneermalai Rd', distanceKm: 8.4, isBridgeOrCauseway: true },
  { id: 'edge-depot-thiru', from: 'node-depot', to: 'node-thiru', roadName: 'GST Road – Chromepet Bypass', distanceKm: 11.2, isBridgeOrCauseway: false },
  { id: 'edge-thiru-mana', from: 'node-thiru', to: 'node-mana', roadName: 'Nandambakkam–Manapakkam Link', distanceKm: 8.1, isBridgeOrCauseway: true },
  { id: 'edge-depot-mana', from: 'node-depot', to: 'node-mana', roadName: 'Mount–Poonamallee High Rd', distanceKm: 4.1, isBridgeOrCauseway: false },
  { id: 'edge-mana-jaffer', from: 'node-mana', to: 'node-jaffer', roadName: 'Ramapuram–Jafferkhanpet Rd', distanceKm: 3.4, isBridgeOrCauseway: true },
  { id: 'edge-jaffer-saidapet', from: 'node-jaffer', to: 'node-saidapet', roadName: '100 Ft Rd / Little Mount Link', distanceKm: 2.5, isBridgeOrCauseway: true },
  { id: 'edge-guindy-saidapet', from: 'node-depot', to: 'node-saidapet', roadName: 'Sardar Patel / Anna Salai Spine', distanceKm: 2.3, isBridgeOrCauseway: false },
  { id: 'edge-saidapet-kottur', from: 'node-saidapet', to: 'node-kottur', roadName: 'Kotturpuram Bridge Approach', distanceKm: 2.2, isBridgeOrCauseway: true },
  { id: 'edge-depot-relief', from: 'node-depot', to: 'node-relief-anna', roadName: 'Sardar Patel Rd (High Ground)', distanceKm: 2.9, isBridgeOrCauseway: false },
  { id: 'edge-relief-kottur', from: 'node-relief-anna', to: 'node-kottur', roadName: 'Gandhi Mandapam – Kottur Rd', distanceKm: 1.4, isBridgeOrCauseway: false },
  { id: 'edge-kottur-adyar', from: 'node-kottur', to: 'node-adyar', roadName: 'Adyar Bridge – Santhome Coastal Link', distanceKm: 3.6, isBridgeOrCauseway: true },
  { id: 'edge-adyar-relief', from: 'node-adyar', to: 'node-relief-anna', roadName: 'LB Road – Sardar Patel Corridor', distanceKm: 4.2, isBridgeOrCauseway: false },
];

export const RISK_WEIGHT_HAZARD = 0.35;
export const RISK_WEIGHT_EXPOSURE = 0.25;
export const RISK_WEIGHT_VULNERABILITY = 0.25;
export const RISK_WEIGHT_ACCESSIBILITY = 0.15;
export const EXPOSURE_SEVERITY_FACTOR = 0.35;
export const BLOCKAGE_PENALTY_MAX = 38;
export const RAINFALL_MODIFIER_PER_MM = 0.5;
export const MAX_RAINFALL_HAZARD_BONUS = 15;

export const PRIORITY_IMMEDIATE_THRESHOLD = 82;
export const PRIORITY_URGENT_THRESHOLD = 70;
export const PRIORITY_ELEVATED_THRESHOLD = 55;
export const RESTRICTED_ACCESS_THRESHOLD = 70;

const MAX_LATITUDE_DEG = 90;
const MAX_LONGITUDE_DEG = 180;
const MAX_OBLIQUE_PITCH_DEG = 85;
const MIN_GCP_FOR_PROJECTION = 3;
const MIN_UNSURVEYED_ERROR_M = 12;
const DEFAULT_GSD_FALLBACK_CM = 5;
const GSD_ERROR_MULTIPLIER = 2.5;
const NADIR_ERROR_FACTOR = 0.15;
const CM_PER_METER = 100;

export const DEFAULT_SIMULATION_STATE: WhatIfSimulationState = {
  floodSeverityDelta: 0,
  vulnerabilityMultiplier: 1.0,
  blockedRoadIds: [],
};

/**
 * Computes deterministic, weighted multi-factor risk scores and priority tiers
 * across corridor study zones, optionally incorporating verified external rainfall (mm).
 */
export function computeZoneRiskScores(
  zones: CorridorStudyZone[],
  sim: WhatIfSimulationState,
  livePrecipitationMm: number | null = null
): ScoredZone[] {
  const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

  const rainfallHazardBonus =
    livePrecipitationMm !== null &&
    Number.isFinite(livePrecipitationMm) &&
    livePrecipitationMm > 0
      ? Math.min(
          MAX_RAINFALL_HAZARD_BONUS,
          Math.round(livePrecipitationMm * RAINFALL_MODIFIER_PER_MM)
        )
      : 0;

  const scored = zones.map((zone) => {
    const blockedCount = zone.adjacentRoadIds.filter((id) =>
      sim.blockedRoadIds.includes(id)
    ).length;
    const totalAdj = Math.max(1, zone.adjacentRoadIds.length);
    const blockageRatio = blockedCount / totalAdj;

    const effectiveHazard = clamp(
      zone.baselineFactors.hazardSeverity + sim.floodSeverityDelta + rainfallHazardBonus
    );
    const effectiveExposure = clamp(
      zone.baselineFactors.potentialExposure + sim.floodSeverityDelta * EXPOSURE_SEVERITY_FACTOR
    );
    const effectiveVulnerability = clamp(
      zone.baselineFactors.infrastructureVulnerability * sim.vulnerabilityMultiplier
    );
    const effectiveAccessibility = clamp(
      zone.baselineFactors.accessibilityConstraint + blockageRatio * BLOCKAGE_PENALTY_MAX
    );

    const hazardWeighted = Number((effectiveHazard * RISK_WEIGHT_HAZARD).toFixed(1));
    const exposureWeighted = Number((effectiveExposure * RISK_WEIGHT_EXPOSURE).toFixed(1));
    const vulnerabilityWeighted = Number(
      (effectiveVulnerability * RISK_WEIGHT_VULNERABILITY).toFixed(1)
    );
    const accessibilityWeighted = Number(
      (effectiveAccessibility * RISK_WEIGHT_ACCESSIBILITY).toFixed(1)
    );

    const computedScore = Math.round(
      hazardWeighted + exposureWeighted + vulnerabilityWeighted + accessibilityWeighted
    );

    let priorityTier: ScoredZone['priorityTier'] = 'Priority 4 — Monitor';
    if (computedScore >= PRIORITY_IMMEDIATE_THRESHOLD) {
      priorityTier = 'Priority 1 — Immediate';
    } else if (computedScore >= PRIORITY_URGENT_THRESHOLD) {
      priorityTier = 'Priority 2 — Urgent';
    } else if (computedScore >= PRIORITY_ELEVATED_THRESHOLD) {
      priorityTier = 'Priority 3 — Elevated';
    }

    let accessibilityStatus: ScoredZone['accessibilityStatus'] = 'Accessible (Demo Graph)';
    if (blockedCount >= totalAdj) {
      accessibilityStatus = 'Cut Off / Blocked (Simulated)';
    } else if (blockedCount > 0 || effectiveAccessibility >= RESTRICTED_ACCESS_THRESHOLD) {
      accessibilityStatus = 'Partially Restricted (Demo)';
    }

    const rationaleParts: string[] = [
      `Hazard (${effectiveHazard}/100 × 35%)`,
      `Exposure (${effectiveExposure}/100 × 25%)`,
      `Infra Vulnerability (${effectiveVulnerability}/100 × 25%)`,
      `Access Constraint (${effectiveAccessibility}/100 × 15%)`,
    ];
    if (rainfallHazardBonus > 0 && livePrecipitationMm !== null) {
      rationaleParts.push(
        `+${rainfallHazardBonus} pts hazard modifier from verified Open-Meteo rainfall (${livePrecipitationMm} mm)`
      );
    }
    if (blockedCount > 0) {
      rationaleParts.push(
        `${blockedCount}/${totalAdj} adjacent demo road links simulated as blocked`
      );
    }

    return {
      ...zone,
      computedScore,
      priorityTier,
      accessibilityStatus,
      factorBreakdown: {
        hazardWeighted,
        exposureWeighted,
        vulnerabilityWeighted,
        accessibilityWeighted,
        effectiveHazard,
        effectiveExposure,
        effectiveVulnerability,
        effectiveAccessibility,
        rainfallHazardBonus,
      },
      prioritizationRationale: `Score ${computedScore}/100 derived from ${rationaleParts.join('; ')}.`,
    };
  });

  return scored.sort((a, b) => b.computedScore - a.computedScore);
}

/**
 * Computes the deterministic shortest path on the demonstration Adyar road graph
 * while respecting any simulated road segment blockages.
 */
export function runDijkstraRoute(
  startNodeId: string,
  endNodeId: string,
  blockedEdgeIds: string[]
): DijkstraResult {
  const blockedSet = new Set(blockedEdgeIds);
  const dist: Record<string, number> = {};
  const prevNode: Record<string, string | null> = {};
  const prevEdge: Record<string, RoadGraphEdge | null> = {};
  const unvisited = new Set<string>();

  for (const node of ROAD_GRAPH_NODES) {
    dist[node.id] = Infinity;
    prevNode[node.id] = null;
    prevEdge[node.id] = null;
    unvisited.add(node.id);
  }
  dist[startNodeId] = 0;

  while (unvisited.size > 0) {
    let current: string | null = null;
    let smallest = Infinity;
    for (const id of unvisited) {
      if (dist[id] < smallest) {
        smallest = dist[id];
        current = id;
      }
    }

    if (current === null || smallest === Infinity) break;
    if (current === endNodeId) break;
    unvisited.delete(current);

    for (const edge of ROAD_GRAPH_EDGES) {
      if (blockedSet.has(edge.id)) continue;
      let neighbor: string | null = null;
      if (edge.from === current) neighbor = edge.to;
      else if (edge.to === current) neighbor = edge.from;

      if (neighbor && unvisited.has(neighbor)) {
        const alt = dist[current] + edge.distanceKm;
        if (alt < dist[neighbor]) {
          dist[neighbor] = alt;
          prevNode[neighbor] = current;
          prevEdge[neighbor] = edge;
        }
      }
    }
  }

  if (!Number.isFinite(dist[endNodeId])) {
    return {
      reachable: false,
      pathNodeIds: [],
      pathEdgeIds: [],
      totalDistanceKm: 0,
      blockedEdgesEncountered: blockedEdgeIds.length,
      steps: [],
    };
  }

  const pathNodeIds: string[] = [];
  const pathEdgeIds: string[] = [];
  const steps: DijkstraResult['steps'] = [];
  let cursor: string | null = endNodeId;

  while (cursor) {
    const currentId: string = cursor;
    pathNodeIds.unshift(currentId);
    const e: RoadGraphEdge | null = prevEdge[currentId] ?? null;
    const p: string | null = prevNode[currentId] ?? null;
    if (e && p) {
      pathEdgeIds.unshift(e.id);
      const fromObj = ROAD_GRAPH_NODES.find((n) => n.id === p);
      const toObj = ROAD_GRAPH_NODES.find((n) => n.id === currentId);
      steps.unshift({
        fromLabel: fromObj?.label ?? p,
        toLabel: toObj?.label ?? currentId,
        roadName: e.roadName,
        distanceKm: e.distanceKm,
      });
    }
    cursor = p;
  }

  return {
    reachable: true,
    pathNodeIds,
    pathEdgeIds,
    totalDistanceKm: Number(dist[endNodeId].toFixed(2)),
    blockedEdgesEncountered: blockedEdgeIds.length,
    steps,
  };
}

/**
 * Agent 02 photogrammetry & geolocation projection calculator.
 * Enforces positional uncertainty guardrails and never claims <= 10 m validated accuracy
 * without external GCP/reference RMSE verification.
 */
export function computeAgent2Photogrammetry(
  meta: CameraGpsMetadata
): Agent2PhotogrammetryResult {
  const lat = parseFloat(meta.latitude);
  const lon = parseFloat(meta.longitude);
  const alt = parseFloat(meta.altitudeMeters);
  const pitch = parseFloat(meta.pitchDegrees);
  const focal = parseFloat(meta.focalLengthMm);
  const sensorW = parseFloat(meta.sensorWidthMm);

  const hasValidGps =
    meta.hasGps &&
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    Math.abs(lat) <= MAX_LATITUDE_DEG &&
    Math.abs(lon) <= MAX_LONGITUDE_DEG;
  const hasAltitude = Number.isFinite(alt) && alt > 0;
  const hasOptics =
    Number.isFinite(focal) &&
    focal > 0 &&
    Number.isFinite(sensorW) &&
    sensorW > 0 &&
    meta.imageWidthPx > 0;

  let gsdCmPerPixel: number | null = null;
  let groundSwathWidthM: number | null = null;
  let groundSwathHeightM: number | null = null;
  let nadirOffsetEstimateM: number | null = null;

  if (hasAltitude && hasOptics) {
    const pitchRad = Number.isFinite(pitch)
      ? (Math.min(MAX_OBLIQUE_PITCH_DEG, Math.abs(pitch)) * Math.PI) / 180
      : 0;
    const slantRange = alt / Math.cos(pitchRad);
    // GSD (m/px) = (SlantRange * sensorWidthMm) / (focalLengthMm * imageWidthPx)
    const gsdM = (slantRange * sensorW) / (focal * meta.imageWidthPx);
    gsdCmPerPixel = Number((gsdM * CM_PER_METER).toFixed(2));
    groundSwathWidthM = Number((gsdM * meta.imageWidthPx).toFixed(1));
    groundSwathHeightM = Number((gsdM * meta.imageHeightPx).toFixed(1));
    if (Number.isFinite(pitch) && Math.abs(pitch) > 0) {
      nadirOffsetEstimateM = Number((alt * Math.tan(pitchRad)).toFixed(1));
    } else {
      nadirOffsetEstimateM = 0;
    }
  }

  const hasSufficientReference =
    meta.referenceDatumAvailable &&
    meta.gcpCount >= MIN_GCP_FOR_PROJECTION &&
    hasValidGps &&
    hasAltitude &&
    hasOptics;

  let accuracyStatusBanner = 'REFERENCE DATA REQUIRED — ACCURACY NOT VALIDATED';
  let positionalUncertaintyLabel = 'Unvalidated (No ground control / reference survey)';

  if (hasSufficientReference) {
    const estimatedHorizontalErrorM = Math.max(
      MIN_UNSURVEYED_ERROR_M,
      Math.round(
        (gsdCmPerPixel ?? DEFAULT_GSD_FALLBACK_CM) * GSD_ERROR_MULTIPLIER +
          (nadirOffsetEstimateM ?? 0) * NADIR_ERROR_FACTOR
      )
    );
    accuracyStatusBanner = `APPROXIMATE PROJECTION (±${estimatedHorizontalErrorM}m Unsurveyed Estimate)`;
    positionalUncertaintyLabel = `±${estimatedHorizontalErrorM}m estimated horizontal uncertainty (requires field RMSE check)`;
  } else if (hasValidGps) {
    positionalUncertaintyLabel =
      'Unvalidated single-frame sensor GPS only (typical uncorrected drift ±15m–50m+ depending on terrain & tilt)';
  }

  const explanationParts: string[] = [];
  if (!hasValidGps) {
    explanationParts.push(
      'No valid GPS EXIF/telemetry coordinates supplied. Exact latitude/longitude cannot be extracted from image pixels alone.'
    );
  } else {
    explanationParts.push(
      `Sensor center telemetry provided (${lat.toFixed(5)}, ${lon.toFixed(5)}).`
    );
  }

  if (hasAltitude && hasOptics && gsdCmPerPixel !== null) {
    explanationParts.push(
      `Pinhole ground projection at ${alt}m AGL gives ~${gsdCmPerPixel} cm/px GSD and ~${groundSwathWidthM}m × ${groundSwathHeightM}m footprint.`
    );
  } else {
    explanationParts.push(
      'Camera altitude or sensor optics parameters incomplete; ground footprint cannot be computed.'
    );
  }

  if (!meta.referenceDatumAvailable || meta.gcpCount < MIN_GCP_FOR_PROJECTION) {
    explanationParts.push(
      'Fewer than 3 Ground Control Points (GCPs) or missing DEM/reference orthomosaic — positional accuracy is NOT validated.'
    );
  }

  return {
    coordinatesStatus: hasValidGps ? 'ESTIMATED_FROM_TELEMETRY' : 'INSUFFICIENT_TELEMETRY',
    estimatedLat: hasValidGps ? lat : null,
    estimatedLon: hasValidGps ? lon : null,
    gsdCmPerPixel,
    groundSwathWidthM,
    groundSwathHeightM,
    nadirOffsetEstimateM,
    positionalUncertaintyLabel,
    accuracyValidated: false, // Never falsely assert <=10m validated accuracy without real external RMSE survey
    accuracyStatusBanner,
    explanation: explanationParts.join(' '),
    inputsEvaluated: {
      hasGps: hasValidGps,
      hasAltitude,
      hasCameraOptics: hasOptics,
      gcpCount: meta.gcpCount,
      referenceDatumAvailable: meta.referenceDatumAvailable,
    },
  };
}

export interface SampleImageryPreset {
  id: string;
  label: string;
  locationName: string;
  disasterType: DisasterType;
  imageModality: ImageModality;
  imageUrl: string;
  defaultNotes: string;
  suggestedMeta: Partial<CameraGpsMetadata>;
}

export const SAMPLE_IMAGERY_PRESETS: SampleImageryPreset[] = [
  {
    id: 'sample-uav-corridor',
    label: 'UAV Nadir — River Corridor Overflow (Sample)',
    locationName: 'Manapakkam',
    disasterType: 'Flood',
    imageModality: 'UAV',
    imageUrl: '/src/assets/images/sample_uav_flood_corridor_1796102380853.jpg',
    defaultNotes: 'Sample UAV demonstration frame showing overbank floodwater along an urban river corridor and bridge approaches.',
    suggestedMeta: {
      hasGps: false,
      altitudeMeters: '120',
      pitchDegrees: '5',
      focalLengthMm: '8.8',
      sensorWidthMm: '13.2',
      gcpCount: 0,
      referenceDatumAvailable: false,
    },
  },
  {
    id: 'sample-road-blockage',
    label: 'UAV Oblique — Arterial Road & Debris Blockage (Sample)',
    locationName: 'Saidapet',
    disasterType: 'Cyclone',
    imageModality: 'UAV',
    imageUrl: '/src/assets/images/sample_bridge_road_blockage_1796102380811.jpg',
    defaultNotes: 'Sample oblique drone reconnaissance frame showing fallen vegetation debris and standing water on a bridge approach.',
    suggestedMeta: {
      hasGps: false,
      altitudeMeters: '85',
      pitchDegrees: '32',
      focalLengthMm: '8.8',
      sensorWidthMm: '13.2',
      gcpCount: 0,
      referenceDatumAvailable: false,
    },
  },
  {
    id: 'sample-sat-reservoir',
    label: 'Optical Satellite — Reservoir & Spillway Release (Sample)',
    locationName: 'Chembarambakkam Reservoir',
    disasterType: 'Flood',
    imageModality: 'Optical',
    imageUrl: '/src/assets/images/sample_reservoir_spillway_1796102381408.jpg',
    defaultNotes: 'Sample high-altitude optical frame over reservoir dam, spillway discharge channel, and downstream basin.',
    suggestedMeta: {
      hasGps: false,
      altitudeMeters: '500000',
      pitchDegrees: '0',
      focalLengthMm: '1200',
      sensorWidthMm: '36',
      gcpCount: 0,
      referenceDatumAvailable: false,
    },
  },
];

export function buildDemonstrationFallbackAssessment(
  disasterType: DisasterType,
  imageModality: ImageModality,
  locationName: string
): Agent1VisionAssessment {
  return {
    visualSummary: `DEMONSTRATION ANALYSIS ONLY (Gemini API unavailable — these sample findings do NOT come from analyzing your uploaded pixels). Simulated ${imageModality} template for ${disasterType} reconnaissance near ${locationName}.`,
    severityEstimate: 'Moderate (Sample Placeholder)',
    confidenceLevel: 'Not Applicable — Demonstration Sample',
    confidenceRationale:
      'Live Gemini multimodal inference was unavailable; displaying a static demonstration template rather than image-derived findings.',
    visibleWaterIndicators: {
      detected: true,
      extentDescription:
        'Sample template: simulated turbid water encroachment along low-lying drainage margins and road shoulders.',
      estimatedCoveragePercent: 0,
    },
    structuralDamageIndicators: {
      detected: false,
      findings: [
        'Sample template: no verified structural collapse reported; requires live Gemini or human visual inspection.',
      ],
    },
    roadAndAccessObstructions: {
      detected: true,
      findings: [
        'Sample template: potential standing water / debris bottleneck along secondary access lanes (unverified).',
      ],
    },
    detectedObjectsAndAssets: [
      'Sample template placeholder — connect GEMINI_API_KEY for real object/feature identification',
    ],
    affectedAreasSummary: `Demonstration template referencing ${locationName} corridor profile. Connect Gemini API to analyze the actual uploaded image.`,
    triageAdvisory:
      'Configure GEMINI_API_KEY on the server or perform manual analyst review before acting on imagery.',
    limitationsNote:
      'IMPORTANT: This fallback output is a static demonstration sample and was NOT generated from the uploaded image.',
  };
}
