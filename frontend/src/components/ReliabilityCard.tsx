import React from 'react';
import { ShieldCheck, AlertTriangle, ShieldAlert, Info, ArrowRight } from 'lucide-react';
import { GateResult } from '../services/api';

interface ReliabilityCardProps {
  gate: GateResult | null;
  onExploreGate?: () => void;
}

export const ReliabilityCard: React.FC<ReliabilityCardProps> = ({ gate, onExploreGate }) => {
  if (!gate) {
    return (
      <div className="p-4 rounded-xl bg-aerospace-900/80 border border-slate-800 text-slate-400 text-sm flex items-center justify-center">
        No reliability decision evaluated yet.
      </div>
    );
  }

  const { decision, color, rul_released, prediction_interval_released, reasons, action_recommendation, triggered_conditions } = gate;

  const config = {
    ESTIMATE: {
      border: 'border-emerald-500/40',
      bg: 'bg-emerald-950/20',
      badgeBg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
      icon: <ShieldCheck className="w-5 h-5 text-emerald-400" />,
      title: 'ESTIMATE // RUL RELEASED',
      desc: 'Operational safety criteria satisfied. Calibrated prediction interval authorized for dispatch planning.',
    },
    INSPECT: {
      border: 'border-amber-500/40',
      bg: 'bg-amber-950/20',
      badgeBg: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
      icon: <AlertTriangle className="w-5 h-5 text-amber-400" />,
      title: 'INSPECT // CAUTION ADVISORY',
      desc: 'Integrity marginal or epistemic uncertainty elevated. Physical verification recommended before flight release.',
    },
    ABSTAIN: {
      border: 'border-red-500/50 shadow-[0_0_20px_-3px_rgba(239,68,68,0.3)]',
      bg: 'bg-red-950/25',
      badgeBg: 'bg-red-500/10 text-red-400 border-red-500/30',
      icon: <ShieldAlert className="w-5 h-5 text-red-400" />,
      title: 'ABSTAIN // RUL WITHHELD',
      desc: 'Telemetry integrity failed safety threshold (S < τ_l). Releasing an operational RUL estimate is unsafe.',
    },
  }[decision];

  return (
    <div className={`p-4 rounded-xl border backdrop-blur-md transition-all ${config.border} ${config.bg}`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          {config.icon}
          <span className="font-mono font-semibold text-sm tracking-wide text-slate-200">
            RELIABILITY GATE
          </span>
        </div>
        <span className={`px-2.5 py-0.5 rounded-full text-xs font-mono font-bold border ${config.badgeBg}`}>
          {decision}
        </span>
      </div>

      {/* RUL Release Status */}
      <div className="mb-3 p-3 rounded-lg bg-aerospace-950/60 border border-slate-800/80">
        <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider mb-1">
          OPERATIONAL RUL STATUS
        </div>
        {decision === 'ABSTAIN' ? (
          <div className="flex items-baseline gap-2">
            <span className="text-xl font-bold font-mono text-red-400 tracking-tight">
              WITHHELD
            </span>
            <span className="text-xs text-slate-400 font-mono">
              (Raw estimate withheld to prevent safety hazard)
            </span>
          </div>
        ) : (
          <div className="flex items-baseline gap-3">
            <span className="text-2xl font-bold font-mono text-cyan-400">
              {rul_released?.toFixed(1)} <span className="text-sm font-normal text-slate-300">Cycles</span>
            </span>
            {prediction_interval_released && (
              <span className="text-xs font-mono text-slate-400">
                90% Target: [{prediction_interval_released.lower.toFixed(1)}, {prediction_interval_released.upper.toFixed(1)}]
              </span>
            )}
          </div>
        )}
      </div>

      {/* Decision Justification */}
      <div className="space-y-1.5 mb-3">
        <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider flex items-center gap-1">
          <Info className="w-3 h-3 text-cyan-400" /> DECISION LOGIC & TRIGGERED CONDITIONS
        </div>
        <ul className="text-xs text-slate-300 space-y-1 pl-1">
          {reasons.map((r, i) => (
            <li key={i} className="flex items-start gap-1.5 font-sans">
              <span className="text-cyan-400 font-mono mt-0.5">•</span>
              <span>{r}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Action Recommendation */}
      <div className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800 text-xs">
        <span className="font-mono text-cyan-400 font-semibold uppercase tracking-wider block mb-0.5">
          RECOMMENDED PROTOCOL:
        </span>
        <span className="text-slate-300">{action_recommendation}</span>
      </div>

      {onExploreGate && (
        <button
          onClick={onExploreGate}
          className="mt-3 w-full py-1.5 px-3 rounded-lg text-xs font-mono font-medium flex items-center justify-center gap-1.5 bg-cyan-950/40 hover:bg-cyan-900/50 text-cyan-300 border border-cyan-500/20 hover:border-cyan-400/50 transition-all"
        >
          View Gate Architecture & Thresholds <ArrowRight className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
};
