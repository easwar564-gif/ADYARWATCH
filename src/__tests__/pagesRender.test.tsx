import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  DEFAULT_SIMULATION_STATE,
  STUDY_LOCATIONS,
  computeZoneRiskScores,
} from '../data/adyarCorridorData';
import { CommandCentreView } from '../components/CommandCentreView';
import { DisasterAssessmentView } from '../components/DisasterAssessmentView';
import { AiIntelligenceView } from '../components/AiIntelligenceView';
import { GeographicMapView } from '../components/GeographicMapView';
import { RescueOperationsView } from '../components/RescueOperationsView';
import { ReportsExportsView } from '../components/ReportsExportsView';
import App from '../App';

// Mock Leaflet cleanly for jsdom environment
vi.mock('leaflet', () => {
  const noop = () => mockLayer;
  const mockLayer = {
    addTo: noop,
    clearLayers: noop,
    bindPopup: noop,
    on: noop,
  };
  const mockMap = {
    remove: () => undefined,
    invalidateSize: () => undefined,
    flyTo: () => undefined,
  };
  return {
    default: {
      map: () => mockMap,
      tileLayer: () => ({ on: noop, addTo: noop }),
      layerGroup: () => mockLayer,
      polyline: () => mockLayer,
      polygon: () => mockLayer,
      marker: () => mockLayer,
      divIcon: () => ({}),
    },
  };
});

describe('Main Page Render Smoke Tests', () => {
  const scoredZones = computeZoneRiskScores(
    STUDY_LOCATIONS,
    DEFAULT_SIMULATION_STATE
  );
  const noop = () => undefined;

  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ geminiConfigured: false }),
      })
    );
  });

  it('mounts App with skip-to-content link and masthead without errors', async () => {
    render(<App />);
    expect(screen.getByText('Skip to content')).toBeInTheDocument();
    expect(screen.getByText('ADYARWATCH')).toBeInTheDocument();
    expect(await screen.findByText('DEMO FALLBACK')).toBeInTheDocument();
  });

  it('mounts CommandCentreView without errors', () => {
    render(
      <CommandCentreView
        scoredZones={scoredZones}
        observations={[]}
        geminiConfigured={false}
        simulation={DEFAULT_SIMULATION_STATE}
        onNavigate={noop}
      />
    );
    expect(
      screen.getByText('FROM DISASTER IMAGERY TO ACTIONABLE RESCUE INTELLIGENCE.')
    ).toBeInTheDocument();
    expect(
      screen.getByText('How It Works — From Imagery to Rescue Priority')
    ).toBeInTheDocument();
  });

  it('mounts DisasterAssessmentView without errors', () => {
    render(
      <DisasterAssessmentView
        latestObservation={null}
        onAssessmentComplete={noop}
        onNavigate={noop}
      />
    );
    expect(
      screen.getByText('Disaster Imagery Upload & Assessment')
    ).toBeInTheDocument();
    expect(screen.getByText('ANALYSE DISASTER')).toBeInTheDocument();
  });

  it('mounts AiIntelligenceView without errors', () => {
    render(
      <AiIntelligenceView
        latestObservation={null}
        scoredZones={scoredZones}
        onNavigate={noop}
      />
    );
    expect(
      screen.getByText('Three AI Intelligence Modules')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Agentic Workflow Pipeline — Live Execution State')
    ).toBeInTheDocument();
  });

  it('mounts GeographicMapView without errors', () => {
    render(
      <GeographicMapView
        scoredZones={scoredZones}
        latestObservation={null}
        blockedRoadIds={[]}
        onNavigate={noop}
      />
    );
    expect(
      screen.getByText('Adyar River Corridor Geographic Atlas')
    ).toBeInTheDocument();
  });

  it('mounts RescueOperationsView without errors', () => {
    render(
      <RescueOperationsView
        scoredZones={scoredZones}
        simulation={DEFAULT_SIMULATION_STATE}
        onUpdateSimulation={noop}
        onResetSimulation={noop}
        onNavigate={noop}
      />
    );
    expect(
      screen.getByText('Rescue Operations & Scenario Simulation')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Dijkstra Shortest-Path Route Demonstration')
    ).toBeInTheDocument();
  });

  it('mounts ReportsExportsView without errors', () => {
    render(
      <ReportsExportsView
        scoredZones={scoredZones}
        observations={[]}
        simulation={DEFAULT_SIMULATION_STATE}
        onExportExecuted={noop}
      />
    );
    expect(screen.getByText('Reports & Data Exports')).toBeInTheDocument();
    expect(screen.getByText('Download JSON')).toBeInTheDocument();
    expect(screen.getByText('Download CSV')).toBeInTheDocument();
    expect(screen.getByText('Download GeoJSON')).toBeInTheDocument();
  });
});
