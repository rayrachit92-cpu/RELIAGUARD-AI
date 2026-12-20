import React, { useEffect, useRef, useState } from 'react';
import { FlaskConical, Play, RotateCcw, AlertTriangle, ArrowRight, ShieldAlert, Activity } from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { api, AnalysisResponse } from '../services/api';
import { ProgressiveDisclosure } from '../components/ProgressiveDisclosure';

interface FaultSimulationLabProps {
  selectedEngine: number;
  initialAnalysis: AnalysisResponse | null;
}

export const FaultSimulationLab: React.FC<FaultSimulationLabProps> = ({
  selectedEngine,
  initialAnalysis,
}) => {
  const [targetSensor, setTargetSensor] = useState('s3');
  const [faultType, setFaultType] = useState('gaussian_noise');
  const [severity, setSeverity] = useState('medium');
  const [modelName, setModelName] = useState('LSTM');
  const [isSimulating, setIsSimulating] = useState(false);
  const [simResult, setSimResult] = useState<any>(null);
  const [simulationError, setSimulationError] = useState<string | null>(null);
  const requestRef = useRef(0);

  useEffect(() => {
    requestRef.current++;
    setIsSimulating(false);
    setSimResult(null);
    setSimulationError(null);
  }, [selectedEngine]);

  const handleApplyFault = async () => {
    const requestId = ++requestRef.current;
    const requestedEngine = selectedEngine;
    setIsSimulating(true);
    setSimulationError(null);
    try {
      const res = await api.simulateFault({
        engine_id: requestedEngine,
        sensor_name: targetSensor,
        fault_type: faultType,
        severity: severity,
        model_name: modelName,
      });
      if (requestId !== requestRef.current) return;
      if (res.engine_id !== requestedEngine) throw new Error(`Simulation response engine ${res.engine_id} did not match requested engine ${requestedEngine}`);
      setSimResult(res);
    } catch (e) {
      console.error(e);
      if (requestId === requestRef.current) setSimulationError('Fault simulation failed. Check the backend response and try again.');
    } finally {
      if (requestId === requestRef.current) setIsSimulating(false);
    }
  };

  const handleReset = () => {
    requestRef.current++;
    setIsSimulating(false);
    setSimResult(null);
    setSimulationError(null);
  };

  // Prepare chart comparison data
  const chartData = (simResult?.clean?.series ?? []).map((val: number, i: number) => ({
    cycle: i + 1,
    clean: Number(val.toFixed(3)),
    corrupted: Number((simResult?.corrupted?.series?.[i] ?? val).toFixed(3)),
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-4 rounded-2xl bg-aerospace-900/80 border border-slate-800/80 backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-mono font-bold text-slate-100 flex items-center gap-2">
            SYNTHETIC FAULT SIMULATION LAB
            <span className="text-xs px-2 py-0.5 rounded bg-amber-950/80 text-amber-400 border border-amber-500/30">
              BENCHMARK EXPERIMENTS
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Controlled empirical injection of physical and electrical sensor faults to verify reliability gate cutoff.
          </p>
        </div>

        <div className="text-[11px] font-mono px-3 py-1.5 rounded-lg bg-slate-900/80 border border-slate-800 text-slate-400">
          Synthetic benchmark traces — not live aircraft flight data.
        </div>
      </div>

      {/* Control Panel */}
      <div className="p-5 rounded-2xl bg-aerospace-900/80 border border-slate-800/80 shadow-panel backdrop-blur-md">
        <h2 className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-300 mb-4 flex items-center gap-2">
          <FlaskConical className="w-4 h-4 text-cyan-400" /> CONFIGURE INJECTION PARAMETERS
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Target Sensor */}
          <div className="space-y-1">
            <label className="text-[11px] font-mono text-slate-400 uppercase">Target Sensor:</label>
            <select
              value={targetSensor}
              onChange={(e) => setTargetSensor(e.target.value)}
              className="w-full bg-aerospace-950 px-3 py-2 rounded-lg border border-slate-800 text-xs font-mono text-cyan-300 focus:outline-none focus:border-cyan-500"
            >
              {['s2', 's3', 's4', 's7', 's8', 's9', 's11', 's12', 's13', 's14', 's15', 's17', 's20', 's21'].map(
                (s) => (
                  <option key={s} value={s}>
                    {s.toUpperCase()} - {s === 's3' ? 'HPC Outlet Temp' : s === 's7' ? 'HPC Pressure' : 'Turbofan Sensor'}
                  </option>
                )
              )}
            </select>
          </div>

          {/* Fault Type */}
          <div className="space-y-1">
            <label className="text-[11px] font-mono text-slate-400 uppercase">Fault Mode:</label>
            <select
              value={faultType}
              onChange={(e) => setFaultType(e.target.value)}
              className="w-full bg-aerospace-950 px-3 py-2 rounded-lg border border-slate-800 text-xs font-mono text-slate-200 focus:outline-none focus:border-cyan-500"
            >
              <option value="gaussian_noise">Gaussian High-Frequency Noise</option>
              <option value="linear_drift">Linear Additive Drift (Mid-window)</option>
              <option value="stuck_at">Stuck-at Frozen Transducer (ADC)</option>
              <option value="missing_samples">Sample Deletion / Dropped Packets</option>
            </select>
          </div>

          {/* Severity */}
          <div className="space-y-1">
            <label className="text-[11px] font-mono text-slate-400 uppercase">Severity Level:</label>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
              className="w-full bg-aerospace-950 px-3 py-2 rounded-lg border border-slate-800 text-xs font-mono text-slate-200 focus:outline-none focus:border-cyan-500"
            >
              <option value="low">Low Severity (Marginal degradation)</option>
              <option value="medium">Medium Severity (Typical fault)</option>
              <option value="high">High Severity (Severe breakdown)</option>
            </select>
          </div>

          {/* Predictor Model */}
          <div className="space-y-1">
            <label className="text-[11px] font-mono text-slate-400 uppercase">Predictor Architecture:</label>
            <select
              value={modelName}
              onChange={(e) => setModelName(e.target.value)}
              className="w-full bg-aerospace-950 px-3 py-2 rounded-lg border border-slate-800 text-xs font-mono text-slate-200 focus:outline-none focus:border-cyan-500"
            >
              <option value="LSTM">2-Layer LSTM</option>
              <option value="GRU">2-Layer GRU</option>
              <option value="Ridge">Ridge Baseline</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3 mt-4 pt-4 border-t border-slate-800">
          <button
            onClick={handleApplyFault}
            disabled={isSimulating}
            className="px-4 py-2 rounded-lg text-xs font-mono font-semibold bg-amber-600 hover:bg-amber-500 text-white shadow-[0_0_15px_rgba(245,158,11,0.3)] transition-all flex items-center gap-2 disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" />
            {isSimulating ? 'Injecting Fault...' : 'Inject Synthetic Fault'}
          </button>

          {simResult && (
            <button
              onClick={handleReset}
              className="px-4 py-2 rounded-lg text-xs font-mono font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-all flex items-center gap-2"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset to Clean Data
            </button>
          )}
        </div>
        {simulationError && <p role="alert" className="mt-3 text-sm text-rose-300">{simulationError}</p>}
      </div>

      {/* Comparison Results */}
      {simResult && (
        <div className="space-y-5">
          {/* Signal Comparison Chart */}
          <div className="p-5 rounded-2xl bg-aerospace-900/80 border border-slate-800/80 shadow-panel backdrop-blur-md">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-sm font-mono font-semibold text-slate-200">
                  OBSERVATION WINDOW (30 CYCLES): CLEAN VS CORRUPTED {targetSensor.toUpperCase()} SIGNAL
                </h2>
                <p className="text-xs text-slate-400">
                  Notice the deviation introduced by {faultType.replace('_', ' ')} at {severity} severity.
                </p>
              </div>
            </div>

            <div className="h-64 w-full">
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
                  <Line type="monotone" dataKey="clean" stroke="#00f2fe" strokeWidth={2} dot={false} name="Clean Baseline" />
                  <Line type="monotone" dataKey="corrupted" stroke="#ef4444" strokeWidth={2} strokeDasharray="3 3" dot={false} name="Corrupted Signal" />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Impact Matrix: Clean vs Corrupted */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Clean Window State */}
            <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-950/10 space-y-3 font-mono text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-emerald-500/20">
                <span className="font-bold text-emerald-400 uppercase tracking-wider">1. CLEAN BASELINE STATE</span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 text-[10px] font-bold">
                  {simResult.clean.gate.decision}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-400">Integrity Score S:</span>
                <span className="font-bold text-slate-100">
                  {(simResult.clean.integrity.overall_score * 100).toFixed(1)}%
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Predicted RUL:</span>
                <span className="font-bold text-cyan-400">
                  {simResult.clean.prediction.predicted_rul?.toFixed(1)} Cycles
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Epistemic Uncertainty (σ):</span>
                <span className="font-bold text-slate-200">
                  {simResult.clean.prediction.uncertainty?.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">90% Interval Width (w):</span>
                <span className="font-bold text-slate-200">
                  {simResult.clean.prediction.conformal_interval?.width?.toFixed(1)}
                </span>
              </div>
            </div>

            {/* Corrupted State */}
            <div
              className={`p-4 rounded-xl border space-y-3 font-mono text-xs ${
                simResult.corrupted.gate.decision === 'ABSTAIN'
                  ? 'border-red-500/50 bg-red-950/20 shadow-[0_0_20px_rgba(239,68,68,0.3)]'
                  : 'border-amber-500/40 bg-amber-950/20'
              }`}
            >
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="font-bold text-amber-400 uppercase tracking-wider">
                  2. CORRUPTED STATE ({simResult.target_sensor.toUpperCase()})
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    simResult.corrupted.gate.decision === 'ABSTAIN'
                      ? 'bg-red-500/20 text-red-400 border border-red-500/40'
                      : 'bg-amber-500/20 text-amber-400'
                  }`}
                >
                  {simResult.corrupted.gate.decision}
                </span>
              </div>

              <div className="flex justify-between">
                <span className="text-slate-400">Integrity Score S:</span>
                <span
                  className={`font-bold ${
                    simResult.corrupted.integrity.overall_score < 0.7 ? 'text-red-400' : 'text-amber-400'
                  }`}
                >
                  {(simResult.corrupted.integrity.overall_score * 100).toFixed(1)}% (Drop: -
                  {(simResult.delta.integrity_drop * 100).toFixed(1)}%)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Operational RUL Released:</span>
                <span className="font-bold text-red-400">
                  {simResult.corrupted.gate.decision === 'ABSTAIN'
                    ? 'WITHHELD FOR SAFETY'
                    : `${simResult.corrupted.prediction.predicted_rul?.toFixed(1)} Cycles`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Epistemic Uncertainty (σ):</span>
                <span className="font-bold text-slate-200">
                  {simResult.corrupted.prediction.uncertainty?.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Uncertainty change:</span>
                <span className="font-bold text-slate-200">
                  {simResult.delta.uncertainty_change > 0 ? '+' : ''}{simResult.delta.uncertainty_change?.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Decision Transition:</span>
                <span className="font-bold text-cyan-300">{simResult.delta.gate_transition}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      <ProgressiveDisclosure
        title="Why Synthetic Fault Injection Is Essential for Research Validation"
        whatItMeans="In aircraft flight operations, sensor faults occur unpredictably over thousands of flight hours. Synthetic fault injection stress-tests whether the reliability gate safely cuts off RUL predictions before corrupted sensor data produces erroneous maintenance decisions."
        whyCalculated="Neural networks trained on clean data lack an inherent abstention mechanism; when fed drifted or stuck inputs, they extrapolate blindly. Gating acts as an empirical safety shutoff."
        maintenanceImplication="Synthetic fault experiments let researchers observe how integrity scores, prediction uncertainty, and the reliability gate respond to controlled signal changes. They do not establish aircraft safety or operational readiness."
      />
    </div>
  );
};
