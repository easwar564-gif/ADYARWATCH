import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  Layers,
  Map as MapIcon,
  AlertTriangle,
  ArrowRight,
  Info,
} from 'lucide-react';
import {
  NavSection,
  ObservationRecord,
  ScoredZone,
} from '../types/disaster';
import {
  ADYAR_RIVER_POLYLINE,
  ROAD_GRAPH_EDGES,
  ROAD_GRAPH_NODES,
  SIMULATED_RISK_POLYGONS,
} from '../data/adyarCorridorData';
import {
  ProvenanceTag,
  RiskScoreSwatch,
  SheetCornerMarks,
  getRiskStyle,
} from './AtlasMotifs';

type MapLayerFilter =
  | 'all'
  | 'flood-risk'
  | 'infrastructure'
  | 'rescue-priorities'
  | 'observations';

interface GeographicMapViewProps {
  scoredZones: ScoredZone[];
  latestObservation: ObservationRecord | null;
  blockedRoadIds: string[];
  onNavigate: (section: NavSection) => void;
}

export const GeographicMapView: React.FC<GeographicMapViewProps> = ({
  scoredZones,
  latestObservation,
  blockedRoadIds,
  onNavigate,
}) => {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const leafletMapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  const [activeFilter, setActiveFilter] = useState<MapLayerFilter>('all');
  const [viewMode, setViewMode] = useState<'leaflet' | 'schematic'>('leaflet');
  const [tileLoadError, setTileLoadError] = useState<boolean>(false);
  const [selectedZone, setSelectedZone] = useState<ScoredZone | null>(
    () => scoredZones[0] ?? null
  );

  // Initialize Leaflet map with warm sepia-filtered OpenStreetMap tiles (via .atlas-map-tiles)
  useEffect(() => {
    if (viewMode !== 'leaflet') {
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
        layerGroupRef.current = null;
      }
      return;
    }

    if (!mapContainerRef.current || leafletMapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [13.005, 80.178],
      zoom: 12,
      zoomControl: true,
    });

    const tileLayer = L.tileLayer(
      'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
      }
    );

    let failedTiles = 0;
    tileLayer.on('tileerror', () => {
      failedTiles += 1;
      if (failedTiles >= 4) {
        setTileLoadError(true);
        setViewMode('schematic');
      }
    });

    tileLayer.addTo(map);
    const group = L.layerGroup().addTo(map);

    leafletMapRef.current = map;
    layerGroupRef.current = group;

    setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      map.remove();
      leafletMapRef.current = null;
      layerGroupRef.current = null;
    };
  }, [viewMode]);

  // Render custom cartographic markers and hatched polygons
  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group || viewMode !== 'leaflet') return;

    group.clearLayers();

    // River corridor line in Verdigris (#2F8F83)
    L.polyline(ADYAR_RIVER_POLYLINE, {
      color: '#2F8F83',
      weight: 5,
      opacity: 0.92,
    })
      .bindPopup(
        `<div style="font-family:'Bricolage Grotesque',sans-serif; min-width:190px;">
          <div style="font-family:'JetBrains Mono',monospace; font-size:9px; text-transform:uppercase; color:#2F8F83; font-weight:700;">HYDROLOGY · DEMO</div>
          <div style="font-family:'Fraunces',serif; font-size:15px; font-weight:800; margin-top:2px;">Adyar River Corridor</div>
          <div style="font-family:'JetBrains Mono',monospace; font-size:10px; margin-top:4px;">Approximate basin alignment (Chembarambakkam to Estuary)</div>
        </div>`
      )
      .addTo(group);

    // Sample Road Graph edges
    ROAD_GRAPH_EDGES.forEach((edge) => {
      const fromNode = ROAD_GRAPH_NODES.find((n) => n.id === edge.from);
      const toNode = ROAD_GRAPH_NODES.find((n) => n.id === edge.to);
      if (!fromNode || !toNode) return;
      const isBlocked = blockedRoadIds.includes(edge.id);
      L.polyline(
        [
          [fromNode.lat, fromNode.lng],
          [toNode.lat, toNode.lng],
        ],
        {
          color: isBlocked ? '#D6361F' : '#5B554B',
          weight: isBlocked ? 3.5 : 1.8,
          opacity: isBlocked ? 0.95 : 0.6,
          dashArray: isBlocked ? '6 5' : undefined,
        }
      )
        .bindPopup(
          `<div style="font-family:'Bricolage Grotesque',sans-serif;">
            <div style="font-family:'JetBrains Mono',monospace; font-size:9px; text-transform:uppercase; color:${isBlocked ? '#D6361F' : '#5B554B'}; font-weight:700;">${
              isBlocked ? 'SIMULATED BLOCKED ROAD' : 'DEMO ROAD LINK'
            }</div>
            <div style="font-family:'Fraunces',serif; font-size:14px; font-weight:700;">${edge.roadName}</div>
            <div style="font-family:'JetBrains Mono',monospace; font-size:10px; margin-top:3px;">DIST: ${edge.distanceKm} KM</div>
          </div>`
        )
        .addTo(group);
    });

    // Layer: Flood-risk zones (Sand -> Turmeric -> Vermilion -> Aubergine)
    if (activeFilter === 'all' || activeFilter === 'flood-risk') {
      SIMULATED_RISK_POLYGONS.forEach((poly) => {
        const zone = scoredZones.find((z) => z.id === poly.zoneId);
        const score = zone?.computedScore ?? 65;
        const rs = getRiskStyle(score);

        L.polygon(poly.coords, {
          color: '#1C1A17',
          weight: 1.5,
          dashArray: '4 3',
          fillColor: rs.color,
          fillOpacity: 0.36,
        })
          .bindPopup(
            `<div style="font-family:'Bricolage Grotesque',sans-serif; min-width:200px;">
              <div style="font-family:'JetBrains Mono',monospace; font-size:9px; text-transform:uppercase; color:#D6361F; font-weight:700;">SIMULATED OVERLAY · ${rs.label}</div>
              <div style="font-family:'Fraunces',serif; font-size:15px; font-weight:800; margin-top:2px;">${poly.name}</div>
              <div style="font-family:'JetBrains Mono',monospace; font-size:11px; margin-top:4px;">SCORE: <b>${score}/100</b></div>
              <div style="font-family:'JetBrains Mono',monospace; font-size:9px; margin-top:4px; opacity:0.8;">Not a verified live flood contour.</div>
            </div>`
          )
          .addTo(group);
      });
    }

    // Layer: Infrastructure markers (Clay Diamonds)
    if (activeFilter === 'all' || activeFilter === 'infrastructure') {
      scoredZones.forEach((zone) => {
        const diamondIcon = L.divIcon({
          className: '',
          iconSize: [18, 18],
          iconAnchor: [9, 9],
          html: `<svg width="18" height="18" viewBox="0 0 18 18" aria-label="Infrastructure marker">
            <polygon points="9,1 17,9 9,17 1,9" fill="#B5654A" stroke="#1C1A17" stroke-width="2"/>
          </svg>`,
        });
        const m = L.marker([zone.lat + 0.0024, zone.lng - 0.0022], {
          icon: diamondIcon,
        });
        m.on('click', () => setSelectedZone(zone));
        m.bindPopup(
          `<div style="font-family:'Bricolage Grotesque',sans-serif; min-width:210px;">
            <div style="font-family:'JetBrains Mono',monospace; font-size:9px; text-transform:uppercase; color:#B5654A; font-weight:700;">INFRASTRUCTURE · DEMO MARKER</div>
            <div style="font-family:'Fraunces',serif; font-size:15px; font-weight:800; margin-top:2px;">${zone.keyFacilities[0]}</div>
            <div style="font-family:'JetBrains Mono',monospace; font-size:10px; margin-top:4px;">SECTOR: ${zone.name}</div>
            <div style="font-family:'JetBrains Mono',monospace; font-size:10px; margin-top:2px;">LIVE CAPACITY: ${zone.hospitalCapacityStatus}</div>
          </div>`
        ).addTo(group);
      });
    }

    // Layer: Rescue Priority locations (Vermilion / Aubergine / Turmeric Triangles)
    if (activeFilter === 'all' || activeFilter === 'rescue-priorities') {
      scoredZones.forEach((zone) => {
        const rs = getRiskStyle(zone.computedScore);
        const triangleIcon = L.divIcon({
          className: '',
          iconSize: [22, 22],
          iconAnchor: [11, 11],
          html: `<svg width="22" height="22" viewBox="0 0 22 22" aria-label="Rescue priority marker">
            <polygon points="11,2 20,19 2,19" fill="${rs.color}" stroke="#1C1A17" stroke-width="2"/>
          </svg>`,
        });
        const m = L.marker([zone.lat, zone.lng], { icon: triangleIcon });
        m.on('click', () => setSelectedZone(zone));
        m.bindPopup(
          `<div style="font-family:'Bricolage Grotesque',sans-serif; min-width:220px;">
            <div style="font-family:'JetBrains Mono',monospace; font-size:9px; text-transform:uppercase; color:#D6361F; font-weight:700;">SIMULATED PRIORITY · ${rs.label}</div>
            <div style="font-family:'Fraunces',serif; font-size:16px; font-weight:800; margin-top:2px;">${zone.name}</div>
            <div style="font-family:'JetBrains Mono',monospace; font-size:11px; margin-top:4px;">SCORE: <b>${zone.computedScore}/100</b> · ${zone.priorityTier}</div>
            <div style="font-family:'JetBrains Mono',monospace; font-size:10px; margin-top:2px;">ACCESS: ${zone.accessibilityStatus}</div>
            <div style="font-family:'JetBrains Mono',monospace; font-size:10px; margin-top:2px;">GAUGE: ${zone.liveGaugeStatus}</div>
          </div>`
        ).addTo(group);
      });
    }

    // Layer: Observations (Indigo Circle with Inner Ring)
    if (activeFilter === 'all' || activeFilter === 'observations') {
      if (latestObservation) {
        const obsLat =
          latestObservation.agent2.estimatedLat ??
          scoredZones.find((z) => z.name === latestObservation.locationName)?.lat ??
          13.0124;
        const obsLng =
          latestObservation.agent2.estimatedLon ??
          scoredZones.find((z) => z.name === latestObservation.locationName)?.lng ??
          80.1758;

        const obsIcon = L.divIcon({
          className: '',
          iconSize: [22, 22],
          iconAnchor: [11, 11],
          html: `<svg width="22" height="22" viewBox="0 0 22 22" aria-label="Observation marker">
            <circle cx="11" cy="11" r="9" fill="#FAF5EB" stroke="#2B2D6E" stroke-width="3"/>
            <circle cx="11" cy="11" r="4" fill="#2B2D6E"/>
          </svg>`,
        });

        L.marker([obsLat - 0.002, obsLng + 0.0022], { icon: obsIcon })
          .bindPopup(
            `<div style="font-family:'Bricolage Grotesque',sans-serif; min-width:210px;">
              <div style="font-family:'JetBrains Mono',monospace; font-size:9px; text-transform:uppercase; color:#2B2D6E; font-weight:700;">${
                latestObservation.isDemonstrationFallback
                  ? 'DEMO SAMPLE OBSERVATION'
                  : 'USER OBSERVATION + AI ESTIMATE'
              }</div>
              <div style="font-family:'Fraunces',serif; font-size:15px; font-weight:800; margin-top:2px;">${latestObservation.locationName}</div>
              <div style="font-family:'JetBrains Mono',monospace; font-size:10px; margin-top:4px;">${latestObservation.disasterType} (${latestObservation.imageModality})</div>
              <div style="font-family:'JetBrains Mono',monospace; font-size:10px; margin-top:2px;">SEVERITY: ${latestObservation.agent1.severityEstimate}</div>
            </div>`
          )
          .addTo(group);
      }
    }
  }, [activeFilter, scoredZones, latestObservation, blockedRoadIds, viewMode]);

  const filterButtons: { id: MapLayerFilter; label: string }[] = [
    { id: 'all', label: 'All Layers' },
    { id: 'flood-risk', label: 'Flood-Risk Zones' },
    { id: 'infrastructure', label: 'Infrastructure' },
    { id: 'rescue-priorities', label: 'Rescue Priorities' },
    { id: 'observations', label: 'Observations' },
  ];

  const projectToSvg = (lat: number, lng: number) => {
    const minLat = 12.955;
    const maxLat = 13.038;
    const minLng = 80.05;
    const maxLng = 80.285;
    const x = ((lng - minLng) / (maxLng - minLng)) * 740 + 30;
    const y = ((maxLat - lat) / (maxLat - minLat)) * 360 + 30;
    return { x, y };
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--monsoon-indigo)] font-bold">
            STATION 04 · CARTOGRAPHIC FIELD SURVEY
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-[var(--text-primary)] mt-1">
            Adyar River Corridor Geographic Atlas
          </h1>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('rescue')}
          className="atlas-btn-primary px-4 py-2 text-xs font-mono uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <span>Station 05 · Rescue &amp; Routes</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Layer Controls & Map Mode Bar */}
      <div className="atlas-card-deep p-3 flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Map layer filters"
          className="flex flex-wrap items-center gap-1.5"
        >
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-[var(--text-primary)] mr-2">
            <Layers className="w-3.5 h-3.5 text-[var(--monsoon-indigo)]" aria-hidden="true" />
            Layers:
          </span>
          {filterButtons.map((btn, idx) => (
            <button
              key={btn.id}
              type="button"
              role="tab"
              aria-selected={activeFilter === btn.id}
              onClick={() => setActiveFilter(btn.id)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                  e.preventDefault();
                  const next = filterButtons[(idx + 1) % filterButtons.length];
                  setActiveFilter(next.id);
                  const tabs = e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
                  tabs?.[(idx + 1) % filterButtons.length]?.focus();
                } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                  e.preventDefault();
                  const prevIdx = (idx - 1 + filterButtons.length) % filterButtons.length;
                  setActiveFilter(filterButtons[prevIdx].id);
                  const tabs = e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
                  tabs?.[prevIdx]?.focus();
                }
              }}
              className={`px-3 py-1.5 border-2 border-[var(--border-ink)] font-mono text-[11px] uppercase cursor-pointer whitespace-nowrap ${
                activeFilter === btn.id
                  ? 'bg-[var(--turmeric)] text-[#1C1A17] font-bold shadow-[2px_2px_0_var(--shadow-ink)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--sand)]'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5" role="group" aria-label="Map rendering mode">
          <button
            type="button"
            aria-pressed={viewMode === 'leaflet'}
            onClick={() => setViewMode('leaflet')}
            className={`px-3 py-1.5 border-2 border-[var(--border-ink)] font-mono text-[11px] uppercase cursor-pointer whitespace-nowrap ${
              viewMode === 'leaflet'
                ? 'bg-[var(--monsoon-indigo)] text-[var(--brand-contrast)] font-bold'
                : 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
            }`}
          >
            Tile Atlas
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'schematic'}
            onClick={() => setViewMode('schematic')}
            className={`px-3 py-1.5 border-2 border-[var(--border-ink)] font-mono text-[11px] uppercase cursor-pointer whitespace-nowrap ${
              viewMode === 'schematic'
                ? 'bg-[var(--monsoon-indigo)] text-[var(--brand-contrast)] font-bold'
                : 'bg-[var(--bg-surface)] text-[var(--text-primary)]'
            }`}
          >
            Survey Sheet Fallback
          </button>
        </div>
      </div>

      {tileLoadError && viewMode === 'schematic' && (
        <div
          role="status"
          aria-live="polite"
          className="atlas-card p-3 border-[var(--vermilion)] flex flex-wrap items-center justify-between gap-3 text-xs"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[var(--vermilion)] shrink-0" />
            <span>
              OpenStreetMap tiles could not load in this environment. Switched automatically to the offline Survey Sheet Fallback.
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setTileLoadError(false);
              setViewMode('leaflet');
            }}
            className="atlas-btn-secondary px-3 py-1 font-mono text-[11px] uppercase cursor-pointer"
          >
            Retry Tile Atlas
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Map Sheet Frame */}
        <div className="xl:col-span-8 atlas-card overflow-hidden">
          <div className="px-4 py-2 border-b-2 border-[var(--border-ink)] bg-[var(--bg-surface-deep)] flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--text-primary)]">
              SHEET 66 C/12 · ADYAR BASIN (13.005°N, 80.178°E)
            </span>
            <span className="atlas-stamp">SIMULATED OVERLAY</span>
          </div>

          {viewMode === 'leaflet' ? (
            <div className="relative atlas-map-tiles">
              <div
                ref={mapContainerRef}
                className="w-full h-[460px] lg:h-[520px] z-0"
                aria-label="Interactive Adyar River Corridor Atlas Map"
              />
              {/* Graphic Scale Bar Overlay */}
              <div className="pointer-events-none absolute bottom-3 left-3 z-[400] bg-[var(--bg-surface)] border-2 border-[var(--border-ink)] px-2.5 py-1.5 shadow-[3px_3px_0_var(--shadow-ink)]">
                <div className="font-mono text-[9px] font-bold uppercase text-[var(--text-primary)] mb-1">
                  Approx. Scale (Demo)
                </div>
                <div className="flex items-center">
                  <div className="w-8 h-1.5 bg-[var(--border-ink)] border border-[var(--border-ink)]" />
                  <div className="w-8 h-1.5 bg-[var(--bg-surface)] border border-[var(--border-ink)]" />
                  <div className="w-8 h-1.5 bg-[var(--border-ink)] border border-[var(--border-ink)]" />
                </div>
                <div className="flex justify-between font-mono text-[8px] text-[var(--text-secondary)] mt-0.5">
                  <span>0</span>
                  <span>2</span>
                  <span>4 km</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="w-full h-[460px] lg:h-[520px] bg-[var(--paper)] p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between font-mono text-[10px] uppercase text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-1.5 font-bold text-[var(--monsoon-indigo)]">
                  <MapIcon className="w-3.5 h-3.5" />
                  Vector Survey Sheet Fallback (Zero External Tiles Required)
                </span>
                <span>SCALE ~ 1 : 125,000</span>
              </div>

              <svg
                viewBox="0 0 800 420"
                className="w-full h-full max-h-[430px] border border-[var(--border-ink)] bg-[var(--bg-surface)]"
                role="img"
                aria-label="Survey vector map of Adyar River study locations"
              >
                {/* Survey Grid */}
                <g stroke="var(--border-ink)" strokeOpacity="0.18" strokeWidth="1" strokeDasharray="3 4">
                  <line x1="0" y1="105" x2="800" y2="105" />
                  <line x1="0" y1="210" x2="800" y2="210" />
                  <line x1="0" y1="315" x2="800" y2="315" />
                  <line x1="200" y1="0" x2="200" y2="420" />
                  <line x1="400" y1="0" x2="400" y2="420" />
                  <line x1="600" y1="0" x2="600" y2="420" />
                </g>

                {/* Hatched Flood Risk Halos */}
                {(activeFilter === 'all' || activeFilter === 'flood-risk') &&
                  scoredZones.map((z) => {
                    const pt = projectToSvg(z.lat, z.lng);
                    const rs = getRiskStyle(z.computedScore);
                    return (
                      <circle
                        key={`halo-${z.id}`}
                        cx={pt.x}
                        cy={pt.y}
                        r={30}
                        fill={`url(#${rs.patternId})`}
                        fillOpacity={0.6}
                        stroke="var(--border-ink)"
                        strokeDasharray="3 2"
                        strokeWidth={1.2}
                      />
                    );
                  })}

                {/* River Corridor in Verdigris */}
                <polyline
                  fill="none"
                  stroke="#2F8F83"
                  strokeWidth="5"
                  points={ADYAR_RIVER_POLYLINE.map(([la, ln]) => {
                    const p = projectToSvg(la, ln);
                    return `${p.x},${p.y}`;
                  }).join(' ')}
                />

                {/* Infrastructure Diamonds */}
                {(activeFilter === 'all' || activeFilter === 'infrastructure') &&
                  scoredZones.map((z) => {
                    const pt = projectToSvg(z.lat + 0.0024, z.lng - 0.0022);
                    return (
                      <polygon
                        key={`infra-${z.id}`}
                        points={`${pt.x},${pt.y - 7} ${pt.x + 7},${pt.y} ${pt.x},${pt.y + 7} ${pt.x - 7},${pt.y}`}
                        fill="#B5654A"
                        stroke="#1C1A17"
                        strokeWidth="1.5"
                      />
                    );
                  })}

                {/* Rescue Priority Triangles */}
                {scoredZones.map((z) => {
                  const pt = projectToSvg(z.lat, z.lng);
                  const rs = getRiskStyle(z.computedScore);
                  const isSel = selectedZone?.id === z.id;
                  return (
                    <g
                      key={z.id}
                      className="cursor-pointer"
                      onClick={() => setSelectedZone(z)}
                    >
                      <polygon
                        points={`${pt.x},${pt.y - 10} ${pt.x + 9},${pt.y + 7} ${pt.x - 9},${pt.y + 7}`}
                        fill={rs.color}
                        stroke="#1C1A17"
                        strokeWidth={isSel ? 2.5 : 1.5}
                      />
                      <text
                        x={pt.x}
                        y={pt.y - 15}
                        textAnchor="middle"
                        fill="var(--text-primary)"
                        fontSize="10"
                        fontFamily="JetBrains Mono, monospace"
                        fontWeight="700"
                      >
                        {z.name} ({z.computedScore})
                      </text>
                    </g>
                  );
                })}
              </svg>

              <div className="flex justify-between font-mono text-[10px] uppercase text-[var(--text-secondary)]">
                <span>Click any triangle marker to inspect study station</span>
                <span>West (Reservoir) &rarr; East (Estuary)</span>
              </div>
            </div>
          )}

          {/* Custom Map Symbol Legend */}
          <div className="px-4 py-3 border-t-2 border-[var(--border-ink)] bg-[var(--bg-surface-deep)] flex flex-wrap items-center gap-5 font-mono text-[10px] uppercase">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-5 h-1 bg-[var(--verdigris)] inline-block" />
              Adyar River
            </span>
            <span className="inline-flex items-center gap-1.5">
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                <polygon points="6,1 11,6 6,11 1,6" fill="#B5654A" stroke="#1C1A17" strokeWidth="1.5" />
              </svg>
              Infrastructure (Clay)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                <polygon points="6,1 11,11 1,11" fill="#D6361F" stroke="#1C1A17" strokeWidth="1.5" />
              </svg>
              Rescue Priority
            </span>
            <span className="inline-flex items-center gap-1.5">
              <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
                <circle cx="6" cy="6" r="4.5" fill="#FAF5EB" stroke="#2B2D6E" strokeWidth="2" />
                <circle cx="6" cy="6" r="2" fill="#2B2D6E" />
              </svg>
              Observation (Indigo)
            </span>
          </div>
        </div>

        {/* Station Legend Card Inspector */}
        <aside className="xl:col-span-4 atlas-card p-5 space-y-4">
          <SheetCornerMarks sheetLabel="MAP LEGEND CARD · SIMULATED" />
          <div className="border-b-2 border-[var(--border-ink)] pb-3 space-y-1">
            <ProvenanceTag provenance="SIMULATED_DEMO" />
            <h2 className="font-display text-2xl font-black text-[var(--text-primary)] pt-1">
              {selectedZone ? selectedZone.name : 'Select Station'}
            </h2>
            <p className="font-mono text-[10px] uppercase text-[var(--text-secondary)]">
              {selectedZone?.corridorSegment}
            </p>
          </div>

          {selectedZone && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="atlas-card-flat bg-[var(--bg-surface-deep)] p-3">
                  <div className="font-mono text-[10px] uppercase text-[var(--text-secondary)]">
                    Risk Score
                  </div>
                  <div className="mt-1">
                    <RiskScoreSwatch score={selectedZone.computedScore} />
                  </div>
                </div>
                <div className="atlas-card-flat bg-[var(--bg-surface-deep)] p-3">
                  <div className="font-mono text-[10px] uppercase text-[var(--text-secondary)]">
                    Ref Coordinates
                  </div>
                  <div className="font-mono font-bold text-[var(--text-primary)] mt-1">
                    {selectedZone.lat.toFixed(4)}, {selectedZone.lng.toFixed(4)}
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <span className="font-mono text-[10px] font-bold uppercase text-[var(--text-secondary)]">
                  Priority &amp; Access Status
                </span>
                <p className="font-semibold text-[var(--text-primary)]">
                  {selectedZone.priorityTier} · {selectedZone.accessibilityStatus}
                </p>
              </div>

              <div className="space-y-1">
                <span className="font-mono text-[10px] font-bold uppercase text-[var(--text-secondary)]">
                  Simulated Hazard Context
                </span>
                <p className="text-[var(--text-secondary)] leading-relaxed">
                  {selectedZone.hazardDescription}
                </p>
              </div>

              <div className="space-y-1">
                <span className="font-mono text-[10px] font-bold uppercase text-[var(--text-secondary)]">
                  Key Facilities (Demo Study Markers)
                </span>
                <ul className="space-y-1 text-[var(--text-primary)]">
                  {selectedZone.keyFacilities.map((f, i) => (
                    <li key={i}>• {f}</li>
                  ))}
                </ul>
              </div>

              <div className="atlas-card-flat bg-[var(--sand)]/45 p-3 space-y-1">
                <div className="font-mono text-[10px] font-bold uppercase text-[var(--text-primary)] flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-[var(--monsoon-indigo)]" />
                  <span>Unconnected External Feeds</span>
                </div>
                <p className="font-mono text-[10px] text-[var(--text-secondary)]">
                  Hospital Capacity: {selectedZone.hospitalCapacityStatus}
                </p>
                <p className="font-mono text-[10px] text-[var(--text-secondary)]">
                  River Gauge: {selectedZone.liveGaugeStatus}
                </p>
              </div>

              <div className="pt-2 border-t border-[var(--border-ink)]/25">
                <p className="font-mono text-[10px] uppercase text-[var(--text-secondary)] mb-2">
                  Jump to Study Station
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {scoredZones.map((z) => (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => {
                        setSelectedZone(z);
                        leafletMapRef.current?.flyTo([z.lat, z.lng], 13, {
                          duration: 0.6,
                        });
                      }}
                      className={`px-2 py-1 border border-[var(--border-ink)] font-mono text-[10px] uppercase cursor-pointer ${
                        selectedZone.id === z.id
                          ? 'bg-[var(--turmeric)] text-[#1C1A17] font-bold'
                          : 'bg-[var(--bg-surface-deep)] text-[var(--text-primary)] hover:bg-[var(--sand)]'
                      }`}
                    >
                      {z.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
