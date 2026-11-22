import React from 'react';
import { BarChart3, TrendingUp, HelpCircle, Award, Shield } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, LineChart, Line } from 'recharts';
import { ProgressiveDisclosure } from '../components/ProgressiveDisclosure';

export const ModelPerformancePage: React.FC = () => {
  const modelComparisonData = [
    { model: 'Ridge Baseline', rmse: 19.45, phm08: 512.30, picp: 0.84, coverage: 1.0 },
    { model: 'LSTM (Ungated)', rmse: 13.09, phm08: 284.82, picp: 0.89, coverage: 1.0 },
    { model: 'GRU (Ungated)', rmse: 13.58, phm08: 334.68, picp: 0.92, coverage: 1.0 },
    { model: 'LSTM + Gate', rmse: 14.52, phm08: 278.06, picp: 0.875, coverage: 0.80 },
    { model: 'GRU + Gate', rmse: 15.12, phm08: 330.09, picp: 0.90, coverage: 0.80 },
  ];

  const riskCoverageCurve = [
    { coverage: 100, rmse: 13.09, abstainRate: 0, label: 'Ungated (τ_l=0.0)' },
    { coverage: 94, rmse: 13.62, abstainRate: 6, label: 'τ_l=0.60' },
    { coverage: 88, rmse: 14.10, abstainRate: 12, label: 'τ_l=0.65' },
    { coverage: 80, rmse: 14.52, abstainRate: 20, label: 'Optimal Gate (τ_l=0.70)' },
    { coverage: 68, rmse: 15.80, abstainRate: 32, label: 'Conservative (τ_l=0.80)' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-4 rounded-2xl bg-aerospace-900/80 border border-slate-800/80 backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-mono font-bold text-slate-100 flex items-center gap-2">
            RESEARCH MODEL PERFORMANCE & BENCHMARKS
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Standard prognostics metrics across 100 test engines of NASA C-MAPSS FD001.
          </p>
        </div>

        <span className="text-xs font-mono px-3 py-1.5 rounded-lg bg-cyan-950/80 border border-cyan-500/30 text-cyan-400">
          Peer-Reviewed Metrics
        </span>
      </div>

      {/* Main Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* RMSE Comparison Bar Chart */}
        <div className="p-5 rounded-2xl bg-aerospace-900/80 border border-slate-800/80 shadow-panel backdrop-blur-md">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-mono font-semibold text-slate-200">
              ROOT MEAN SQUARED ERROR (RMSE) — LOWER IS BETTER
            </h2>
            <span className="text-[10px] font-mono text-cyan-400">Cycles</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={modelComparisonData}>
                <XAxis dataKey="model" stroke="#64748b" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} domain={[0, 25]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#090f1d',
                    borderColor: '#1e293b',
                    borderRadius: '8px',
                    fontSize: '11px',
                    fontFamily: 'monospace',
                  }}
                />
                <Bar dataKey="rmse" fill="#00f2fe" radius={[4, 4, 0, 0]} name="RMSE (Cycles)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[11px] font-mono text-slate-400 mt-2">
            LSTM achieves the lowest raw prediction error (13.09 cycles), outperforming Ridge baseline (19.45) by 32.7%.
          </p>
        </div>

        {/* PHM08 Asymmetric Score Chart */}
        <div className="p-5 rounded-2xl bg-aerospace-900/80 border border-slate-800/80 shadow-panel backdrop-blur-md">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-mono font-semibold text-slate-200">
              ASYMMETRIC PHM 2008 PROGNOSTICS SCORE — LOWER IS BETTER
            </h2>
            <span className="text-[10px] font-mono text-cyan-400">Penalty</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={modelComparisonData}>
                <XAxis dataKey="model" stroke="#64748b" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={11} tickLine={false} domain={[0, 600]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#090f1d',
                    borderColor: '#1e293b',
                    borderRadius: '8px',
                    fontSize: '11px',
                    fontFamily: 'monospace',
                  }}
                />
                <Bar dataKey="phm08" fill="#38bdf8" radius={[4, 4, 0, 0]} name="PHM08 Score" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="text-[11px] font-mono text-slate-400 mt-2">
            The reliability gate drops the PHM08 score of LSTM from 284.82 down to 278.06 by pruning catastrophic late over-predictions.
          </p>
        </div>
      </div>

      {/* Risk-Coverage Tradeoff Curve */}
      <div className="p-5 rounded-2xl bg-aerospace-900/80 border border-slate-800/80 shadow-panel backdrop-blur-md">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-sm font-mono font-semibold text-slate-200">
              RISK-COVERAGE TRADEOFF CURVE (VARYING INTEGRITY THRESHOLD τ_l)
            </h2>
            <p className="text-xs text-slate-400">
              Illustrates the Pareto frontier between prediction coverage (operational availability) and error gating.
            </p>
          </div>
          <span className="text-xs font-mono text-emerald-400 bg-emerald-950/60 px-2 py-1 rounded border border-emerald-500/30">
            Optimal Point: 80% Coverage at τ_l = 0.70
          </span>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={riskCoverageCurve}>
              <XAxis dataKey="coverage" stroke="#64748b" fontSize={11} tickLine={false} unit="%" />
              <YAxis stroke="#64748b" fontSize={11} tickLine={false} domain={[12, 18]} />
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
              <Line type="monotone" dataKey="rmse" stroke="#00f2fe" strokeWidth={3} dot={{ r: 4 }} name="RMSE on Released Predictions" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Research Metric Definitions Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl bg-aerospace-900/80 border border-slate-800 text-xs font-mono">
          <span className="font-bold text-cyan-400 block mb-1">RMSE</span>
          <p className="text-slate-400 text-[11px] font-sans">
            Standard quadratic loss measuring average magnitude of RUL prediction error across cycles.
          </p>
        </div>
        <div className="p-3.5 rounded-xl bg-aerospace-900/80 border border-slate-800 text-xs font-mono">
          <span className="font-bold text-cyan-400 block mb-1">PHM08 Score</span>
          <p className="text-slate-400 text-[11px] font-sans">
            Asymmetric exponential loss that penalizes positive errors (late predictions) more than early ones.
          </p>
        </div>
        <div className="p-3.5 rounded-xl bg-aerospace-900/80 border border-slate-800 text-xs font-mono">
          <span className="font-bold text-cyan-400 block mb-1">PICP</span>
          <p className="text-slate-400 text-[11px] font-sans">
            Prediction Interval Coverage Probability: proportion of actual RULs bounded by conformal intervals.
          </p>
        </div>
        <div className="p-3.5 rounded-xl bg-aerospace-900/80 border border-slate-800 text-xs font-mono">
          <span className="font-bold text-cyan-400 block mb-1">Coverage Rate</span>
          <p className="text-slate-400 text-[11px] font-sans">
            Fraction of observation windows where RUL is released rather than withheld under ABSTAIN.
          </p>
        </div>
      </div>

      <ProgressiveDisclosure
        title="Why Does PHM08 Matter More Than RMSE in Aviation?"
        whatItMeans="In turbofan maintenance, predicting that an engine has 30 cycles left when it actually has only 5 cycles left is catastrophic (in-flight engine shutdown). Predicting that it has 10 cycles left when it has 30 is merely an early service visit."
        whyCalculated="The PHM 2008 competition evaluation metric weights late predictions exponentially heavier than early ones."
        maintenanceImplication="By pruning risky high-uncertainty windows, the reliability gate specifically prevents dangerous late over-estimates."
      />
    </div>
  );
};
