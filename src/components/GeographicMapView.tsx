import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { AlertTriangle, ArrowRight, Layers } from 'lucide-react';
import { NavSection, ObservationRecord, ScoredZone } from '../types/disaster';
import {
  ADYAR_RIVER_POLYLINE,
  ROAD_GRAPH_EDGES,
  ROAD_GRAPH_NODES,
  SIMULATED_RISK_POLYGONS,
} from '../data/adyarCorridorData';
import { getRiskStyle } from './AtlasMotifs';
import { MapLegendInspector } from './map/MapLegendInspector';
import { MapLayerFilter, SurveySheetFallback } from './map/SurveySheetFallback';

interface GeographicMapViewProps {
  scoredZones: ScoredZone[];
  latestObservation: ObservationRecord | null;
  blockedRoadIds: string[];
  onNavigate: (section: NavSection) => void;
}

const ADYAR_MAP_CENTER: [number, number] = [13.005, 80.178];
const DEFAULT_MAP_ZOOM = 12;
const FLY_TO_STATION_ZOOM = 13;
const TILE_ERROR_FALLBACK_THRESHOLD = 4;

const FILTER_BUTTONS: { id: MapLayerFilter; label: string }[] = [
  { id: 'all', label: 'All Layers' },
  { id: 'flood-risk', label: 'Flood-Risk Zones' },
  { id: 'infrastructure', label: 'Infrastructure' },
  { id: 'rescue-priorities', label: 'Rescue Priorities' },
  { id: 'observations', label: 'Observations' },
];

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
  const [selectedZoneId, setSelectedZoneId] = useState<string>(() => scoredZones[0]?.id ?? '');

  const selectedZone = useMemo(
    () => scoredZones.find((z) => z.id === selectedZoneId) ?? scoredZones[0] ?? null,
    [scoredZones, selectedZoneId]
  );

  const handleSelectZone = useCallback((zone: ScoredZone) => {
    setSelectedZoneId(zone.id);
    leafletMapRef.current?.flyTo([zone.lat, zone.lng], FLY_TO_STATION_ZOOM, { duration: 0.6 });
  }, []);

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
      center: ADYAR_MAP_CENTER,
      zoom: DEFAULT_MAP_ZOOM,
      zoomControl: true,
    });

    const tileLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    });

    let failedTiles = 0;
    tileLayer.on('tileerror', () => {
      failedTiles += 1;
      if (failedTiles >= TILE_ERROR_FALLBACK_THRESHOLD) {
        setTileLoadError(true);
        setViewMode('schematic');
      }
    });

    tileLayer.addTo(map);
    const group = L.layerGroup().addTo(map);

    leafletMapRef.current = map;
    layerGroupRef.current = group;

    const resizeTimer = setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      clearTimeout(resizeTimer);
      map.remove();
      leafletMapRef.current = null;
      layerGroupRef.current = null;
    };
  }, [viewMode]);

  useEffect(() => {
    const group = layerGroupRef.current;
    if (!group || viewMode !== 'leaflet') return;

    group.clearLayers();

    L.polyline(ADYAR_RIVER_POLYLINE, {
      color: '#2F8F83',
      weight: 5,
      opacity: 0.92,
    })
      .bindPopup(
        `<div style="font-family:'Bricolage Grotesque',sans-serif; min-width:190px;">
          <div style="font-family:'JetBrains Mono',monospace; font-size:11px; text-transform:uppercase; color:#1B5E56; font-weight:700;">HYDROLOGY · DEMO</div>
          <div style="font-family:'Fraunces',serif; font-size:15px; font-weight:800; margin-top:2px;">Adyar River Corridor</div>
          <div style="font-family:'JetBrains Mono',monospace; font-size:11px; margin-top:4px;">Approximate basin alignment (Chembarambakkam to Estuary)</div>
        </div>`
      )
      .addTo(group);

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
            <div style="font-family:'JetBrains Mono',monospace; font-size:11px; text-transform:uppercase; color:${isBlocked ? '#9E210F' : '#5B554B'}; font-weight:700;">${
              isBlocked ? 'SIMULATED BLOCKED ROAD' : 'DEMO ROAD LINK'
            }</div>
            <div style="font-family:'Fraunces',serif; font-size:14px; font-weight:700;">${edge.roadName}</div>
            <div style="font-family:'JetBrains Mono',monospace; font-size:11px; margin-top:3px;">DIST: ${edge.distanceKm} KM</div>
          </div>`
        )
        .addTo(group);
    });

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
              <div style="font-family:'JetBrains Mono',monospace; font-size:11px; text-transform:uppercase; color:#9E210F; font-weight:700;">SIMULATED OVERLAY · ${rs.label}</div>
              <div style="font-family:'Fraunces',serif; font-size:15px; font-weight:800; margin-top:2px;">${poly.name}</div>
              <div style="font-family:'JetBrains Mono',monospace; font-size:11px; margin-top:4px;">SCORE: <b>${score}/100</b></div>
              <div style="font-family:'JetBrains Mono',monospace; font-size:11px; margin-top:4px; opacity:0.85;">Not a verified live flood contour.</div>
            </div>`
          )
          .addTo(group);
      });
    }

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
        const m = L.marker([zone.lat + 0.0024, zone.lng - 0.0022], { icon: diamondIcon });
        m.on('click', () => setSelectedZoneId(zone.id));
        m.bindPopup(
          `<div style="font-family:'Bricolage Grotesque',sans-serif; min-width:210px;">
            <div style="font-family:'JetBrains Mono',monospace; font-size:11px; text-transform:uppercase; color:#8C432B; font-weight:700;">INFRASTRUCTURE · DEMO MARKER</div>
            <div style="font-family:'Fraunces',serif; font-size:15px; font-weight:800; margin-top:2px;">${zone.keyFacilities[0]}</div>
            <div style="font-family:'JetBrains Mono',monospace; font-size:11px; margin-top:4px;">SECTOR: ${zone.name}</div>
            <div style="font-family:'JetBrains Mono',monospace; font-size:11px; margin-top:2px;">LIVE CAPACITY: ${zone.hospitalCapacityStatus}</div>
          </div>`
        ).addTo(group);
      });
    }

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
        m.on('click', () => setSelectedZoneId(zone.id));
        m.bindPopup(
          `<div style="font-family:'Bricolage Grotesque',sans-serif; min-width:220px;">
            <div style="font-family:'JetBrains Mono',monospace; font-size:11px; text-transform:uppercase; color:#9E210F; font-weight:700;">SIMULATED PRIORITY · ${rs.label}</div>
            <div style="font-family:'Fraunces',serif; font-size:16px; font-weight:800; margin-top:2px;">${zone.name}</div>
            <div style="font-family:'JetBrains Mono',monospace; font-size:11px; margin-top:4px;">SCORE: <b>${zone.computedScore}/100</b> · ${zone.priorityTier}</div>
            <div style="font-family:'JetBrains Mono',monospace; font-size:11px; margin-top:2px;">ACCESS: ${zone.accessibilityStatus}</div>
            <div style="font-family:'JetBrains Mono',monospace; font-size:11px; margin-top:2px;">GAUGE: ${zone.liveGaugeStatus}</div>
          </div>`
        ).addTo(group);
      });
    }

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
              <div style="font-family:'JetBrains Mono',monospace; font-size:11px; text-transform:uppercase; color:#2B2D6E; font-weight:700;">${
                latestObservation.isDemonstrationFallback
                  ? 'DEMO SAMPLE OBSERVATION'
                  : 'USER OBSERVATION + AI ESTIMATE'
              }</div>
              <div style="font-family:'Fraunces',serif; font-size:15px; font-weight:800; margin-top:2px;">${latestObservation.locationName}</div>
              <div style="font-family:'JetBrains Mono',monospace; font-size:11px; margin-top:4px;">${latestObservation.disasterType} (${latestObservation.imageModality})</div>
              <div style="font-family:'JetBrains Mono',monospace; font-size:11px; margin-top:2px;">SEVERITY: ${latestObservation.agent1.severityEstimate}</div>
            </div>`
          )
          .addTo(group);
      }
    }
  }, [activeFilter, scoredZones, latestObservation, blockedRoadIds, viewMode]);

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
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Layer Controls & Map Mode Bar */}
      <div className="atlas-card-deep p-3 flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Map layer filters" className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase text-[var(--text-primary)] mr-2">
            <Layers className="w-3.5 h-3.5 text-[var(--monsoon-indigo)]" aria-hidden="true" />
            Layers:
          </span>
          {FILTER_BUTTONS.map((btn, idx) => (
            <button
              key={btn.id}
              type="button"
              role="tab"
              aria-selected={activeFilter === btn.id}
              onClick={() => setActiveFilter(btn.id)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                  e.preventDefault();
                  const next = FILTER_BUTTONS[(idx + 1) % FILTER_BUTTONS.length];
                  setActiveFilter(next.id);
                  const tabs = e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
                  tabs?.[(idx + 1) % FILTER_BUTTONS.length]?.focus();
                } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                  e.preventDefault();
                  const prevIdx = (idx - 1 + FILTER_BUTTONS.length) % FILTER_BUTTONS.length;
                  setActiveFilter(FILTER_BUTTONS[prevIdx].id);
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
            <AlertTriangle className="w-4 h-4 text-[var(--alert-text)] shrink-0" aria-hidden="true" />
            <span>
              OpenStreetMap tiles could not load in this environment. Switched automatically to the
              offline Survey Sheet Fallback.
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
        <div className="xl:col-span-8 atlas-card overflow-hidden">
          <div className="px-4 py-2 border-b-2 border-[var(--border-ink)] bg-[var(--bg-surface-deep)] flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--text-primary)]">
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
              <div className="pointer-events-none absolute bottom-3 left-3 z-[400] bg-[var(--bg-surface)] border-2 border-[var(--border-ink)] px-2.5 py-1.5 shadow-[3px_3px_0_var(--shadow-ink)]">
                <div className="font-mono text-[11px] font-bold uppercase text-[var(--text-primary)] mb-1">
                  Approx. Scale (Demo)
                </div>
                <div className="flex items-center">
                  <div className="w-8 h-1.5 bg-[var(--border-ink)] border border-[var(--border-ink)]" />
                  <div className="w-8 h-1.5 bg-[var(--bg-surface)] border border-[var(--border-ink)]" />
                  <div className="w-8 h-1.5 bg-[var(--border-ink)] border border-[var(--border-ink)]" />
                </div>
                <div className="flex justify-between font-mono text-[11px] text-[var(--text-secondary)] mt-0.5">
                  <span>0</span>
                  <span>2</span>
                  <span>4 km</span>
                </div>
              </div>
            </div>
          ) : (
            <SurveySheetFallback
              scoredZones={scoredZones}
              activeFilter={activeFilter}
              selectedZone={selectedZone}
              onSelectZone={handleSelectZone}
            />
          )}

          <div className="px-4 py-3 border-t-2 border-[var(--border-ink)] bg-[var(--bg-surface-deep)] flex flex-wrap items-center gap-5 font-mono text-[11px] uppercase">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-5 h-1 bg-[var(--verdigris)] inline-block" aria-hidden="true" />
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

        <MapLegendInspector
          scoredZones={scoredZones}
          selectedZone={selectedZone}
          onJumpToZone={handleSelectZone}
        />
      </div>
    </div>
  );
};
