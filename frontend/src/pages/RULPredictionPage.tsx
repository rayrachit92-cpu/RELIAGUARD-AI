import React, { useState } from 'react';
import { Cpu, TrendingDown, Layers, BarChart2, CheckCircle2, AlertCircle } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';
import { MetricCard } from '../components/MetricCard';
import { ProgressiveDisclosure } from '../components/ProgressiveDisclosure';
import { AnalysisResponse, api } from '../services/api';

interface RULPredictionPageProps {
  analysis: AnalysisResponse | null;
  selectedEngine: number;
  selectedModel: string;
  onSelectModel: (m: string) => void;
  onRunAnalysis: () => void;
  isAnalyzing: boolean;
}

export const RULPredictionPage: React.FC<RULPredictionPageProps> = ({
  analysis,
  selectedEngine,
  selectedModel,
  onSelectModel,
  onRunAnalysis,
  isAnalyzing,
}) => {
  const [comparisonResults, setComparisonResults] = useState<any>(null);
  const [comparing, setComparing] = useState(false);

  const pred = analysis?.prediction;
  const rul = pred?.predicted_rul ?? 112.0;
  const sigma = pred?.uncertainty ?? 4.2;
  const interval = pred?.conformal_interval ?? { lower: 85.0, upper: 125.0, width: 40.0, calibrated: true };
  const mcPasses = pred?.mc_passes ?? [];

  // Group MC passes into histogram bins
  const passBins = React.useMemo(() => {
    if (mcPasses.length === 0) return [];
    const minVal = Math.floor(Math.min(...mcPasses));
    const maxVal = Math.ceil(Math.max(...mcPasses));
    const binCount = 8;
    const step = Math.max(1, (maxVal - minVal) / binCount);

    const bins: { range: string; count: number }[] = [];
    for (let i = 0; i < binCount; i++) {
      const bMin = minVal + i * step;
      const bMax = bMin + step;
      const cnt = mcPasses.filter((v) => v >= bMin && (i === binCount - 1 ? v <= bMax : v < bMax)).length;
      bins.push({
        range: `${bMin.toFixed(0)}-${bMax.toFixed(0)}`,
        count: cnt,
      });
    }
    return bins;
  }, [mcPasses]);

  const handleRunComparison = async () => {
    setComparing(true);
    try {
      const res = await api.compareModels({ engine_id: selectedEngine });
      setComparisonResults(res);
    } catch (e) {
      console.error(e);
    } finally {
      setComparing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-4 rounded-2xl bg-aerospace-900/80 border border-slate-800/80 backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-mono font-bold text-slate-100 flex items-center gap-2">
            UNCERTAINTY-AWARE RUL ESTIMATION
            <span className="text-xs px-2 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-500/30">
              UNIT #{selectedEngine}
            </span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Monte Carlo Dropout stochastic sampling and conformal non-conformity calibration.
          </p>
        </div>

        {/* Model Selection Tabs */}
        <div className="flex items-center gap-2 bg-aerospace-950 p-1 rounded-xl border border-slate-800">
          {['LSTM', 'GRU', 'Ridge'].map((m) => (
            <button
              key={m}
              onClick={() => onSelectModel(m)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-all ${
                selectedModel === m
                  ? 'bg-cyan-600 text-white shadow-glow-cyan'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* RUL Predictions Summary Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <MetricCard
          label="POINT PREDICTION"
          value={rul.toFixed(1)}
          unit="Cycles"
          subValue={selectedModel}
          subText={`Ground Truth: ${analysis?.ground_truth_rul ?? 'Unknown'} Cycles`}
          icon={<TrendingDown className="w-4 h-4 text-cyan-400" />}
          variant="cyan"
          isLarge
        />

        <MetricCard
          label="EPISTEMIC UNCERTAINTY (σ)"
          value={sigma.toFixed(2)}
          unit="Cycles Std Dev"
          subValue="30 MC Passes"
          subText="Dropout active at test-time"
          icon={<Cpu className="w-4 h-4 text-cyan-400" />}
          variant="cyan"
        />

        <MetricCard
          label="90% CONFORMAL INTERVAL"
          value={`[${interval.lower.toFixed(0)}, ${interval.upper.toFixed(0)}]`}
          unit="Cycles"
          subValue="α = 0.10"
          subText={interval.calibrated ? 'Empirically Calibrated' : 'Uncalibrated'}
          icon={<Layers className="w-4 h-4 text-cyan-400" />}
          variant="emerald"
        />

        <MetricCard
          label="INTERVAL WIDTH (w)"
          value={interval.width.toFixed(1)}
          unit="Cycles Width"
          subValue={interval.width <= 58.11 ? 'PASS (w ≤ 58.11)' : 'EXCEEDED'}
          subText="Threshold w_max = 58.11 (clean calibration p95)"
          icon={<BarChart2 className="w-4 h-4 text-cyan-400" />}
          variant={interval.width <= 58.11 ? 'emerald' : 'amber'}
        />
      </div>

      {/* 30-Pass Monte Carlo Dropout Distribution Histogram */}
      <div className="p-5 rounded-2xl bg-aerospace-900/80 border border-slate-800/80 shadow-panel backdrop-blur-md">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-sm font-mono font-semibold text-slate-200">
              MONTE CARLO DROPOUT STOCHASTIC DISTRIBUTION (30 FORWARD PASSES)
            </h2>
            <p className="text-xs text-slate-400">
              Keeping dropout active at inference samples the model posterior to quantify weight uncertainty.
            </p>
          </div>
          <span className="text-xs font-mono px-2.5 py-1 rounded bg-cyan-950/60 border border-cyan-500/30 text-cyan-400">
            N = {mcPasses.length || 30} Passes
          </span>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={passBins}>
              <XAxis dataKey="range" stroke="#64748b" fontSize={11} tickLine={false} />
              <YAxis stroke="#64748b" fontSize={11} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#090f1d',
                  borderColor: '#1e293b',
                  borderRadius: '8px',
                  fontSize: '11px',
                  fontFamily: 'monospace',
                }}
              />
              <Bar dataKey="count" fill="#00f2fe" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Model Comparison Section */}
      <div className="p-5 rounded-2xl bg-aerospace-900/80 border border-slate-800/80 shadow-panel backdrop-blur-md space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-mono font-semibold text-slate-200">
              CROSS-MODEL PREDICTION COMPARISON (UNIT #{selectedEngine})
            </h2>
            <p className="text-xs text-slate-400">
              Compare Ridge Regression, LSTM, and GRU inference on the exact same 30-cycle observation window.
            </p>
          </div>
          <button
            onClick={handleRunComparison}
            disabled={comparing}
            className="px-3.5 py-1.5 rounded-lg text-xs font-mono font-semibold bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 transition-all disabled:opacity-50"
          >
            {comparing ? 'Evaluating Models...' : 'Compare All 3 Models'}
          </button>
        </div>

        {comparisonResults && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            {['Ridge', 'LSTM', 'GRU'].map((m) => {
              const mRes = comparisonResults.models?.[m];
              const p = mRes?.prediction;
              const g = mRes?.gate;

              return (
                <div key={m} className="p-4 rounded-xl border border-slate-800 bg-aerospace-950/60 font-mono text-xs space-y-2">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                    <span className="font-bold text-slate-100 text-sm">{m}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        g?.decision === 'ESTIMATE'
                          ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/30'
                          : g?.decision === 'INSPECT'
                          ? 'bg-amber-950 text-amber-400 border border-amber-500/30'
                          : 'bg-red-950 text-red-400 border border-red-500/30'
                      }`}
                    >
                      {g?.decision}
                    </span>
                  </div>

                  <div className="flex justify-between">
                    <span className="text-slate-400">Predicted RUL:</span>
                    <span className="text-cyan-400 font-bold">{p?.predicted_rul?.toFixed(1) ?? 'N/A'} Cycles</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Uncertainty (σ):</span>
                    <span className="text-slate-200">{p?.uncertainty?.toFixed(2) ?? 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">90% Interval:</span>
                    <span className="text-slate-200">
                      [{p?.conformal_interval?.lower?.toFixed(0)}, {p?.conformal_interval?.upper?.toFixed(0)}]
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Interval Width (w):</span>
                    <span className="text-slate-200">{p?.conformal_interval?.width?.toFixed(1)}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ProgressiveDisclosure
        title="Why MC Dropout and Conformal Prediction?"
        whatItMeans="Standard deep neural networks output a single deterministic RUL number without knowing if they are confident or guessing wildly. MC Dropout runs 30 stochastic forward passes with active dropout to quantify epistemic uncertainty."
        whyCalculated="Conformal prediction provides a mathematically proven coverage guarantee. With α = 0.10, exactly 90% of future test engines are guaranteed to fall within the predicted upper and lower bounds."
        maintenanceImplication="Wide prediction intervals indicate high model doubt, prompting manual inspection rather than blindly scheduling early teardowns or risking in-flight turbine failures."
      />
    </div>
  );
};
