import React from 'react';
import { Check } from 'lucide-react';
import { NavSection } from '../types/disaster';

interface WorkflowStationBarProps {
  completedSteps: number[];
  currentStep: number;
  onSelectSection: (section: NavSection) => void;
}

const STATIONS: { step: number; label: string; target: NavSection }[] = [
  { step: 1, label: 'Upload Imagery', target: 'assessment' },
  { step: 2, label: 'Run Assessment', target: 'assessment' },
  { step: 3, label: '3 AI Modules', target: 'intelligence' },
  { step: 4, label: 'Corridor Risk', target: 'map' },
  { step: 5, label: 'Rescue & Routes', target: 'rescue' },
  { step: 6, label: 'Export Bundle', target: 'exports' },
];

export const WorkflowStationBar: React.FC<WorkflowStationBarProps> = ({
  completedSteps,
  currentStep,
  onSelectSection,
}) => {
  return (
    <div
      aria-label="Survey workflow progress"
      className="atlas-card-flat px-3 sm:px-4 py-2.5 bg-[var(--bg-surface)] overflow-x-auto"
    >
      <div className="flex items-center justify-between min-w-[640px] gap-2">
        <span className="font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--text-secondary)] shrink-0 pr-2">
          Traverse Line
        </span>

        <div className="flex-1 flex items-center">
          {STATIONS.map((st, idx) => {
            const isDone = completedSteps.includes(st.step);
            const isCurrent = currentStep === st.step;
            return (
              <React.Fragment key={st.step}>
                <button
                  type="button"
                  onClick={() => onSelectSection(st.target)}
                  className="inline-flex items-center gap-1.5 group cursor-pointer shrink-0"
                >
                  <span
                    className={`w-6 h-6 border-2 border-[var(--border-ink)] rounded-full flex items-center justify-center font-mono text-[11px] font-bold transition-colors ${
                      isDone
                        ? 'bg-[#1B5E56] text-[#FAF5EB]'
                        : isCurrent
                          ? 'bg-[var(--turmeric)] text-[#1C1A17]'
                          : 'bg-[var(--bg-surface-deep)] text-[var(--text-primary)] group-hover:bg-[var(--sand)]'
                    }`}
                  >
                    {isDone ? <Check className="w-3 h-3" strokeWidth={2.5} aria-hidden="true" /> : `0${st.step}`}
                  </span>
                  <span
                    className={`font-mono text-[11px] uppercase tracking-wider whitespace-nowrap ${
                      isCurrent
                        ? 'font-bold text-[var(--text-primary)] underline decoration-2 underline-offset-4'
                        : 'text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {st.label}
                  </span>
                </button>

                {idx < STATIONS.length - 1 && (
                  <div
                    aria-hidden="true"
                    className={`flex-1 h-[2px] mx-2 min-w-[16px] ${
                      isDone
                        ? 'bg-[var(--verdigris)]'
                        : 'border-t-2 border-dashed border-[var(--border-ink)]/35'
                    }`}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>
    </div>
  );
};
