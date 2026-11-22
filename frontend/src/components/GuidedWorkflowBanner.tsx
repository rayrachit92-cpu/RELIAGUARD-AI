import React from 'react';
import { CheckCircle2, Circle } from 'lucide-react';

interface GuidedWorkflowBannerProps {
  currentStep: number;
  onStepClick?: (step: number) => void;
}

const STEPS = [
  { id: 1, label: "Select Engine", short: "Engine" },
  { id: 2, label: "Inspect Sensors", short: "Sensors" },
  { id: 3, label: "Sensor Integrity", short: "Integrity" },
  { id: 4, label: "Predict RUL", short: "Prediction" },
  { id: 5, label: "Quantify Uncertainty", short: "Uncertainty" },
  { id: 6, label: "Reliability Gate", short: "Gate" },
  { id: 7, label: "Explain Decision", short: "Decision" },
];

export const GuidedWorkflowBanner: React.FC<GuidedWorkflowBannerProps> = ({
  currentStep,
  onStepClick,
}) => {
  return (
    <div className="w-full bg-aerospace-900/90 border border-slate-800/80 rounded-xl p-3 shadow-panel backdrop-blur-md mb-6">
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
          RELIABILITY-GATED RESEARCH PIPELINE PROGRESSION
        </span>
        <span className="text-xs font-mono font-bold text-cyan-400">
          STEP {currentStep} OF {STEPS.length}: {STEPS[currentStep - 1]?.label}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-1.5">
        {STEPS.map((s) => {
          const isDone = s.id < currentStep;
          const isCurrent = s.id === currentStep;

          return (
            <button
              key={s.id}
              onClick={() => onStepClick?.(s.id)}
              className={`flex items-center gap-1.5 p-2 rounded-lg text-left transition-all text-xs font-mono border ${
                isCurrent
                  ? 'bg-cyan-950/70 border-cyan-500/50 text-cyan-300 shadow-glow-cyan'
                  : isDone
                  ? 'bg-slate-900/40 border-slate-800 text-emerald-400'
                  : 'bg-slate-900/20 border-slate-800/50 text-slate-500 hover:text-slate-400'
              }`}
            >
              {isDone ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              ) : isCurrent ? (
                <div className="w-3.5 h-3.5 rounded-full border-2 border-cyan-400 flex items-center justify-center shrink-0">
                  <div className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-ping" />
                </div>
              ) : (
                <Circle className="w-3.5 h-3.5 text-slate-600 shrink-0" />
              )}
              <span className="truncate">{s.short}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
