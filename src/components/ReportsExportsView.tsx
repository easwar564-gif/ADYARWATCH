import React, { useMemo, useState } from 'react';
import {
  FileDown,
  FileJson,
  FileSpreadsheet,
  Globe,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import {
  ObservationRecord,
  ScoredZone,
  WhatIfSimulationState,
} from '../types/disaster';
import {
  ADYAR_RIVER_POLYLINE,
  SIMULATED_RISK_POLYGONS,
} from '../data/adyarCorridorData';
import { ProvenanceTag, SheetCornerMarks } from './AtlasMotifs';

interface ReportsExportsViewProps {
  scoredZones: ScoredZone[];
  observations: ObservationRecord[];
  simulation: WhatIfSimulationState;
  onExportExecuted: (format: string) => void;
}

function triggerFileDownload(
  content: string,
  filename: string,
  mimeType: string
) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function csvEscape(val: string | number | boolean): string {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export const ReportsExportsView: React.FC<ReportsExportsViewProps> = ({
  scoredZones,
  observations,
  simulation,
  onExportExecuted,
}) => {
  const [lastDownloaded, setLastDownloaded] = useState<string | null>(null);
  const [previewTab, setPreviewTab] = useState<'json' | 'csv' | 'geojson'>('json');

  const jsonPayload = useMemo(() => {
    return JSON.stringify(
      {
        system: 'ADYARWATCH — Monsoon Atlas Disaster Command Centre',
        corridor: 'Adyar River Flood Corridor, Chennai, Tamil Nadu, India',
        exportedAt: new Date().toISOString(),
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
  }, [scoredZones, observations, simulation]);

  const csvPayload = useMemo(() => {
    const header = [
      'RecordType',
      'NameOrLocation',
      'Timestamp',
      'DisasterOrTier',
      'ComputedRiskScore',
      'AccessibilityOrConfidence',
      'Provenance',
      'SummaryOrRationale',
    ].join(',');

    const zoneRows = scoredZones.map((z) =>
      [
        'CORRIDOR_ZONE_TRIAGE',
        z.name,
        new Date().toISOString(),
        z.priorityTier,
        z.computedScore,
        z.accessibilityStatus,
        z.provenance,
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
        o.agent1.visualSummary,
      ]
        .map(csvEscape)
        .join(',')
    );

    return [header, ...zoneRows, ...obsRows].join('\n');
  }, [scoredZones, observations]);

  const geoJsonPayload = useMemo(() => {
    const riverFeature = {
      type: 'Feature',
      properties: {
        id: 'adyar-river-corridor',
        name: 'Adyar River Flood Corridor (Approximate Alignment)',
        featureType: 'corridor_centreline',
        provenance: 'SIMULATED_DEMO',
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
        },
        geometry: {
          type: 'Polygon',
          coordinates: [ring],
        },
      };
    });

    const obsPointFeatures = observations
      .filter(
        (o) =>
          o.agent2.estimatedLat !== null && o.agent2.estimatedLon !== null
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
  }, [scoredZones, observations]);

  const handleDownloadJson = () => {
    triggerFileDownload(
      jsonPayload,
      `adyarwatch-assessment-${Date.now()}.json`,
      'application/json'
    );
    setLastDownloaded('JSON Assessment Report');
    onExportExecuted('JSON');
  };

  const handleDownloadCsv = () => {
    triggerFileDownload(
      csvPayload,
      `adyarwatch-observations-${Date.now()}.csv`,
      'text/csv;charset=utf-8;'
    );
    setLastDownloaded('CSV Observations & Triage');
    onExportExecuted('CSV');
  };

  const handleDownloadGeoJson = () => {
    triggerFileDownload(
      geoJsonPayload,
      `adyarwatch-corridor-${Date.now()}.geojson`,
      'application/geo+json'
    );
    setLastDownloaded('GeoJSON Map Features');
    onExportExecuted('GeoJSON');
  };

  return (
    <div className="space-y-6">
      <div>
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--monsoon-indigo)] font-bold">
          STATION 06 · DISPATCH BUNDLES &amp; PROVENANCE LEDGER
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-black text-[var(--text-primary)] mt-1">
          Reports &amp; Data Exports
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          Generate downloadable assessment dossiers, tabular CSV logs, and GIS-ready GeoJSON layers with full simulation disclaimers.
        </p>
      </div>

      {lastDownloaded && (
        <div className="atlas-card p-3.5 border-[var(--verdigris)] flex items-center gap-2.5 text-xs">
          <CheckCircle2 className="w-4 h-4 text-[var(--verdigris)] shrink-0" />
          <span className="font-mono font-bold uppercase text-[var(--text-primary)]">
            STAMPED EXPORT COMPLETE · {lastDownloaded}
          </span>
        </div>
      )}

      {/* Three Functional Export Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="atlas-card p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <SheetCornerMarks sheetLabel="FORMAT 01 · JSON" />
            <div className="w-10 h-10 border-2 border-[var(--border-ink)] bg-[var(--turmeric)] text-[#1C1A17] flex items-center justify-center">
              <FileJson className="w-5 h-5" />
            </div>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Assessment Report (JSON)
            </h2>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Complete assessment bundle: imagery detections, photogrammetry outputs, risk weights, What-If parameters, and provenance disclaimers.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadJson}
            className="atlas-btn-primary w-full py-2.5 px-4 font-mono text-xs uppercase inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <FileDown className="w-4 h-4" />
            <span>Download JSON</span>
          </button>
        </div>

        <div className="atlas-card p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <SheetCornerMarks sheetLabel="FORMAT 02 · CSV" />
            <div className="w-10 h-10 border-2 border-[var(--border-ink)] bg-[var(--monsoon-indigo)] text-[var(--brand-contrast)] flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Observations Table (CSV)
            </h2>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              Spreadsheet-ready export of all 7 corridor triage evaluations plus session imagery observations and provenance codes.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="atlas-btn-indigo w-full py-2.5 px-4 font-mono text-xs uppercase inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <FileDown className="w-4 h-4" />
            <span>Download CSV</span>
          </button>
        </div>

        <div className="atlas-card p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <SheetCornerMarks sheetLabel="FORMAT 03 · GEOJSON" />
            <div className="w-10 h-10 border-2 border-[var(--border-ink)] bg-[var(--verdigris)] text-[#FAF5EB] flex items-center justify-center">
              <Globe className="w-5 h-5" />
            </div>
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Map Features (GeoJSON)
            </h2>
            <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
              RFC-7946 FeatureCollection with Adyar River centreline, study station points, simulated flood polygons, and geocoded frames.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadGeoJson}
            className="atlas-btn-secondary w-full py-2.5 px-4 font-mono text-xs uppercase inline-flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <FileDown className="w-4 h-4" />
            <span>Download GeoJSON</span>
          </button>
        </div>
      </section>

      {/* Four-Class Data Provenance Ledger */}
      <section className="atlas-card p-5 space-y-3">
        <h2 className="font-display text-lg font-bold text-[var(--text-primary)] flex items-center gap-2 border-b-2 border-[var(--border-ink)] pb-2.5">
          <ShieldCheck className="w-5 h-5 text-[var(--verdigris)]" />
          Data Integrity &amp; Provenance Classification
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="atlas-card-flat bg-[var(--bg-surface-deep)] p-3 space-y-2">
            <ProvenanceTag provenance="VERIFIED_EXTERNAL" />
            <p className="text-[var(--text-secondary)] leading-relaxed">
              <strong>DATA UNAVAILABLE:</strong> No live reservoir gauge, hospital bed capacity, or municipal closure feeds are connected.
            </p>
          </div>
          <div className="atlas-card-flat bg-[var(--bg-surface-deep)] p-3 space-y-2">
            <ProvenanceTag provenance="USER_OBSERVATION" />
            <p className="text-[var(--text-secondary)] leading-relaxed">
              {observations.length} operator-submitted image(s) and field observation notes logged in this session.
            </p>
          </div>
          <div className="atlas-card-flat bg-[var(--bg-surface-deep)] p-3 space-y-2">
            <ProvenanceTag provenance="AI_ESTIMATE" />
            <p className="text-[var(--text-secondary)] leading-relaxed">
              {observations.filter((o) => !o.isDemonstrationFallback).length} live Gemini multimodal assessment(s) labeled strictly as model estimates.
            </p>
          </div>
          <div className="atlas-card-flat bg-[var(--bg-surface-deep)] p-3 space-y-2">
            <ProvenanceTag provenance="SIMULATED_DEMO" />
            <p className="text-[var(--text-secondary)] leading-relaxed">
              7 corridor risk scores, sample road graph, and What-If outputs labeled as simulated demonstration data.
            </p>
          </div>
        </div>
      </section>

      {/* Live Payload Preview */}
      <section className="atlas-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-[var(--text-primary)]">
            Export Payload Inspection
          </h2>
          <div className="flex items-center gap-1.5">
            {(['json', 'csv', 'geojson'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setPreviewTab(tab)}
                className={`px-3 py-1 border-2 border-[var(--border-ink)] font-mono text-[11px] uppercase cursor-pointer ${
                  previewTab === tab
                    ? 'bg-[var(--turmeric)] text-[#1C1A17] font-bold'
                    : 'bg-[var(--bg-surface-deep)] text-[var(--text-primary)]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
        <pre className="p-4 border-2 border-[var(--border-ink)] bg-[var(--bg-surface-deep)] font-mono text-[11px] text-[var(--text-primary)] overflow-x-auto max-h-80">
          {previewTab === 'json'
            ? jsonPayload
            : previewTab === 'csv'
              ? csvPayload
              : geoJsonPayload}
        </pre>
      </section>
    </div>
  );
};
