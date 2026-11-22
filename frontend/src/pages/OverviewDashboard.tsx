import React, { useState } from 'react';
import {
  Activity,
  ShieldCheck,
  TrendingDown,
  Gauge,
  Sliders,
  ChevronRight,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import { Turbofan3D } from '../components/Turbofan3D';
import { CircularGauge } from '../components/CircularGauge';
import { ReliabilityCard } from '../components/ReliabilityCard';
import { MetricCard } from '../components/MetricCard';
import { ProgressiveDisclosure } from '../components/ProgressiveDisclosure';
import { AnalysisResponse, EngineHistoryResponse } from '../services/api';

interface OverviewDashboardProps {
  analysis: AnalysisResponse | null;
  history: EngineHistoryResponse | null;
  selectedEngine: number;
  selectedModel: string;
  onNavigate: (page: string) => void;
  onRunAnalysis: () => void;
  isAnalyzing: boolean;
}

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  analysis,
  history,
  selectedEngine,
  selectedModel,
  onNavigate,
  onRunAnalysis,
  isAnalyzing,
}) => {
  const [selectedSensorKey, setSelectedSensorKey] = useState<string>('s3'); // HPC outlet temp

  // Fallback defaults if analysis is loading
  const integrityScore = analysis ? analysis.integrity.overall_score * 100 : 94.2;
  const predictedRUL = analysis?.prediction?.predicted_rul ?? 112.0;
  const uncertainty = analysis?.prediction?.uncertainty ?? 4.2;
  const interval = analysis?.prediction?.conformal_interval ?? { lower: 85.0, upper: 125.0, width: 40.0 };
  const currentCycle = history?.total_cycles ?? 31;
  const groundTruthRUL = history?.ground_truth_rul ?? analysis?.ground_truth_rul ?? 112.0;

  // Prepare chart series from history for selected sensor
  const chartData = (history?.cycles ?? []).map((c, i) => ({
    cycle: c,
    value: history?.raw_sensors[selectedSensorKey]?.[i] ?? 0,
    scaled: (history?.scaled_sensors[selectedSensorKey]?.[i] ?? 0) * 100,
  }));

  const sensorName = history?.sensor_metadata[selectedSensorKey]?.name ?? selectedSensorKey.toUpperCase();
  const sensorUnit = history?.sensor_metadata[selectedSensorKey]?.unit ?? '';

  // 6 key telemetry matrix sensors matching reference image
  const matrixSensors = [
    { key: 's2', label: 'LPC Outlet Temp', unit: '°R' },
    { key: 's3', label: 'HPC Outlet Temp', unit: '°R' },
    { key: 's4', label: 'LPT Outlet Temp', unit: '°R' },
    { key: 's7', label: 'HPC Pressure', unit: 'psia' },
    { key: 's8', label: 'Fan Speed', unit: 'rpm' },
    { key: 's17', label: 'Bleed Enthalpy', unit: 'BTU/lbm' },
  ];

  return (
    <div className="space-y-6">
      {/* Top Banner with Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-aerospace-900/80 border border-slate-800/80 backdrop-blur-md shadow-panel">
        <div>
          <h1 className="text-xl font-mono font-bold text-slate-100 flex items-center gap-2">
            AEROSPACE TURBOFAN MONITORING
            <span className="text-xs px-2 py-0.5 rounded bg-cyan-950/80 text-cyan-400 border border-cyan-500/30">
              UNIT #{selectedEngine}
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time sensor integrity assessment and uncertainty-bounded remaining useful life prognostics.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigate('monitoring')}
            className="px-3 py-1.5 rounded-lg text-xs font-mono text-slate-300 bg-slate-800/70 hover:bg-slate-700/80 border border-slate-700 transition-all flex items-center gap-1"
          >
            All 14 Sensors <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => onNavigate('simulation')}
            className="px-3.5 py-1.5 rounded-lg text-xs font-mono font-medium text-cyan-300 bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-500/40 transition-all shadow-glow-cyan flex items-center gap-1.5"
          >
            Fault Lab <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* MAIN COCKPIT DASHBOARD (MATCHING THE UPLOADED REFERENCE IMAGE) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* LEFT SECTION — ENGINE INDICATORS (25% width on large screens) */}
        <div className="lg:col-span-3 space-y-4 flex flex-col justify-between">
          <MetricCard
            label="OPERATING CYCLES"
            value={currentCycle}
            unit="Cycles Run"
            subValue="30-Cycle Window"
            subText="Observation window [t-29, t]"
            icon={<Activity className="w-3.5 h-3.5 text-cyan-400" />}
            variant="cyan"
          />

          <MetricCard
            label="PREDICTED RUL"
            value={analysis?.gate.decision === 'ABSTAIN' ? 'WITHHELD' : predictedRUL.toFixed(0)}
            unit={analysis?.gate.decision === 'ABSTAIN' ? '' : 'Cycles Left'}
            subValue={selectedModel}
            subText={
              analysis?.gate.decision === 'ABSTAIN'
                ? 'Integrity failed safety threshold'
                : `Ground Truth: ${groundTruthRUL.toFixed(0)} Cycles`
            }
            icon={<TrendingDown className="w-3.5 h-3.5 text-cyan-400" />}
            variant={analysis?.gate.decision === 'ABSTAIN' ? 'red' : 'cyan'}
            isLarge
          />

          <MetricCard
            label="SENSOR INTEGRITY"
            value={`${integrityScore.toFixed(1)}%`}
            unit="Composite Score"
            subValue={integrityScore >= 85 ? 'NOMINAL' : integrityScore >= 70 ? 'MARGINAL' : 'CRITICAL'}
            subText="Min across missing, noise, drift & stuck"
            icon={<ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />}
            variant={integrityScore >= 85 ? 'emerald' : integrityScore >= 70 ? 'amber' : 'red'}
          />

          <div className="p-3.5 rounded-xl bg-aerospace-900/80 border border-slate-800/80 text-xs font-mono">
            <span className="text-slate-400 block mb-1 uppercase tracking-wider text-[10px]">
              GROUND TRUTH COMPARISON
            </span>
            <div className="flex items-center justify-between">
              <span className="text-slate-300">FD001 Actual:</span>
              <span className="font-bold text-slate-100">{groundTruthRUL.toFixed(1)} Cycles</span>
            </div>
            <div className="flex items-center justify-between mt-1">
              <span className="text-slate-300">Model Error:</span>
              <span className="font-bold text-cyan-400">
                {analysis?.gate.decision === 'ABSTAIN'
                  ? 'N/A (Gated)'
                  : `${Math.abs(predictedRUL - groundTruthRUL).toFixed(1)} Cycles`}
              </span>
            </div>
          </div>
        </div>

        {/* CENTER SECTION — 3D TURBOFAN ENGINE (50% width on large screens) */}
        <div className="lg:col-span-5 h-[380px] rounded-2xl bg-aerospace-900/80 border border-cyan-500/20 shadow-panel backdrop-blur-md relative overflow-hidden flex items-center justify-center">
          <Turbofan3D integrityScore={integrityScore / 100} interactive={true} />
        </div>

        {/* RIGHT SECTION — PREDICTIVE MAINTENANCE INDICATORS (25% width on large screens) */}
        <div className="lg:col-span-4 space-y-4 flex flex-col justify-between">
          {/* Progress Bars & Uncertainty */}
          <div className="p-4 rounded-xl bg-aerospace-900/80 border border-slate-800/80 shadow-panel backdrop-blur-md space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider font-semibold text-slate-200">
                Predictive Maintenance Indicators
              </span>
              <span className="text-[10px] font-mono text-cyan-400">FD001</span>
            </div>

            {/* Remaining Useful Life Meter */}
            <div>
              <div className="flex justify-between text-xs font-mono text-slate-400 mb-1">
                <span>RUL Remaining Ratio:</span>
                <span className="text-cyan-300">{Math.min(100, Math.round((predictedRUL / 125) * 100))}%</span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-cyan-400 h-full rounded-full transition-all duration-500 shadow-glow-cyan"
                  style={{ width: `${Math.min(100, Math.max(5, (predictedRUL / 125) * 100))}%` }}
                />
              </div>
            </div>

            {/* Sensor Integrity Meter */}
            <div>
              <div className="flex justify-between text-xs font-mono text-slate-400 mb-1">
                <span>Sensor Integrity (S):</span>
                <span className={integrityScore >= 85 ? 'text-emerald-400' : 'text-amber-400'}>
                  {integrityScore.toFixed(1)}%
                </span>
              </div>
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    integrityScore >= 85 ? 'bg-emerald-400' : integrityScore >= 70 ? 'bg-amber-400' : 'bg-red-400'
                  }`}
                  style={{ width: `${integrityScore}%` }}
                />
              </div>
            </div>

            {/* Conformal Uncertainty metrics */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-800 text-xs font-mono">
              <div className="p-2 rounded bg-aerospace-950/60 border border-slate-800">
                <span className="text-[10px] text-slate-400 block">MC Uncertainty (σ)</span>
                <span className="text-sm font-bold text-slate-200">{uncertainty.toFixed(2)} cycles</span>
              </div>
              <div className="p-2 rounded bg-aerospace-950/60 border border-slate-800">
                <span className="text-[10px] text-slate-400 block">90% Interval Width (w)</span>
                <span className="text-sm font-bold text-slate-200">{interval.width.toFixed(1)} cycles</span>
              </div>
            </div>
          </div>

          {/* Reliability Decision Gate Card */}
          <ReliabilityCard gate={analysis?.gate ?? null} onExploreGate={() => onNavigate('gate')} />
        </div>
      </div>

      {/* LOWER SECTION — SENSOR CHART, TELEMETRY MATRIX, AND SENSOR INTEGRITY GAUGE */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Sensor Monitoring Interactive Chart (7 cols) */}
        <div className="lg:col-span-7 p-4 rounded-2xl bg-aerospace-900/80 border border-slate-800/80 shadow-panel backdrop-blur-md flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <span className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-200 block">
                SENSOR TELEMETRY HISTORY
              </span>
              <span className="text-[11px] text-slate-400">
                {sensorName} ({sensorUnit}) across operating cycles
              </span>
            </div>

            {/* Quick sensor selector chips */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {['s2', 's3', 's4', 's7', 's8', 's11', 's17'].map((s) => (
                <button
                  key={s}
                  onClick={() => setSelectedSensorKey(s)}
                  className={`px-2 py-0.5 text-xs font-mono rounded transition-all ${
                    selectedSensorKey === s
                      ? 'bg-cyan-500 text-white font-bold shadow-glow-cyan'
                      : 'bg-slate-800/80 text-slate-400 hover:text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  {s.toUpperCase()}
                </button>
              ))}
            </div>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="cyanGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00f2fe" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#00f2fe" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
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
                  itemStyle={{ color: '#00f2fe' }}
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke="#00f2fe"
                  strokeWidth={2}
                  fillOpacity={1}
                  fill="url(#cyanGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Sensor Matrix Cards (3 cols) */}
        <div className="lg:col-span-3 grid grid-cols-2 gap-2.5">
          {matrixSensors.map((s) => {
            const rawVals = history?.raw_sensors[s.key];
            const latestVal = rawVals && rawVals.length > 0 ? rawVals[rawVals.length - 1] : 0;
            return (
              <div
                key={s.key}
                onClick={() => setSelectedSensorKey(s.key)}
                className={`p-2.5 rounded-xl bg-aerospace-900/80 border transition-all cursor-pointer ${
                  selectedSensorKey === s.key
                    ? 'border-cyan-500/60 shadow-glow-cyan bg-cyan-950/30'
                    : 'border-slate-800/80 hover:border-slate-700'
                }`}
              >
                <span className="text-[10px] font-mono uppercase text-slate-400 block truncate">
                  {s.label}
                </span>
                <div className="flex items-baseline gap-1 mt-1">
                  <span className="text-base font-bold font-mono text-slate-100">
                    {latestVal.toFixed(1)}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">{s.unit}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Circular Sensor Integrity Gauge (2 cols) */}
        <div className="lg:col-span-2 flex flex-col justify-center">
          <CircularGauge
            value={integrityScore}
            title="SENSOR INTEGRITY"
            size={135}
            strokeWidth={10}
            statusText={integrityScore >= 85 ? 'HEALTHY' : 'CAUTION'}
            onActionClick={() => onNavigate('integrity')}
            actionLabel="View Checks"
          />
        </div>
      </div>

      {/* EDUCATIONAL PROGRESSIVE DISCLOSURE PANEL */}
      <ProgressiveDisclosure
        title="Reliability Gating Methodology"
        whatItMeans="In safety-critical aviation, ordinary deep learning algorithms make overconfident RUL estimates even when sensors fail or undergo severe physical drift. RELIAGUARD AI calculates a multi-factor sensor integrity score S before triggering deep recurrent neural networks."
        whyCalculated="Sensor faults (such as thermocouple drift, stuck-at ADC faults, or excessive high-frequency noise) distort temporal patterns, causing models to predict incorrect remaining cycles and risking catastrophic in-flight shutdown."
        maintenanceImplication="If S is below safety threshold τ_l, RUL is withheld under an ABSTAIN directive to protect airworthiness. An INSPECT state alerts line technicians to examine borescopes and verify transducer calibration."
        technicalDetails="NASA C-MAPSS FD001 dataset with 14 selected informative sensors (7 constant sensors removed). RUL capped at 125 cycles. 30 Monte Carlo Dropout stochastic passes estimate epistemic uncertainty σ. Conformal prediction quantile q produces 90% target coverage intervals."
      />
    </div>
  );
};
