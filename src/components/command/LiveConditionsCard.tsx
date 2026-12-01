import React from 'react';
import { CloudRain, RefreshCw, Waves } from 'lucide-react';
import { LiveConditionsResponse } from '../../types/api';
import { ProvenanceTag, SheetCornerMarks } from '../AtlasMotifs';

interface LiveConditionsCardProps {
  conditions: LiveConditionsResponse | null;
  loading: boolean;
  onRefresh: () => void;
}

export const LiveConditionsCard: React.FC<LiveConditionsCardProps> = ({
  conditions,
  loading,
  onRefresh,
}) => {
  const rainfallBonus =
    conditions?.available &&
    conditions.precipitationMm !== null &&
    conditions.precipitationMm > 0
      ? Math.min(15, Math.round(conditions.precipitationMm * 0.5))
      : 0;

  return (
    <section
      aria-label="Verified external corridor conditions"
      className="atlas-card p-5 space-y-4"
    >
      <SheetCornerMarks sheetLabel="OPEN-METEO TELEMETRY · 13.0°N, 80.2°E" />
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[var(--border-ink)] pb-2.5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <ProvenanceTag
              provenance="VERIFIED_EXTERNAL"
              labelOverride={
                conditions?.available ? 'VERIFIED EXTERNAL · OPEN-METEO' : 'DATA UNAVAILABLE'
              }
            />
            <span className="font-mono text-[11px] uppercase text-[var(--text-secondary)]">
              10-min Server Cache
            </span>
          </div>
          <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
            Live Adyar Basin Weather &amp; Discharge Feed
          </h2>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          aria-label="Refresh Open-Meteo meteorological and flood conditions"
          className="atlas-btn-secondary px-3 py-1.5 font-mono text-[11px] uppercase inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{loading ? 'Refreshing...' : 'Refresh Feed'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div className="atlas-card-flat bg-[var(--bg-surface-deep)] p-3.5 space-y-1">
          <div className="font-mono text-[11px] font-bold uppercase text-[var(--monsoon-indigo)] flex items-center gap-1.5">
            <CloudRain className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Current Precipitation</span>
          </div>
          <div className="font-display font-black text-2xl text-[var(--text-primary)] tabular-nums">
            {conditions?.precipitationMm !== null && conditions?.precipitationMm !== undefined
              ? `${conditions.precipitationMm} mm`
              : 'DATA UNAVAILABLE'}
          </div>
          <p className="text-[11px] text-[var(--text-secondary)]">
            {rainfallBonus > 0
              ? `Feeds +${rainfallBonus} pts deterministic hazard bonus into triage scores.`
              : 'Deterministic triage rainfall modifier: +0 pts (no active rain).'}
          </p>
        </div>

        <div className="atlas-card-flat bg-[var(--bg-surface-deep)] p-3.5 space-y-1">
          <div className="font-mono text-[11px] font-bold uppercase text-[var(--safe-text)] flex items-center gap-1.5">
            <Waves className="w-3.5 h-3.5" aria-hidden="true" />
            <span>River Discharge (GloFAS)</span>
          </div>
          <div className="font-display font-black text-2xl text-[var(--text-primary)] tabular-nums">
            {conditions?.riverDischargeM3s !== null &&
            conditions?.riverDischargeM3s !== undefined
              ? `${conditions.riverDischargeM3s.toFixed(2)} m³/s`
              : 'DATA UNAVAILABLE'}
          </div>
          <p className="text-[11px] text-[var(--text-secondary)]">
            Modelled daily discharge via Open-Meteo Flood API (not a physical PWD gauge).
          </p>
        </div>

        <div className="atlas-card-flat bg-[var(--bg-surface-deep)] p-3.5 space-y-1">
          <div className="font-mono text-[11px] font-bold uppercase text-[var(--text-secondary)]">
            Feed Status &amp; Caveat
          </div>
          <div className="font-mono text-xs font-bold text-[var(--text-primary)]">
            {conditions?.status ?? (loading ? 'FETCHING...' : 'DATA_UNAVAILABLE')}
          </div>
          <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
            {conditions?.notice ??
              'Connecting to Open-Meteo forecast and GloFAS flood feeds...'}
          </p>
        </div>
      </div>
    </section>
  );
};
