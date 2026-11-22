import React, { useState } from 'react';
import { GitFork, ShieldCheck, AlertTriangle, ShieldAlert, Sliders, CheckCircle, XCircle } from 'lucide-react';
import { ReliabilityCard } from '../components/ReliabilityCard';
import { ProgressiveDisclosure } from '../components/ProgressiveDisclosure';
import { AnalysisResponse, api } from '../services/api';

interface ReliabilityGatePageProps {
  analysis: AnalysisResponse | null;
  selectedEngine: number;
}

export const ReliabilityGatePage: React.FC<ReliabilityGatePageProps> = ({
  analysis,
  selectedEngine,
}) => {
  // Threshold state with research defaults
  const [tauL, setTauL] = useState<number>(0.70);
  const [tauH, setTauH] = useState<number>(0.85);
  const [wMax, setWMax] = useState<number>(35.0);
  const [rCrit, setRCrit] = useState<number>(15.0);

  const integrityScore = analysis?.integrity.overall_score ?? 0.942;
  const predRul = analysis?.prediction.predicted_rul ?? 112.0;
  const lowerBound = analysis?.prediction.conformal_interval.lower ?? 85.0;
  const upperBound = analysis?.prediction.conformal_interval.upper ?? 125.0;
  const intervalWidth = analysis?.prediction.conformal_interval.width ?? 40.0;
  const uncertainty = analysis?.prediction.uncertainty ?? 4.2;

  // Live evaluation with adjusted thresholds
  const isAbstain = integrityScore < tauL;
  const isInspectIntegrity = integrityScore >= tauL && integrityScore < tauH;
  const isInspectWidth = intervalWidth > wMax;
  const isInspectCritical = lowerBound < rCrit;
  const isInspect = !isAbstain && (isInspectIntegrity || isInspectWidth || isInspectCritical);
  const isEstimate = !isAbstain && !isInspect;

  const currentDecision = isAbstain ? 'ABSTAIN' : isInspect ? 'INSPECT' : 'ESTIMATE';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-4 rounded-2xl bg-aerospace-900/80 border border-slate-800/80 backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-mono font-bold text-slate-100 flex items-center gap-2">
            RELIABILITY DECISION GATE ARCHITECTURE
            <span className="text-xs px-2 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-500/30">
              CORE CONTRIBUTION
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Safety-critical tri-state gating mechanism reconciling telemetry integrity with epistemic uncertainty bounds.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-slate-400">Current Output:</span>
          <span
            className={`px-3 py-1 rounded-full text-xs font-mono font-bold border ${
              currentDecision === 'ESTIMATE'
                ? 'bg-emerald-950/60 border-emerald-500 text-emerald-400'
                : currentDecision === 'INSPECT'
                ? 'bg-amber-950/60 border-amber-500 text-amber-400'
                : 'bg-red-950/60 border-red-500 text-red-400 shadow-[0_0_12px_rgba(239,68,68,0.4)]'
            }`}
          >
            {currentDecision}
          </span>
        </div>
      </div>

      {/* Interactive Threshold Tuner & Active Inputs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Interactive Gate Flowchart */}
        <div className="lg:col-span-7 p-5 rounded-2xl bg-aerospace-900/80 border border-slate-800/80 shadow-panel backdrop-blur-md space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-mono font-semibold text-slate-200 flex items-center gap-2">
              <GitFork className="w-4 h-4 text-cyan-400" /> DECISION LOGIC FLOWCHART
            </h2>
            <span className="text-[11px] font-mono text-slate-400">Deterministic Rule Evaluation</span>
          </div>

          {/* Step 1: Abstention Branch */}
          <div
            className={`p-3.5 rounded-xl border transition-all ${
              isAbstain
                ? 'bg-red-950/30 border-red-500/60 shadow-[0_0_15px_rgba(239,68,68,0.3)]'
                : 'bg-aerospace-950/40 border-slate-800'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {isAbstain ? (
                  <XCircle className="w-4 h-4 text-red-400" />
                ) : (
                  <CheckCircle className="w-4 h-4 text-slate-600" />
                )}
                <span className="text-xs font-mono font-semibold text-slate-200">
                  RULE 1: Sensor Integrity S &lt; τ_l ?
                </span>
              </div>
              <span className="text-xs font-mono font-bold text-red-400">
                {isAbstain ? 'TRIGGERED → ABSTAIN' : 'PASSED (S ≥ τ_l)'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-mono mt-1 pl-6">
              Evaluation: S = {(integrityScore * 100).toFixed(1)}% vs τ_l = {(tauL * 100).toFixed(1)}%.{' '}
              {isAbstain
                ? 'Sensor failure detected. RUL estimate is withheld to prevent operational risk.'
                : 'Sensor signals sufficient for further evaluation.'}
            </p>
          </div>

          {/* Step 2: Inspection Branch */}
          <div
            className={`p-3.5 rounded-xl border transition-all ${
              isInspect
                ? 'bg-amber-950/30 border-amber-500/60 shadow-[0_0_15px_rgba(245,158,11,0.3)]'
                : 'bg-aerospace-950/40 border-slate-800'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {isInspect ? (
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                ) : (
                  <CheckCircle className="w-4 h-4 text-slate-600" />
                )}
                <span className="text-xs font-mono font-semibold text-slate-200">
                  RULE 2: Inspection Conditions Triggered?
                </span>
              </div>
              <span className="text-xs font-mono font-bold text-amber-400">
                {isInspect ? 'TRIGGERED → INSPECT' : 'PASSED (NOMINAL)'}
              </span>
            </div>
            <div className="text-[11px] text-slate-400 font-mono mt-2 pl-6 space-y-1">
              <div className="flex justify-between">
                <span>• S &lt; τ_h ({(tauH * 100).toFixed(1)}%):</span>
                <span className={isInspectIntegrity ? 'text-amber-400 font-bold' : 'text-slate-500'}>
                  {isInspectIntegrity ? 'YES (Marginal Integrity)' : 'NO'}
                </span>
              </div>
              <div className="flex justify-between">
                <span>• Width w ({intervalWidth.toFixed(1)}) &gt; w_max ({wMax.toFixed(1)}):</span>
                <span className={isInspectWidth ? 'text-amber-400 font-bold' : 'text-slate-500'}>
                  {isInspectWidth ? 'YES (High Uncertainty)' : 'NO'}
                </span>
              </div>
              <div className="flex justify-between">
                <span>• Lower Bound ({lowerBound.toFixed(1)}) &lt; r_crit ({rCrit.toFixed(1)}):</span>
                <span className={isInspectCritical ? 'text-amber-400 font-bold' : 'text-slate-500'}>
                  {isInspectCritical ? 'YES (Imminent Failure Horizon)' : 'NO'}
                </span>
              </div>
            </div>
          </div>

          {/* Step 3: Estimate Branch */}
          <div
            className={`p-3.5 rounded-xl border transition-all ${
              isEstimate
                ? 'bg-emerald-950/30 border-emerald-500/60 shadow-[0_0_15px_rgba(16,185,129,0.3)]'
                : 'bg-aerospace-950/40 border-slate-800'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className={`w-4 h-4 ${isEstimate ? 'text-emerald-400' : 'text-slate-600'}`} />
                <span className="text-xs font-mono font-semibold text-slate-200">
                  RULE 3: All Safety Criteria Satisfied
                </span>
              </div>
              <span className="text-xs font-mono font-bold text-emerald-400">
                {isEstimate ? 'ACTIVE → ESTIMATE' : 'INACTIVE'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-mono mt-1 pl-6">
              All sensors healthy, interval width within tolerance, and predicted RUL above critical threshold.
              Operational RUL is safely released to dispatch.
            </p>
          </div>
        </div>

        {/* Right: Interactive Threshold Sliders & Decision Card */}
        <div className="lg:col-span-5 space-y-4">
          <div className="p-4 rounded-xl bg-aerospace-900/80 border border-slate-800/80 shadow-panel space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono uppercase tracking-wider font-semibold text-slate-200 flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-cyan-400" /> CONFIGURE GATE THRESHOLDS
              </span>
              <button
                onClick={() => {
                  setTauL(0.70);
                  setTauH(0.85);
                  setWMax(35.0);
                  setRCrit(15.0);
                }}
                className="text-[10px] font-mono text-cyan-400 hover:underline"
              >
                Reset Defaults
              </button>
            </div>

            {/* Slider 1: tau_l */}
            <div>
              <div className="flex justify-between text-xs font-mono text-slate-400 mb-1">
                <span>Lower Integrity Threshold (τ_l):</span>
                <span className="text-cyan-400 font-bold">{(tauL * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0.50"
                max="0.80"
                step="0.01"
                value={tauL}
                onChange={(e) => setTauL(parseFloat(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            {/* Slider 2: tau_h */}
            <div>
              <div className="flex justify-between text-xs font-mono text-slate-400 mb-1">
                <span>Upper Integrity Threshold (τ_h):</span>
                <span className="text-cyan-400 font-bold">{(tauH * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0.75"
                max="0.95"
                step="0.01"
                value={tauH}
                onChange={(e) => setTauH(parseFloat(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            {/* Slider 3: w_max */}
            <div>
              <div className="flex justify-between text-xs font-mono text-slate-400 mb-1">
                <span>Maximum Interval Width (w_max):</span>
                <span className="text-cyan-400 font-bold">{wMax.toFixed(0)} cycles</span>
              </div>
              <input
                type="range"
                min="20"
                max="50"
                step="1"
                value={wMax}
                onChange={(e) => setWMax(parseFloat(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>

            {/* Slider 4: r_crit */}
            <div>
              <div className="flex justify-between text-xs font-mono text-slate-400 mb-1">
                <span>Critical Failure Horizon (r_crit):</span>
                <span className="text-cyan-400 font-bold">{rCrit.toFixed(0)} cycles</span>
              </div>
              <input
                type="range"
                min="5"
                max="30"
                step="1"
                value={rCrit}
                onChange={(e) => setRCrit(parseFloat(e.target.value))}
                className="w-full accent-cyan-400 cursor-pointer"
              />
            </div>
          </div>

          {/* Current Decision Card */}
          <ReliabilityCard gate={analysis?.gate ?? null} />
        </div>
      </div>

      <ProgressiveDisclosure
        title="Theoretical Guarantee of the Reliability Gate"
        whatItMeans="The Reliability Gate acts as an operational firewall. When input sensors are corrupted or out-of-distribution, traditional ML predictors output arbitrary numbers. The gate intercepts compromised telemetry before it reaches flight operations."
        whyCalculated="In aerospace maintenance, an unflagged late prediction causes catastrophic engine failure, while premature overhaul wastes millions of dollars. The gate balances airworthiness and operational availability."
        maintenanceImplication="By decoupling sensor health from predictive estimation, technicians get clear diagnostics: replace a faulty sensor when ABSTAIN occurs, rather than mistakenly pulling an engine off wing."
      />
    </div>
  );
};
