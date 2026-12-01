import React, { useMemo, useState } from 'react';
import {
  Route,
  SlidersHorizontal,
  RotateCcw,
  AlertTriangle,
  ShieldAlert,
  ArrowRight,
  Ban,
} from 'lucide-react';
import {
  NavSection,
  ScoredZone,
  WhatIfSimulationState,
} from '../types/disaster';
import {
  ROAD_GRAPH_EDGES,
  ROAD_GRAPH_NODES,
  runDijkstraRoute,
} from '../data/adyarCorridorData';
import {
  ProvenanceTag,
  RiskScoreSwatch,
  SheetCornerMarks,
} from './AtlasMotifs';

interface RescueOperationsViewProps {
  scoredZones: ScoredZone[];
  simulation: WhatIfSimulationState;
  onUpdateSimulation: (next: WhatIfSimulationState) => void;
  onResetSimulation: () => void;
  onNavigate: (section: NavSection) => void;
}

export const RescueOperationsView: React.FC<RescueOperationsViewProps> = ({
  scoredZones,
  simulation,
  onUpdateSimulation,
  onResetSimulation,
  onNavigate,
}) => {
  const [originId, setOriginId] = useState<string>('node-depot');
  const [destinationId, setDestinationId] = useState<string>('node-kottur');

  const routeResult = useMemo(
    () => runDijkstraRoute(originId, destinationId, simulation.blockedRoadIds),
    [originId, destinationId, simulation.blockedRoadIds]
  );

  const toggleRoadBlocked = (edgeId: string) => {
    const exists = simulation.blockedRoadIds.includes(edgeId);
    const nextBlocked = exists
      ? simulation.blockedRoadIds.filter((id) => id !== edgeId)
      : [...simulation.blockedRoadIds, edgeId];
    onUpdateSimulation({
      ...simulation,
      blockedRoadIds: nextBlocked,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--monsoon-indigo)] font-bold">
            STATION 05 · DISPATCH, DIJKSTRA ROUTING &amp; WHAT-IF GAUGE
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-black text-[var(--text-primary)] mt-1">
            Rescue Operations &amp; Scenario Simulation
          </h1>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('exports')}
          className="atlas-btn-primary px-4 py-2 text-xs font-mono uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
        >
          <span>Station 06 · Reports &amp; Exports</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Tide-Gauge Style What-If Simulation Panel */}
        <section className="xl:col-span-5 atlas-card p-5 space-y-5">
          <SheetCornerMarks sheetLabel="TIDE-GAUGE WHAT-IF SIMULATOR" />
          <div className="flex items-center justify-between border-b-2 border-[var(--border-ink)] pb-3">
            <h2 className="font-display text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-[var(--vermilion)]" />
              What-If Simulation Controls
            </h2>
            <button
              type="button"
              onClick={onResetSimulation}
              className="atlas-btn-secondary px-2.5 py-1 font-mono text-[11px] uppercase inline-flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>

          <div className="space-y-4 text-xs">
            {/* Tide-Gauge Slider 1 */}
            <div className="atlas-card-flat bg-[var(--bg-surface-deep)] p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="sim-severity-slider"
                  className="font-mono text-[11px] font-bold uppercase text-[var(--text-primary)]"
                >
                  Flood Severity Shift
                </label>
                <span className="font-mono text-sm font-bold tabular-nums text-[var(--alert-text)]">
                  {simulation.floodSeverityDelta > 0 ? '+' : ''}
                  {simulation.floodSeverityDelta} pts
                </span>
              </div>
              <input
                id="sim-severity-slider"
                type="range"
                min={-20}
                max={40}
                step={5}
                value={simulation.floodSeverityDelta}
                onChange={(e) =>
                  onUpdateSimulation({
                    ...simulation,
                    floodSeverityDelta: Number(e.target.value),
                  })
                }
                className="w-full accent-[#D6361F] cursor-pointer"
              />
              <div className="flex justify-between font-mono text-[11px] uppercase text-[var(--text-secondary)]">
                <span>-20 Receding</span>
                <span>0 Baseline</span>
                <span>+40 Surge</span>
              </div>
            </div>

            {/* Tide-Gauge Slider 2 */}
            <div className="atlas-card-flat bg-[var(--bg-surface-deep)] p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="sim-vuln-slider"
                  className="font-mono text-[11px] font-bold uppercase text-[var(--text-primary)]"
                >
                  Infra Vulnerability Multiplier
                </label>
                <span className="font-mono text-sm font-bold tabular-nums text-[var(--monsoon-indigo)]">
                  {simulation.vulnerabilityMultiplier.toFixed(2)}×
                </span>
              </div>
              <input
                id="sim-vuln-slider"
                type="range"
                min={0.7}
                max={1.5}
                step={0.1}
                value={simulation.vulnerabilityMultiplier}
                onChange={(e) =>
                  onUpdateSimulation({
                    ...simulation,
                    vulnerabilityMultiplier: Number(e.target.value),
                  })
                }
                className="w-full accent-[#2B2D6E] cursor-pointer"
              />
              <div className="flex justify-between font-mono text-[11px] uppercase text-[var(--text-secondary)]">
                <span>0.7× Hardened</span>
                <span>1.0× Baseline</span>
                <span>1.5× Degraded</span>
              </div>
            </div>

            {/* Road Blockage Toggles */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-bold uppercase text-[var(--text-primary)]">
                  Simulate Road Blockages ({simulation.blockedRoadIds.length} blocked)
                </span>
              </div>
              <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
                {ROAD_GRAPH_EDGES.map((edge) => {
                  const isBlocked = simulation.blockedRoadIds.includes(edge.id);
                  return (
                    <button
                      key={edge.id}
                      type="button"
                      onClick={() => toggleRoadBlocked(edge.id)}
                      aria-pressed={isBlocked}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 border-2 border-[var(--border-ink)] text-left transition-colors cursor-pointer ${
                        isBlocked
                          ? 'bg-[#B82814] text-[#FAF5EB]'
                          : 'bg-[var(--bg-surface)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-deep)]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="font-display font-bold text-xs truncate">
                          {edge.roadName}
                        </div>
                        <div className="font-mono text-[11px] opacity-95 tabular-nums">
                          {edge.distanceKm} km {edge.isBridgeOrCauseway ? '· Bridge/Causeway' : ''}
                        </div>
                      </div>
                      <span className="font-mono text-[11px] font-bold uppercase shrink-0">
                        {isBlocked ? 'BLOCKED' : 'OPEN'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Dijkstra Shortest-Path Demonstration */}
        <section className="xl:col-span-7 atlas-card p-5 space-y-4">
          <SheetCornerMarks sheetLabel="DIJKSTRA GRAPH ROUTING · DEMO" />
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[var(--border-ink)] pb-3">
            <div>
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)] flex items-center gap-2">
                <Route className="w-4 h-4 text-[var(--monsoon-indigo)]" />
                Dijkstra Shortest-Path Route Demonstration
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Deterministic shortest-path calculation on a sample Adyar road graph.
              </p>
            </div>
            <ProvenanceTag provenance="SIMULATED_DEMO" labelOverride="DEMO ROAD GRAPH" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <label
                htmlFor="route-origin"
                className="block font-mono text-[11px] font-bold uppercase text-[var(--text-secondary)] mb-1"
              >
                Staging Origin
              </label>
              <select
                id="route-origin"
                value={originId}
                onChange={(e) => setOriginId(e.target.value)}
                className="w-full border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-3 py-2 text-[var(--text-primary)]"
              >
                {ROAD_GRAPH_NODES.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="route-dest"
                className="block font-mono text-[11px] font-bold uppercase text-[var(--text-secondary)] mb-1"
              >
                Target Destination
              </label>
              <select
                id="route-dest"
                value={destinationId}
                onChange={(e) => setDestinationId(e.target.value)}
                className="w-full border-2 border-[var(--border-ink)] bg-[var(--bg-surface)] px-3 py-2 text-[var(--text-primary)]"
              >
                {ROAD_GRAPH_NODES.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {!routeResult.reachable ? (
            <div role="status" className="atlas-card-flat bg-[var(--bg-surface-deep)] border-[var(--vermilion)] p-4 text-xs space-y-1.5">
              <div className="font-mono font-bold uppercase text-[var(--alert-text)] flex items-center gap-2">
                <Ban className="w-4 h-4" aria-hidden="true" />
                <span>No Accessible Path in Demo Graph</span>
              </div>
              <p className="text-[var(--text-primary)] leading-relaxed">
                All road graph edges connecting the selected nodes are simulated as blocked. Unblock a segment or plan shallow-draft boat / airborne inspection.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-3 font-mono tabular-nums">
                <div className="atlas-card-flat bg-[var(--bg-surface-deep)] p-3">
                  <div className="text-[11px] uppercase text-[var(--text-secondary)]">
                    Total Distance
                  </div>
                  <div className="font-display font-black text-2xl text-[var(--monsoon-indigo)]">
                    {routeResult.totalDistanceKm} km
                  </div>
                </div>
                <div className="atlas-card-flat bg-[var(--bg-surface-deep)] p-3">
                  <div className="text-[11px] uppercase text-[var(--text-secondary)]">
                    Segments
                  </div>
                  <div className="font-display font-black text-2xl text-[var(--text-primary)]">
                    {routeResult.steps.length}
                  </div>
                </div>
                <div className="atlas-card-flat bg-[var(--bg-surface-deep)] p-3">
                  <div className="text-[11px] uppercase text-[var(--text-secondary)]">
                    Road Blocks
                  </div>
                  <div className="font-display font-black text-2xl text-[var(--alert-text)]">
                    {simulation.blockedRoadIds.length}
                  </div>
                </div>
              </div>

              {routeResult.steps.length === 0 ? (
                <p className="font-mono text-xs text-[var(--text-secondary)]">
                  Origin and destination are the same node (0 km).
                </p>
              ) : (
                <div className="space-y-2">
                  {routeResult.steps.map((step, i) => (
                    <div
                      key={i}
                      className="atlas-card-flat bg-[var(--bg-surface-deep)] p-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-display font-bold text-[var(--text-primary)]">
                          {i + 1}. {step.roadName}
                        </div>
                        <div className="font-mono text-[11px] text-[var(--text-secondary)] truncate mt-0.5">
                          {step.fromLabel} &rarr; {step.toLabel}
                        </div>
                      </div>
                      <span className="font-mono text-xs font-bold tabular-nums text-[var(--monsoon-indigo)] shrink-0">
                        {step.distanceKm} km
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="atlas-card-flat bg-[var(--sand)]/55 p-3.5 flex items-start gap-2.5 text-xs">
            <AlertTriangle className="w-4 h-4 text-[var(--vermilion)] shrink-0 mt-0.5" />
            <p className="text-[var(--text-primary)] leading-relaxed">
              <strong>Route Disclaimer:</strong> Demonstration routes run over a simplified sample road graph and are <strong>NOT verified safe operational routes</strong>. Verify bridge clearance and live traffic advisories in the field.
            </p>
          </div>
        </section>
      </div>

      {/* Rescue Coordination Prioritization Table */}
      <section className="atlas-card p-5 space-y-4">
        <SheetCornerMarks sheetLabel="RESCUE DISPATCH MATRIX · DETERMINISTIC" />
        <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[var(--border-ink)] pb-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)] flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-[var(--vermilion)]" />
              Rescue Coordination Prioritization Panel
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Recomputes deterministically as What-If flood severity, vulnerability, and road blockages change.
            </p>
          </div>
          <ProvenanceTag provenance="SIMULATED_DEMO" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b-2 border-[var(--border-ink)] font-mono text-[11px] uppercase text-[var(--text-secondary)]">
                <th className="py-2.5 pr-4">Priority Level</th>
                <th className="py-2.5 pr-4">Location</th>
                <th className="py-2.5 pr-4">Score &amp; Band</th>
                <th className="py-2.5 pr-4">Accessibility</th>
                <th className="py-2.5 pr-4">Hazard Description</th>
                <th className="py-2.5 pr-4">Recommended Response</th>
                <th className="py-2.5">Reason for Prioritization</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-ink)]/25">
              {scoredZones.map((zone) => (
                <tr key={zone.id} className="align-top hover:bg-[var(--bg-surface-deep)]/50">
                  <td className="py-3 pr-4 font-mono text-[11px] font-bold whitespace-nowrap text-[var(--text-primary)]">
                    {zone.priorityTier}
                  </td>
                  <td className="py-3 pr-4 font-display font-bold text-sm text-[var(--text-primary)] whitespace-nowrap">
                    {zone.name}
                  </td>
                  <td className="py-3 pr-4">
                    <RiskScoreSwatch score={zone.computedScore} />
                  </td>
                  <td className="py-3 pr-4 font-mono text-[11px] whitespace-nowrap text-[var(--text-primary)]">
                    {zone.accessibilityStatus}
                  </td>
                  <td className="py-3 pr-4 text-[var(--text-secondary)] min-w-[190px]">
                    {zone.hazardDescription}
                  </td>
                  <td className="py-3 pr-4 text-[var(--text-primary)] min-w-[200px]">
                    {zone.recommendedResponse}
                  </td>
                  <td className="py-3 text-[var(--text-secondary)] min-w-[210px]">
                    {zone.prioritizationRationale}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
