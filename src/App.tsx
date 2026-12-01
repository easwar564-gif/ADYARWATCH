/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_SIMULATION_STATE,
  STUDY_LOCATIONS,
  computeZoneRiskScores,
} from './data/adyarCorridorData';
import {
  AgentPipelineState,
  NavSection,
  ObservationRecord,
  WhatIfSimulationState,
} from './types/disaster';
import { LiveConditionsResponse } from './types/api';
import { SvgHatchDefs } from './components/AtlasMotifs';
import { TopHeader } from './components/TopHeader';
import { SidebarNav } from './components/SidebarNav';
import { WorkflowStationBar } from './components/WorkflowStationBar';

const CommandCentreView = lazy(() =>
  import('./components/CommandCentreView').then((m) => ({ default: m.CommandCentreView }))
);
const DisasterAssessmentView = lazy(() =>
  import('./components/DisasterAssessmentView').then((m) => ({
    default: m.DisasterAssessmentView,
  }))
);
const AiIntelligenceView = lazy(() =>
  import('./components/AiIntelligenceView').then((m) => ({ default: m.AiIntelligenceView }))
);
const GeographicMapView = lazy(() =>
  import('./components/GeographicMapView').then((m) => ({ default: m.GeographicMapView }))
);
const RescueOperationsView = lazy(() =>
  import('./components/RescueOperationsView').then((m) => ({ default: m.RescueOperationsView }))
);
const ReportsExportsView = lazy(() =>
  import('./components/ReportsExportsView').then((m) => ({ default: m.ReportsExportsView }))
);

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('command');
  const [theme, setTheme] = useState<'paper' | 'night-watch'>('paper');
  const [geminiConfigured, setGeminiConfigured] = useState<boolean | null>(null);
  const [liveConditions, setLiveConditions] = useState<LiveConditionsResponse | null>(null);
  const [conditionsLoading, setConditionsLoading] = useState<boolean>(true);

  const [observations, setObservations] = useState<ObservationRecord[]>([]);
  const [simulation, setSimulation] = useState<WhatIfSimulationState>(
    DEFAULT_SIMULATION_STATE
  );
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [agentPipeline, setAgentPipeline] = useState<AgentPipelineState>({
    agent1: 'Idle',
    agent2: 'Idle',
    agent3: 'Complete',
  });

  useEffect(() => {
    const themeColorMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (theme === 'night-watch') {
      document.documentElement.setAttribute('data-theme', 'night-watch');
      if (themeColorMeta) themeColorMeta.content = '#1A1020';
    } else {
      document.documentElement.removeAttribute('data-theme');
      if (themeColorMeta) themeColorMeta.content = '#F3EBDD';
    }
  }, [theme]);

  const fetchConditions = useCallback(async () => {
    setConditionsLoading(true);
    try {
      const res = await fetch('/api/conditions');
      if (res.ok) {
        const data = (await res.json()) as LiveConditionsResponse;
        setLiveConditions(data);
      } else {
        setLiveConditions(null);
      }
    } catch {
      setLiveConditions(null);
    } finally {
      setConditionsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/health')
      .then((res) => res.json())
      .then((data) => {
        if (active) {
          setGeminiConfigured(Boolean(data?.geminiConfigured));
        }
      })
      .catch(() => {
        if (active) setGeminiConfigured(false);
      });

    fetch('/api/conditions')
      .then((res) => (res.ok ? (res.json() as Promise<LiveConditionsResponse>) : null))
      .then((data) => {
        if (active) setLiveConditions(data);
      })
      .catch(() => {
        if (active) setLiveConditions(null);
      })
      .finally(() => {
        if (active) setConditionsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const markStepComplete = useCallback((step: number) => {
    setCompletedSteps((prev) => (prev.includes(step) ? prev : [...prev, step]));
  }, []);

  const handleNavigate = useCallback(
    (section: NavSection) => {
      setActiveSection(section);
      if (section === 'intelligence' && observations.length > 0) {
        markStepComplete(3);
      } else if (section === 'map') {
        markStepComplete(4);
      } else if (section === 'rescue') {
        markStepComplete(5);
      }
    },
    [observations.length, markStepComplete]
  );

  const handleAssessmentStart = useCallback(() => {
    setAgentPipeline({
      agent1: 'Running',
      agent2: 'Running',
      agent3: 'Running',
    });
  }, []);

  const handleAssessmentComplete = useCallback(
    (record: ObservationRecord) => {
      setObservations((prev) => [record, ...prev]);
      setAgentPipeline({
        agent1: 'Complete',
        agent2: 'Complete',
        agent3: 'Complete',
      });
      markStepComplete(1);
      markStepComplete(2);
    },
    [markStepComplete]
  );

  const handleExportExecuted = useCallback(() => {
    markStepComplete(6);
  }, [markStepComplete]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'paper' ? 'night-watch' : 'paper'));
  }, []);

  const handleResetSimulation = useCallback(() => {
    setSimulation(DEFAULT_SIMULATION_STATE);
  }, []);

  const scoredZones = useMemo(
    () =>
      computeZoneRiskScores(
        STUDY_LOCATIONS,
        simulation,
        liveConditions?.available ? liveConditions.precipitationMm : null
      ),
    [simulation, liveConditions]
  );

  const latestObservation = observations[0] ?? null;

  const currentWorkflowStep = useMemo(() => {
    if (activeSection === 'assessment') {
      return observations.length > 0 ? 2 : 1;
    }
    if (activeSection === 'intelligence') return 3;
    if (activeSection === 'map') return 4;
    if (activeSection === 'rescue') return 5;
    if (activeSection === 'exports') return 6;
    return observations.length > 0 ? 3 : 1;
  }, [activeSection, observations.length]);

  return (
    <div className="min-h-screen atlas-canvas-bg text-[var(--text-primary)] flex flex-col relative">
      {/* Skip to main content accessibility link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 atlas-btn-primary px-3 py-2 font-mono text-xs uppercase"
      >
        Skip to content
      </a>

      {/* Subtle Paper Grain Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 atlas-paper-grain z-0"
      />

      {/* Global SVG Hatch Patterns */}
      <SvgHatchDefs />

      <div className="relative z-10 flex flex-col min-h-screen">
        <TopHeader
          geminiConfigured={geminiConfigured}
          theme={theme}
          onToggleTheme={toggleTheme}
          onStartAssessment={() => handleNavigate('assessment')}
          floodSeverityDelta={simulation.floodSeverityDelta}
        />

        <div className="flex-1 flex min-h-0">
          <SidebarNav
            activeSection={activeSection}
            onSelectSection={handleNavigate}
            floodSeverityDelta={simulation.floodSeverityDelta}
            theme={theme}
            onToggleTheme={toggleTheme}
          />

          <main
            id="main-content"
            tabIndex={-1}
            className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 pb-20 lg:pb-10 overflow-y-auto focus:outline-hidden"
          >
            <div className="max-w-[1360px] mx-auto space-y-5">
              {/* Survey Route Workflow Progress Indicator */}
              <WorkflowStationBar
                completedSteps={completedSteps}
                currentStep={currentWorkflowStep}
                onSelectSection={handleNavigate}
              />

              <Suspense
                fallback={
                  <div
                    role="status"
                    aria-live="polite"
                    className="atlas-card p-6 font-mono text-xs uppercase text-[var(--text-secondary)]"
                  >
                    Loading atlas module...
                  </div>
                }
              >
                {activeSection === 'command' && (
                  <CommandCentreView
                    scoredZones={scoredZones}
                    observations={observations}
                    geminiConfigured={geminiConfigured}
                    simulation={simulation}
                    agentPipeline={agentPipeline}
                    liveConditions={liveConditions}
                    conditionsLoading={conditionsLoading}
                    onRefreshConditions={fetchConditions}
                    onNavigate={handleNavigate}
                  />
                )}

                {activeSection === 'assessment' && (
                  <DisasterAssessmentView
                    latestObservation={latestObservation}
                    onAssessmentStart={handleAssessmentStart}
                    onAssessmentComplete={handleAssessmentComplete}
                    onNavigate={handleNavigate}
                  />
                )}

                {activeSection === 'intelligence' && (
                  <AiIntelligenceView
                    latestObservation={latestObservation}
                    scoredZones={scoredZones}
                    agentPipeline={agentPipeline}
                    onNavigate={handleNavigate}
                  />
                )}

                {activeSection === 'map' && (
                  <GeographicMapView
                    scoredZones={scoredZones}
                    latestObservation={latestObservation}
                    blockedRoadIds={simulation.blockedRoadIds}
                    onNavigate={handleNavigate}
                  />
                )}

                {activeSection === 'rescue' && (
                  <RescueOperationsView
                    scoredZones={scoredZones}
                    simulation={simulation}
                    onUpdateSimulation={setSimulation}
                    onResetSimulation={handleResetSimulation}
                    onNavigate={handleNavigate}
                  />
                )}

                {activeSection === 'exports' && (
                  <ReportsExportsView
                    scoredZones={scoredZones}
                    observations={observations}
                    simulation={simulation}
                    onExportExecuted={handleExportExecuted}
                  />
                )}
              </Suspense>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
