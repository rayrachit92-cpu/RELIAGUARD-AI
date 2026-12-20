import React, { useState } from 'react';
import { AlertTriangle, Filter } from 'lucide-react';
import { CircularGauge } from '../components/CircularGauge';
import { ProgressiveDisclosure } from '../components/ProgressiveDisclosure';
import { IntegrityResult, SensorMetadataItem } from '../services/api';

interface SensorIntegrityPageProps {
  integrity: IntegrityResult | null;
  sensorMetadata: Record<string, SensorMetadataItem>;
  selectedEngine: number;
  onRunIntegrityCheck: () => void;
  isChecking: boolean;
}

export const SensorIntegrityPage: React.FC<SensorIntegrityPageProps> = ({
  integrity,
  sensorMetadata,
  selectedEngine,
  onRunIntegrityCheck,
  isChecking,
}) => {
  const [filterType, setFilterType] = useState<'all' | 'flagged' | 'nominal'>('all');

  const overallScore = integrity?.overall_score ?? 0;
  const overallPct = integrity?.overall_percentage ?? 0;
  const sensorScores = integrity?.sensor_scores ?? {};
  const componentScores = integrity?.component_scores ?? {};
  const faultFlags = integrity?.fault_flags ?? [];

  const sensorKeys = Object.keys(sensorScores);

  const filteredSensors = sensorKeys.filter((s) => {
    const status = integrity?.sensor_statuses[s];
    if (filterType === 'flagged') return status === 'WARNING' || status === 'FAULT';
    if (filterType === 'nominal') return status === 'HEALTHY';
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-4 rounded-2xl bg-aerospace-900/80 border border-slate-800/80 backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-mono font-bold text-slate-100 flex items-center gap-2">
            FIVE-FACTOR SENSOR INTEGRITY VERIFICATION
            <span className="text-xs px-2 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-500/30">
              UNIT #{selectedEngine}
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Research-based per-sensor telemetry checks across the selected channels in the current observation window.
          </p>
        </div>

        <button
          onClick={onRunIntegrityCheck}
          disabled={isChecking}
          className="px-4 py-2 rounded-lg text-xs font-mono font-semibold bg-cyan-600 hover:bg-cyan-500 text-white shadow-glow-cyan transition-all disabled:opacity-50"
        >
          {isChecking ? 'Re-evaluating Integrity...' : 'Re-calculate Integrity Score'}
        </button>
      </div>

      {/* Top Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Overall Score Circular Gauge */}
        <div className="md:col-span-1">
          <CircularGauge
            value={overallPct}
            title="OVERALL INTEGRITY (S)"
            size={150}
            strokeWidth={12}
            statusText={overallScore >= 0.85 ? 'NOMINAL' : overallScore >= 0.70 ? 'INSPECT' : 'ABSTAIN'}
          />
        </div>

        {/* 4 Research Checks Summary */}
        <div className="md:col-span-3 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {([['Missing data','missing'],['Noise','noise'],['Cross-sensor consistency','cross_consistency'],['Stuck-at','stuck_at'],['Drift','drift']] as const).map(([label,key])=>{
            const values=Object.values(componentScores).map(parts=>parts[key]);
            const mean=values.length?values.reduce((sum,value)=>sum+value,0)/values.length:null;
            return <div key={key} className="p-3.5 rounded-xl bg-aerospace-900/80 border border-slate-800 text-xs font-mono"><span className="text-[10px] text-slate-400 uppercase block mb-1">{label}</span><span className="text-xl font-bold text-cyan-300">{mean===null?'—':`${(mean*100).toFixed(1)}%`}</span><span className="text-[11px] text-slate-400 block mt-1">Mean across current sensors</span></div>;
          })}
        </div>
      </div>

      {/* Diagnostic Fault Alerts */}
      {faultFlags.length > 0 && (
        <div className="p-4 rounded-xl bg-amber-950/20 border border-amber-500/40 space-y-2">
          <div className="flex items-center gap-2 text-xs font-mono font-bold text-amber-400 uppercase">
            <AlertTriangle className="w-4 h-4" /> SENSOR INTEGRITY WARNINGS ({faultFlags.length})
          </div>
          <ul className="text-xs text-slate-300 space-y-1 pl-4 list-disc font-mono">
            {faultFlags.map((flag, i) => (
              <li key={i}>{flag}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Filter and Per-Sensor Cards Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-mono font-semibold text-slate-200">
            INDIVIDUAL SENSOR INTEGRITY BREAKDOWN (14 SENSORS)
          </h2>

          <div className="flex items-center gap-2 text-xs font-mono">
            <Filter className="w-3.5 h-3.5 text-slate-400" />
            <button
              onClick={() => setFilterType('all')}
              className={`px-2 py-0.5 rounded ${filterType === 'all' ? 'bg-cyan-500 text-white' : 'bg-slate-800 text-slate-400'}`}
            >
              All (14)
            </button>
            <button
              onClick={() => setFilterType('flagged')}
              className={`px-2 py-0.5 rounded ${filterType === 'flagged' ? 'bg-amber-500 text-white' : 'bg-slate-800 text-slate-400'}`}
            >
              Warning / fault
            </button>
            <button
              onClick={() => setFilterType('nominal')}
              className={`px-2 py-0.5 rounded ${filterType === 'nominal' ? 'bg-emerald-500 text-white' : 'bg-slate-800 text-slate-400'}`}
            >
              Healthy
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredSensors.map((s) => {
            const composite = sensorScores[s] ?? 0;
            const comps = componentScores[s] ?? { missing: 0, noise: 0, cross_consistency: 0, stuck_at: 0, drift: 0, composite: 0 };
            const meta = sensorMetadata[s];
            const status = integrity?.sensor_statuses[s] ?? 'FAULT';
            const isHealthy = status === 'HEALTHY';

            return (
              <div
                key={s}
                className={`p-4 rounded-xl border bg-aerospace-900/80 transition-all ${
                  isHealthy ? 'border-slate-800/80 hover:border-slate-700' : 'border-amber-500/50 bg-amber-950/10'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-mono font-bold text-cyan-400">{s.toUpperCase()}</span>
                    <span className="text-xs text-slate-300 font-sans truncate max-w-[140px]">{meta?.name}</span>
                  </div>
                  <span
                    className={`text-xs font-mono font-bold px-2 py-0.5 rounded border ${
                      isHealthy
                        ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-400'
                        : status === 'WARNING' ? 'bg-amber-950/60 border-amber-500/40 text-amber-400' : 'bg-rose-950/60 border-rose-500/40 text-rose-300'
                    }`}
                  >
                    {status} · {(composite * 100).toFixed(1)}%
                  </span>
                </div>

                {/* 4 Component Bars */}
                <div className="space-y-1.5 pt-2 border-t border-slate-800 text-[11px] font-mono">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Missing Data:</span>
                    <span className="text-slate-200">{(comps.missing * 100).toFixed(0)}%</span>
                  </div>
                  <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-cyan-400 h-full rounded-full" style={{ width: `${comps.missing * 100}%` }} />
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-slate-400">Noise Level:</span>
                    <span className="text-slate-200">{(comps.noise * 100).toFixed(0)}%</span>
                  </div>
                  <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-cyan-400 h-full rounded-full" style={{ width: `${comps.noise * 100}%` }} />
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-slate-400">Cross Consistency:</span>
                    <span className="text-slate-200">{(comps.cross_consistency * 100).toFixed(0)}%</span>
                  </div>
                  <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-cyan-400 h-full rounded-full" style={{ width: `${comps.cross_consistency * 100}%` }} />
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-slate-400">Stuck-At Check:</span>
                    <span className="text-slate-200">{(comps.stuck_at * 100).toFixed(0)}%</span>
                  </div>
                  <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-cyan-400 h-full rounded-full" style={{ width: `${comps.stuck_at * 100}%` }} />
                  </div>
                  <div className="flex items-center justify-between pt-1"><span className="text-slate-400">Drift:</span><span className="text-slate-200">{(comps.drift * 100).toFixed(0)}%</span></div><div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden"><div className="bg-cyan-400 h-full rounded-full" style={{ width: `${comps.drift * 100}%` }} /></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <ProgressiveDisclosure
        title="Sensor integrity checks"
        whatItMeans="Each sensor receives five scores between 0.0 and 1.0 for missing data, noise, cross-sensor consistency, stuck-at behavior, and drift. The per-sensor score is the minimum component score (weakest-link principle). The overall window integrity score S is the average across sensors."
        whyCalculated="A single stuck thermocouple or drifted pressure tap can drastically skew recurrent neural networks. By computing the minimum across the 4 checks, even localized transducer degradation is immediately caught."
        maintenanceImplication="If S < τ_l (0.70), maintenance engineers know sensor telemetry is untrustworthy and must be recalibrated or replaced before using AI prognostics."
      />
    </div>
  );
};
