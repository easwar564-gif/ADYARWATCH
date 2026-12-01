import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import {
  DEFAULT_SIMULATION_STATE,
  STUDY_LOCATIONS,
  buildDemonstrationFallbackAssessment,
  computeAgent2Photogrammetry,
  computeZoneRiskScores,
} from '../data/adyarCorridorData';
import { CommandCentreView } from '../components/CommandCentreView';
import { LiveConditionsCard } from '../components/command/LiveConditionsCard';
import { DisasterAssessmentView } from '../components/DisasterAssessmentView';
import { AiIntelligenceView } from '../components/AiIntelligenceView';
import { GeographicMapView } from '../components/GeographicMapView';
import { RescueOperationsView } from '../components/RescueOperationsView';
import { ReportsExportsView } from '../components/ReportsExportsView';
import { HowItWorksPanel } from '../components/command/HowItWorksPanel';
import { ObservationRecord } from '../types/disaster';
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

/**
 * Verifies every rendered form control (<input>, <select>, <textarea>) has a
 * non-empty accessible name via <label htmlFor>, wrapping <label>, aria-label, or aria-labelledby.
 */
function assertAllFormControlsHaveAccessibleNames(container: HTMLElement) {
  const controls = container.querySelectorAll<
    HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
  >('input, select, textarea');

  for (const el of controls) {
    const id = el.getAttribute('id');
    const ariaLabel = el.getAttribute('aria-label');
    const ariaLabelledBy = el.getAttribute('aria-labelledby');
    const wrappingLabel = el.closest('label');
    const explicitLabel = id ? container.querySelector(`label[for="${id}"]`) : null;

    const hasName = Boolean(
      (ariaLabel && ariaLabel.trim().length > 0) ||
        (ariaLabelledBy && ariaLabelledBy.trim().length > 0) ||
        (wrappingLabel && wrappingLabel.textContent?.trim().length) ||
        (explicitLabel && explicitLabel.textContent?.trim().length)
    );

    expect(
      hasName,
      `Form control <${el.tagName.toLowerCase()} id="${id ?? ''}" type="${el.getAttribute('type') ?? ''}"> is missing an accessible name`
    ).toBe(true);
  }
}

describe('Main Page Render, Accessibility & Interaction Tests', () => {
  const scoredZones = computeZoneRiskScores(
    STUDY_LOCATIONS,
    DEFAULT_SIMULATION_STATE
  );
  const noop = () => undefined;

  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(async (url: string) => {
        if (String(url).includes('/api/conditions')) {
          return {
            ok: true,
            json: async () => ({
              provenance: 'VERIFIED_EXTERNAL',
              available: true,
              status: 'LIVE',
              source: 'Open-Meteo',
              coordinates: { lat: 13.0, lon: 80.2 },
              fetchedAt: '2026-11-30T12:00:00.000Z',
              cacheHit: false,
              precipitationMm: 2.5,
              rainMm: 2.5,
              weatherCode: 61,
              riverDischargeM3s: 12.4,
              notice: 'Live test conditions',
            }),
          };
        }
        return {
          ok: true,
          json: async () => ({ geminiConfigured: false }),
        };
      })
    );
  });

  it('mounts lazy-loaded App with skip-to-content link, masthead, and live conditions without errors', async () => {
    render(<App />);
    expect(screen.getByText('Skip to content')).toBeInTheDocument();
    expect(screen.getByText('ADYARWATCH')).toBeInTheDocument();
    expect(await screen.findByText('DEMO FALLBACK')).toBeInTheDocument();
    expect(
      await screen.findByText('FROM DISASTER IMAGERY TO ACTIONABLE RESCUE INTELLIGENCE.')
    ).toBeInTheDocument();
    expect(
      await screen.findByText('Live Adyar Basin Weather & Discharge Feed')
    ).toBeInTheDocument();
  });

  it('supports keyboard ArrowDown navigation on desktop station rail in App', async () => {
    render(<App />);
    await screen.findByText('FROM DISASTER IMAGERY TO ACTIONABLE RESCUE INTELLIGENCE.');

    const nav = screen.getByRole('navigation', { name: 'Atlas stations' });
    const commandBtn = within(nav).getByRole('button', { name: /01 Command Centre/i });
    fireEvent.keyDown(commandBtn, { key: 'ArrowDown' });

    expect(
      await screen.findByText('Disaster Imagery Upload & Assessment')
    ).toBeInTheDocument();
  });

  it('mounts CommandCentreView with live conditions and impact/limitations panel', () => {
    const { container } = render(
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
    expect(screen.getByText('Impact & Limitations')).toBeInTheDocument();
    assertAllFormControlsHaveAccessibleNames(container);
  });

  it('mounts DisasterAssessmentView, validates empty submission with role="alert", and checks accessible labels', () => {
    const { container } = render(
      <DisasterAssessmentView
        latestObservation={null}
        onAssessmentComplete={noop}
        onNavigate={noop}
      />
    );
    assertAllFormControlsHaveAccessibleNames(container);

    const analyseBtn = screen.getByRole('button', { name: /ANALYSE DISASTER/i });
    fireEvent.click(analyseBtn);

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent(/upload an image/i);
    expect(alert.textContent).not.toMatch(/DEMONSTRATION FALLBACK/i);
  });

  it('mounts AiIntelligenceView and verifies every photogrammetry input has an accessible label', () => {
    const { container } = render(
      <AiIntelligenceView
        latestObservation={null}
        scoredZones={scoredZones}
        onNavigate={noop}
      />
    );
    expect(screen.getByText('Three AI Intelligence Modules')).toBeInTheDocument();
    expect(
      screen.getByText('Agentic Workflow Pipeline — Live Execution State')
    ).toBeInTheDocument();
    assertAllFormControlsHaveAccessibleNames(container);
  });

  it('mounts GeographicMapView and switches cleanly to keyboard-accessible Survey Sheet Fallback table', () => {
    const { container } = render(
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

    fireEvent.click(screen.getByRole('button', { name: 'Survey Sheet Fallback' }));
    expect(
      screen.getByRole('table', { name: /Corridor stations survey table/i })
    ).toBeInTheDocument();
    assertAllFormControlsHaveAccessibleNames(container);
  });

  it('mounts RescueOperationsView, verifies accessible labels, and invokes onUpdateSimulation on slider change', () => {
    const onUpdateSimulation = vi.fn();
    const { container } = render(
      <RescueOperationsView
        scoredZones={scoredZones}
        simulation={DEFAULT_SIMULATION_STATE}
        onUpdateSimulation={onUpdateSimulation}
        onResetSimulation={noop}
        onNavigate={noop}
      />
    );
    assertAllFormControlsHaveAccessibleNames(container);

    const slider = screen.getByLabelText('Flood Severity Shift');
    fireEvent.change(slider, { target: { value: '20' } });
    expect(onUpdateSimulation).toHaveBeenCalledWith({
      ...DEFAULT_SIMULATION_STATE,
      floodSeverityDelta: 20,
    });
  });

  it('mounts ReportsExportsView without errors and switches preview tabs', () => {
    const { container } = render(
      <ReportsExportsView
        scoredZones={scoredZones}
        observations={[]}
        simulation={DEFAULT_SIMULATION_STATE}
        onExportExecuted={noop}
      />
    );
    expect(screen.getByText('Reports & Data Exports')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'csv' }));
    expect(screen.getByRole('tab', { name: 'csv' })).toHaveAttribute('aria-selected', 'true');
    assertAllFormControlsHaveAccessibleNames(container);
  });

  it('toggles Night Watch theme and updates data-theme attribute and theme-color meta', async () => {
    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.name = 'theme-color';
      meta.content = '#F3EBDD';
      document.head.appendChild(meta);
    }

    render(<App />);
    await screen.findByText('FROM DISASTER IMAGERY TO ACTIONABLE RESCUE INTELLIGENCE.');

    const themeBtn = screen.getByRole('button', {
      name: /Switch to Night Watch aubergine theme/i,
    });
    fireEvent.click(themeBtn);
    expect(document.documentElement.getAttribute('data-theme')).toBe('night-watch');
    expect(meta.content).toBe('#1A1020');

    fireEvent.click(screen.getByRole('button', { name: /Switch to Paper survey theme/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBeNull();
    expect(meta.content).toBe('#F3EBDD');
  });

  it('supports keyboard ArrowRight navigation across GeographicMapView layer tabs', () => {
    render(
      <GeographicMapView
        scoredZones={scoredZones}
        latestObservation={null}
        blockedRoadIds={[]}
        onNavigate={noop}
      />
    );
    const allTab = screen.getByRole('tab', { name: 'All Layers' });
    fireEvent.keyDown(allTab, { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: 'Flood-Risk Zones' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
  });

  it('toggles road blockages and invokes reset in RescueOperationsView', () => {
    const onUpdateSimulation = vi.fn();
    const onResetSimulation = vi.fn();
    render(
      <RescueOperationsView
        scoredZones={scoredZones}
        simulation={DEFAULT_SIMULATION_STATE}
        onUpdateSimulation={onUpdateSimulation}
        onResetSimulation={onResetSimulation}
        onNavigate={noop}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Sardar Patel \/ Anna Salai Spine/i }));
    expect(onUpdateSimulation).toHaveBeenCalledWith({
      ...DEFAULT_SIMULATION_STATE,
      blockedRoadIds: ['edge-guindy-saidapet'],
    });

    fireEvent.click(screen.getByRole('button', { name: /Reset/i }));
    expect(onResetSimulation).toHaveBeenCalledTimes(1);
  });

  it('renders LiveConditionsCard DATA UNAVAILABLE fallback and triggers refresh', () => {
    const onRefresh = vi.fn();
    render(
      <LiveConditionsCard
        conditions={{
          provenance: 'VERIFIED_EXTERNAL',
          available: false,
          status: 'DATA_UNAVAILABLE',
          source: 'Open-Meteo',
          coordinates: { lat: 13.0, lon: 80.2 },
          fetchedAt: '2026-11-30T12:00:00.000Z',
          cacheHit: false,
          precipitationMm: null,
          rainMm: null,
          weatherCode: null,
          riverDischargeM3s: null,
          notice: 'DATA UNAVAILABLE: Feed unreachable.',
        }}
        loading={false}
        onRefresh={onRefresh}
      />
    );
    expect(screen.getAllByText('DATA UNAVAILABLE').length).toBeGreaterThanOrEqual(2);
    fireEvent.click(
      screen.getByRole('button', { name: /Refresh Open-Meteo meteorological and flood conditions/i })
    );
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it('renders DisasterAssessmentView result card with descriptive alt text on image preview', () => {
    const sampleObs: ObservationRecord = {
      id: 'obs-ui-1',
      timestamp: '2026-11-30T10:00:00.000Z',
      locationName: 'Saidapet',
      disasterType: 'Flood',
      imageModality: 'UAV',
      imageLabel: 'saidapet-uav.jpg',
      imageDataUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
      observationNotes: '',
      provenance: 'AI_ESTIMATE',
      isDemonstrationFallback: false,
      modelUsed: 'gemini-4-hydrogen',
      agent1: buildDemonstrationFallbackAssessment('Flood', 'UAV', 'Saidapet'),
      agent2: computeAgent2Photogrammetry({
        hasGps: false,
        latitude: '',
        longitude: '',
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

    render(
      <DisasterAssessmentView
        latestObservation={sampleObs}
        onAssessmentComplete={noop}
        onNavigate={noop}
      />
    );
    expect(
      screen.getByAltText('Assessed disaster imagery for Saidapet: saidapet-uav.jpg')
    ).toBeInTheDocument();
  });

  it('triggers JSON, CSV, and GeoJSON downloads and keyboard tab navigation in ReportsExportsView', () => {
    const onExportExecuted = vi.fn();
    const createObjectUrlSpy = vi.fn(() => 'blob:adyarwatch-test');
    const revokeObjectUrlSpy = vi.fn();
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: createObjectUrlSpy,
      revokeObjectURL: revokeObjectUrlSpy,
    });
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);

    try {
      render(
        <ReportsExportsView
          scoredZones={scoredZones}
          observations={[]}
          simulation={DEFAULT_SIMULATION_STATE}
          onExportExecuted={onExportExecuted}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: /Download JSON/i }));
      expect(onExportExecuted).toHaveBeenCalledWith('JSON');
      expect(screen.getByRole('status')).toHaveTextContent(
        'STAMPED EXPORT COMPLETE · JSON Assessment Report'
      );

      fireEvent.click(screen.getByRole('button', { name: /Download CSV/i }));
      expect(onExportExecuted).toHaveBeenCalledWith('CSV');

      fireEvent.click(screen.getByRole('button', { name: /Download GeoJSON/i }));
      expect(onExportExecuted).toHaveBeenCalledWith('GeoJSON');
      expect(createObjectUrlSpy).toHaveBeenCalledTimes(3);
      expect(revokeObjectUrlSpy).toHaveBeenCalledTimes(3);

      const jsonTab = screen.getByRole('tab', { name: 'json' });
      fireEvent.keyDown(jsonTab, { key: 'ArrowRight' });
      expect(screen.getByRole('tab', { name: 'csv' })).toHaveAttribute('aria-selected', 'true');

      fireEvent.keyDown(screen.getByRole('tab', { name: 'csv' }), { key: 'ArrowLeft' });
      expect(jsonTab).toHaveAttribute('aria-selected', 'true');
    } finally {
      clickSpy.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  it('updates MetadataForm radio groups, location select, notes, and optional GPS telemetry in DisasterAssessmentView', () => {
    render(
      <DisasterAssessmentView
        latestObservation={null}
        onAssessmentComplete={noop}
        onNavigate={noop}
      />
    );

    const floodRadio = screen.getByRole('radio', { name: 'Flood' });
    fireEvent.keyDown(floodRadio, { key: 'ArrowLeft' });
    expect(screen.getByRole('radio', { name: 'Fire' })).toHaveAttribute('aria-checked', 'true');
    fireEvent.click(screen.getByRole('radio', { name: 'Cyclone' }));
    expect(screen.getByRole('radio', { name: 'Cyclone' })).toHaveAttribute('aria-checked', 'true');

    const uavRadio = screen.getByRole('radio', { name: 'UAV' });
    fireEvent.keyDown(uavRadio, { key: 'ArrowLeft' });
    expect(screen.getByRole('radio', { name: 'SAR' })).toHaveAttribute('aria-checked', 'true');

    const locationSelect = screen.getByLabelText(/Study Location/i) as HTMLSelectElement;
    fireEvent.change(locationSelect, { target: { value: 'Kotturpuram' } });
    expect(locationSelect.value).toBe('Kotturpuram');

    const notesInput = screen.getByLabelText(/Observation Details/i) as HTMLTextAreaElement;
    fireEvent.change(notesInput, { target: { value: 'Water near bridge abutment.' } });
    expect(notesInput.value).toBe('Water near bridge abutment.');

    const gpsCheckbox = screen.getByLabelText(/GPS Present/i);
    fireEvent.click(gpsCheckbox);
    const latInput = screen.getByLabelText(/Latitude/i) as HTMLInputElement;
    const lonInput = screen.getByLabelText(/Longitude/i) as HTMLInputElement;
    fireEvent.change(latInput, { target: { value: '13.0125' } });
    fireEvent.change(lonInput, { target: { value: '80.2412' } });
    expect(latInput.value).toBe('13.0125');
    expect(lonInput.value).toBe('80.2412');

    const altInput = screen.getByLabelText(/Altitude AGL/i) as HTMLInputElement;
    const pitchInput = screen.getByLabelText(/Pitch \/ Tilt/i) as HTMLInputElement;
    fireEvent.change(altInput, { target: { value: '140' } });
    fireEvent.change(pitchInput, { target: { value: '6' } });
    expect(altInput.value).toBe('140');
    expect(pitchInput.value).toBe('6');
  });

  it('renders AiIntelligenceView with populated AI observation, JSON toggle, and editable photogrammetry inputs', () => {
    const sampleObs: ObservationRecord = {
      id: 'obs-ai-1',
      timestamp: '2026-11-30T10:00:00.000Z',
      locationName: 'Jafferkhanpet',
      disasterType: 'Flood',
      imageModality: 'Optical',
      imageLabel: 'jaff-opt.jpg',
      imageDataUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
      observationNotes: 'Bridge ramp check',
      provenance: 'AI_ESTIMATE',
      isDemonstrationFallback: false,
      modelUsed: 'gemini-4-hydrogen',
      agent1: buildDemonstrationFallbackAssessment('Flood', 'Optical', 'Jafferkhanpet'),
      agent2: computeAgent2Photogrammetry({
        hasGps: true,
        latitude: '13.0211',
        longitude: '80.2044',
        altitudeMeters: '120',
        pitchDegrees: '8',
        rollDegrees: '0',
        yawDegrees: '0',
        focalLengthMm: '8.8',
        sensorWidthMm: '13.2',
        imageWidthPx: 4000,
        imageHeightPx: 3000,
        gcpCount: 2,
        referenceDatumAvailable: true,
      }),
    };

    const onNavigate = vi.fn();
    render(
      <AiIntelligenceView
        latestObservation={sampleObs}
        scoredZones={scoredZones}
        onNavigate={onNavigate}
      />
    );

    expect(screen.getByText('AI ESTIMATE (gemini-4-hydrogen)')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Inspect JSON Output/i }));
    expect(screen.getByRole('button', { name: /Hide JSON Output/i })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/GCP Count/i), { target: { value: '4' } });
    fireEvent.click(screen.getByLabelText(/DEM \/ Reference Orthomosaic Available/i));
    fireEvent.change(screen.getByLabelText(/Altitude \(m\)/i), { target: { value: '150' } });
    fireEvent.change(screen.getByLabelText(/Focal \(mm\)/i), { target: { value: '10.2' } });
    fireEvent.change(screen.getByLabelText(/Sensor W \(mm\)/i), { target: { value: '14.0' } });

    fireEvent.click(screen.getByRole('button', { name: /Station 04 · Atlas Map/i }));
    expect(onNavigate).toHaveBeenCalledWith('map');
  });

  it('triggers section navigation from all four HowItWorksPanel stage cards', () => {
    const onNavigate = vi.fn();
    render(
      <HowItWorksPanel
        agentPipeline={{ agent1: 'Complete', agent2: 'Complete', agent3: 'Complete' }}
        onNavigate={onNavigate}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /01 · Imagery Intake/i }));
    fireEvent.click(screen.getByRole('button', { name: /02 · Agent Assessment/i }));
    fireEvent.click(screen.getByRole('button', { name: /03 · Deterministic Risk Score/i }));
    fireEvent.click(screen.getByRole('button', { name: /04 · Rescue Priority & Route/i }));

    expect(onNavigate.mock.calls.map((c) => c[0])).toEqual([
      'assessment',
      'intelligence',
      'map',
      'rescue',
    ]);
  });
});

