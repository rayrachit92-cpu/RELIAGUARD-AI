import React, { useState } from 'react';
import { Activity, Sliders, Eye, EyeOff, Layers } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { EngineHistoryResponse } from '../services/api';
import { ProgressiveDisclosure } from '../components/ProgressiveDisclosure';

interface EngineMonitoringProps {
  history: EngineHistoryResponse | null;
  selectedEngine: number;
}

const PALETTE = [
  '#00f2fe', '#38bdf8', '#818cf8', '#c084fc',
  '#f472b6', '#fb7185', '#fbbf24', '#34d399',
  '#4ade80', '#2dd4bf', '#22d3ee', '#60a5fa',
  '#a78bfa', '#e879f9'
];

export const EngineMonitoring: React.FC<EngineMonitoringProps> = ({ history, selectedEngine }) => {
  const [showScaled, setShowScaled] = useState(false);
  const [activeSensors, setActiveSensors] = useState<string[]>(['s2', 's3', 's4', 's7']);
  const [cycleRange, setCycleRange] = useState<[number, number]>([1, 100]);

  const maxCycles = history?.total_cycles ?? 100;
  const sensorKeys = Object.keys(history?.raw_sensors ?? {});

  const toggleSensor = (key: string) => {
    setActiveSensors((prev) =>
      prev.includes(key) ? (prev.length > 1 ? prev.filter((k) => k !== key) : prev) : [...prev, key]
    );
  };

  const chartData = (history?.cycles ?? []).map((cycle, i) => {
    const pt: Record<string, number> = { cycle };
    sensorKeys.forEach((k) => {
      pt[k] = showScaled
        ? history?.scaled_sensors[k]?.[i] ?? 0
        : history?.raw_sensors[k]?.[i] ?? 0;
    });
    return pt;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-4 rounded-2xl bg-aerospace-900/80 border border-slate-800/80 backdrop-blur-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-mono font-bold text-slate-100 flex items-center gap-2">
            ENGINE SENSOR TIME-SERIES MONITORING
            <span className="text-xs px-2 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-500/30">
              UNIT #{selectedEngine}
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Inspection of all 14 selected informative turbofan sensors across total operating life ({maxCycles} cycles).
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowScaled(!showScaled)}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-medium border flex items-center gap-1.5 transition-all ${
              showScaled
                ? 'bg-cyan-950/80 border-cyan-500/40 text-cyan-300 shadow-glow-cyan'
                : 'bg-slate-800 border-slate-700 text-slate-300'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            {showScaled ? 'View Mode: Min-Max [0, 1]' : 'View Mode: Physical Engineering Units'}
          </button>
        </div>
      </div>

      {/* Sensor Toggle Buttons (All 14 Informative Sensors) */}
      <div className="p-4 rounded-xl bg-aerospace-900/80 border border-slate-800/80">
        <div className="text-xs font-mono uppercase tracking-wider text-slate-400 mb-2">
          SELECT SENSORS TO GRAPH ({activeSensors.length} ACTIVE):
        </div>
        <div className="flex flex-wrap gap-2">
          {sensorKeys.map((s, idx) => {
            const isActive = activeSensors.includes(s);
            const meta = history?.sensor_metadata[s];
            return (
              <button
                key={s}
                onClick={() => toggleSensor(s)}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-all border flex items-center gap-1.5 ${
                  isActive
                    ? 'border-cyan-500/50 bg-cyan-950/50 text-slate-100 shadow-glow-cyan'
                    : 'border-slate-800 bg-slate-900/40 text-slate-500 hover:text-slate-300'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: isActive ? PALETTE[idx % PALETTE.length] : '#475569' }}
                />
                <span className="font-bold">{s.toUpperCase()}</span>
                <span className="text-[10px] text-slate-400 truncate max-w-[120px]">{meta?.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Multi-Sensor Trend Chart */}
      <div className="p-5 rounded-2xl bg-aerospace-900/80 border border-slate-800/80 shadow-panel backdrop-blur-md">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-sm font-mono font-semibold text-slate-200">
              DEGRADATION TRAJECTORIES ACROSS CYCLES
            </h2>
            <span className="text-xs font-mono text-slate-400">
              Ground-Truth RUL for this engine:{' '}
              <span className="text-cyan-400 font-bold">{history?.ground_truth_rul ?? 'Unknown'} Cycles</span>
            </span>
          </div>
        </div>

        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <XAxis dataKey="cycle" stroke="#64748b" fontSize={11} tickLine={false} />
              <YAxis stroke="#64748b" fontSize={11} tickLine={false} domain={['auto', 'auto']} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#090f1d',
                  borderColor: '#1e293b',
                  borderRadius: '8px',
                  fontSize: '11px',
                  fontFamily: 'monospace',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px', fontFamily: 'monospace' }} />
              {activeSensors.map((s, idx) => (
                <Line
                  key={s}
                  type="monotone"
                  dataKey={s}
                  stroke={PALETTE[sensorKeys.indexOf(s) % PALETTE.length]}
                  strokeWidth={2}
                  dot={false}
                  name={`${s.toUpperCase()} - ${history?.sensor_metadata[s]?.name || ''}`}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Sensor Data Cards (14 Sensors Grid) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        {sensorKeys.map((s) => {
          const meta = history?.sensor_metadata[s];
          const rawVals = history?.raw_sensors[s] ?? [];
          const firstVal = rawVals.length > 0 ? rawVals[0] : 0;
          const lastVal = rawVals.length > 0 ? rawVals[rawVals.length - 1] : 0;
          const delta = lastVal - firstVal;
          const pct = firstVal !== 0 ? (delta / firstVal) * 100 : 0;

          return (
            <div
              key={s}
              className="p-3.5 rounded-xl bg-aerospace-900/80 border border-slate-800/80 hover:border-cyan-500/30 transition-all text-xs font-mono"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-cyan-400 text-sm">{s.toUpperCase()}</span>
                <span className="text-[10px] text-slate-400">{meta?.unit}</span>
              </div>
              <div className="text-slate-300 font-sans font-medium mb-2 truncate" title={meta?.name}>
                {meta?.name}
              </div>
              <div className="flex items-baseline justify-between pt-1 border-t border-slate-800">
                <span className="text-slate-400 text-[11px]">Latest Value:</span>
                <span className="text-slate-100 font-bold">{lastVal.toFixed(2)}</span>
              </div>
              <div className="flex items-baseline justify-between text-[11px] mt-0.5">
                <span className="text-slate-400">Total Drift:</span>
                <span className={pct > 0 ? 'text-amber-400' : 'text-cyan-400'}>
                  {pct > 0 ? '+' : ''}
                  {pct.toFixed(1)}%
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <ProgressiveDisclosure
        title="Sensor Degradation Physics in FD001"
        whatItMeans="NASA C-MAPSS simulates single-fault HPC (High Pressure Compressor) degradation at sea level. As compressor blade clearances widen and fouling accumulates, thermal and aerodynamic parameters show pronounced non-linear drifts over flight cycles."
        whyCalculated="Monitoring individual sensor drift distinguishes gradual physical wear from sudden electrical or transducer sensor failures."
        maintenanceImplication="Sensors like HPC outlet temperature (s3) and bleed enthalpy (s17) typically rise as compressor efficiency drops, providing clear precursors to maintenance."
      />
    </div>
  );
};
