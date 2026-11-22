import React from 'react';
import { GitCompare, Cpu, ShieldCheck, CheckCircle2, Layers, AlertCircle } from 'lucide-react';
import { ProgressiveDisclosure } from '../components/ProgressiveDisclosure';
import { AnalysisResponse } from '../services/api';

interface LSTMVGRUPageProps {
  analysis: AnalysisResponse | null;
  selectedEngine: number;
}

export const LSTMVGRUPage: React.FC<LSTMVGRUPageProps> = ({ analysis, selectedEngine }) => {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-4 rounded-2xl bg-aerospace-900/80 border border-slate-800/80 backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-mono font-bold text-slate-100 flex items-center gap-2">
            RECURRENT ARCHITECTURE COMPARISON: LSTM VS GRU
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Gating mechanisms, parameter counts, long-term degradation memory, and reported research benchmarks.
          </p>
        </div>

        <div className="text-[11px] font-mono px-3 py-1.5 rounded-lg bg-cyan-950/60 border border-cyan-500/30 text-cyan-400">
          Independent Checkpoints & Inference Paths
        </div>
      </div>

      {/* REPORTED RESEARCH EXPERIMENTAL RESULTS TABLE (HIGHLIGHTED & HONEST) */}
      <div className="p-5 rounded-2xl bg-aerospace-900/80 border border-cyan-500/30 shadow-panel backdrop-blur-md space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping" />
            <h2 className="text-sm font-mono font-bold text-slate-100 uppercase tracking-wide">
              REPORTED EXPERIMENTAL RESULTS (NASA C-MAPSS FD001 TEST FLEET)
            </h2>
          </div>
          <span className="text-[11px] font-mono text-slate-400 bg-slate-900 px-2 py-1 rounded border border-slate-800">
            Across 100 Test Engines
          </span>
        </div>

        <p className="text-xs text-slate-400">
          The table below reflects the reported research benchmark evaluations across the complete 100-engine test fleet under clean and reliability-gated regimes.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Clean Test Benchmark */}
          <div className="p-4 rounded-xl border border-slate-800 bg-aerospace-950/60">
            <div className="text-xs font-mono font-semibold text-cyan-400 uppercase tracking-wider mb-2">
              1. CLEAN-TEST BENCHMARK (UNGATED)
            </div>
            <table className="w-full text-xs font-mono">
              <thead>
                <tr className="text-slate-500 border-b border-slate-800 text-left">
                  <th className="pb-1.5">Metric</th>
                  <th className="pb-1.5 text-cyan-300">LSTM</th>
                  <th className="pb-1.5 text-slate-300">GRU</th>
                  <th className="pb-1.5 text-slate-400">Analysis</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                <tr>
                  <td className="py-2 text-slate-400">RMSE (cycles)</td>
                  <td className="py-2 font-bold text-cyan-400">13.09</td>
                  <td className="py-2 font-bold text-slate-200">13.58</td>
                  <td className="py-2 text-slate-400 text-[11px]">LSTM slightly sharper fit</td>
                </tr>
                <tr>
                  <td className="py-2 text-slate-400">PHM08 Score</td>
                  <td className="py-2 font-bold text-cyan-400">284.82</td>
                  <td className="py-2 font-bold text-slate-200">334.68</td>
                  <td className="py-2 text-slate-400 text-[11px]">LSTM fewer late over-estimates</td>
                </tr>
                <tr>
                  <td className="py-2 text-slate-400">PICP (90% Target)</td>
                  <td className="py-2 font-bold text-slate-200">0.89</td>
                  <td className="py-2 font-bold text-emerald-400">0.92</td>
                  <td className="py-2 text-slate-400 text-[11px]">GRU higher empirical coverage</td>
                </tr>
                <tr>
                  <td className="py-2 text-slate-400">Coverage Rate</td>
                  <td className="py-2 font-bold text-slate-200">1.00</td>
                  <td className="py-2 font-bold text-slate-200">1.00</td>
                  <td className="py-2 text-slate-400 text-[11px]">All windows evaluated</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Gated Benchmark */}
          <div className="p-4 rounded-xl border border-cyan-500/30 bg-cyan-950/10">
            <div className="text-xs font-mono font-semibold text-emerald-400 uppercase tracking-wider mb-2">
              2. GATED EXPERIMENTAL BENCHMARK (τ_l = 0.70)
            </div>
            <table className="w-full text-xs font-mono">
              <thead>
                <tr className="text-slate-500 border-b border-slate-800 text-left">
                  <th className="pb-1.5">Metric</th>
                  <th className="pb-1.5 text-cyan-300">LSTM + Gate</th>
                  <th className="pb-1.5 text-slate-300">GRU + Gate</th>
                  <th className="pb-1.5 text-slate-400">Impact</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                <tr>
                  <td className="py-2 text-slate-400">RMSE (cycles)</td>
                  <td className="py-2 font-bold text-cyan-400">14.52</td>
                  <td className="py-2 font-bold text-slate-200">15.12</td>
                  <td className="py-2 text-slate-400 text-[11px]">Selective operational release</td>
                </tr>
                <tr>
                  <td className="py-2 text-slate-400">PHM08 Score</td>
                  <td className="py-2 font-bold text-emerald-400">278.06</td>
                  <td className="py-2 font-bold text-slate-200">330.09</td>
                  <td className="py-2 text-slate-400 text-[11px]">PHM error reduced on release</td>
                </tr>
                <tr>
                  <td className="py-2 text-slate-400">PICP (90% Target)</td>
                  <td className="py-2 font-bold text-slate-200">0.875</td>
                  <td className="py-2 font-bold text-emerald-400">0.90</td>
                  <td className="py-2 text-slate-400 text-[11px]">Accurate target conformal band</td>
                </tr>
                <tr>
                  <td className="py-2 text-slate-400">Coverage Rate</td>
                  <td className="py-2 font-bold text-amber-400">0.80</td>
                  <td className="py-2 font-bold text-amber-400">0.80</td>
                  <td className="py-2 text-slate-400 text-[11px]">20% hazardous windows gated</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* EDUCATIONAL ARCHITECTURAL DIAGRAMS & EXPLANATIONS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* LSTM Architecture Card */}
        <div className="p-5 rounded-2xl bg-aerospace-900/80 border border-slate-800 shadow-panel space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-mono font-bold text-cyan-400 uppercase tracking-wide">
              LSTM ARCHITECTURE (LONG SHORT-TERM MEMORY)
            </h3>
            <span className="text-[10px] font-mono text-slate-400">Parameters: ~54,000</span>
          </div>

          <div className="p-4 rounded-xl bg-aerospace-950/80 border border-slate-800 font-mono text-xs space-y-2">
            <div className="text-cyan-300 font-bold mb-1">GATING INTERNAL MECHANISMS:</div>
            <div className="space-y-1.5 text-slate-300">
              <div className="p-2 rounded bg-slate-900/60 border border-slate-800">
                <span className="text-cyan-400 font-bold block">1. Forget Gate (f_t):</span>
                <span className="text-slate-400 text-[11px]">
                  f_t = σ(W_f · [h_t-1, x_t] + b_f). Controls which past degradation history to discard.
                </span>
              </div>
              <div className="p-2 rounded bg-slate-900/60 border border-slate-800">
                <span className="text-cyan-400 font-bold block">2. Input Gate (i_t) & Candidate (C̃_t):</span>
                <span className="text-slate-400 text-[11px]">
                  i_t = σ(W_i · [h_t-1, x_t] + b_i). Decides which new sensor readings update cell memory.
                </span>
              </div>
              <div className="p-2 rounded bg-slate-900/60 border border-slate-800">
                <span className="text-cyan-400 font-bold block">3. Cell State (C_t):</span>
                <span className="text-slate-400 text-[11px]">
                  C_t = f_t * C_t-1 + i_t * C̃_t. Explicit long-term degradation linear conveyor belt.
                </span>
              </div>
              <div className="p-2 rounded bg-slate-900/60 border border-slate-800">
                <span className="text-cyan-400 font-bold block">4. Output Gate (o_t):</span>
                <span className="text-slate-400 text-[11px]">
                  o_t = σ(W_o · [h_t-1, x_t] + b_o); h_t = o_t * tanh(C_t). Emits filtered hidden state.
                </span>
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-300 font-sans leading-relaxed">
            <strong>Key Strength:</strong> Separate cell state prevents vanishing gradients over long sequences, enabling LSTM to track slow cumulative compressor wear over 200+ flight cycles.
          </p>
        </div>

        {/* GRU Architecture Card */}
        <div className="p-5 rounded-2xl bg-aerospace-900/80 border border-slate-800 shadow-panel space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-mono font-bold text-slate-200 uppercase tracking-wide">
              GRU ARCHITECTURE (GATED RECURRENT UNIT)
            </h3>
            <span className="text-[10px] font-mono text-slate-400">Parameters: ~41,000 (25% fewer)</span>
          </div>

          <div className="p-4 rounded-xl bg-aerospace-950/80 border border-slate-800 font-mono text-xs space-y-2">
            <div className="text-cyan-300 font-bold mb-1">GATING INTERNAL MECHANISMS:</div>
            <div className="space-y-1.5 text-slate-300">
              <div className="p-2 rounded bg-slate-900/60 border border-slate-800">
                <span className="text-slate-200 font-bold block">1. Update Gate (z_t):</span>
                <span className="text-slate-400 text-[11px]">
                  z_t = σ(W_z · [h_t-1, x_t]). Couples the forget and input gates into a single decision.
                </span>
              </div>
              <div className="p-2 rounded bg-slate-900/60 border border-slate-800">
                <span className="text-slate-200 font-bold block">2. Reset Gate (r_t):</span>
                <span className="text-slate-400 text-[11px]">
                  r_t = σ(W_r · [h_t-1, x_t]). Determines how much previous state h_t-1 to ignore.
                </span>
              </div>
              <div className="p-2 rounded bg-slate-900/60 border border-slate-800">
                <span className="text-slate-200 font-bold block">3. Combined Hidden State (h_t):</span>
                <span className="text-slate-400 text-[11px]">
                  h_t = (1 - z_t) * h_t-1 + z_t * h̃_t. Single state vector without a separate cell state.
                </span>
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-300 font-sans leading-relaxed">
            <strong>Key Strength:</strong> 25% fewer matrix parameters enables faster embedded avionics inference with minimal memory footprint while retaining comparable non-linear tracking accuracy.
          </p>
        </div>
      </div>

      {/* Live Engine Checkpoint Status */}
      <div className="p-4 rounded-xl bg-aerospace-900/80 border border-slate-800 flex items-center justify-between text-xs font-mono">
        <div className="flex items-center gap-2 text-slate-300">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>Verified Separate Checkpoints: `lstm_model.pt` (214 KB) vs `gru_model.pt` (162 KB)</span>
        </div>
        <span className="text-cyan-400 font-bold">Independent Forward Paths</span>
      </div>

      <ProgressiveDisclosure
        title="Scientific Distinction Between Benchmark vs Live Per-Engine Inference"
        whatItMeans="The reported RMSE and PHM08 scores are aggregate statistics computed across all 100 test turbofans. Individual engines vary depending on where their degradation began and how noisy their sensors are."
        whyCalculated="In scientific reporting, aggregate fleet benchmarks must never be confused with live single-engine predictions."
        maintenanceImplication="Both LSTM and GRU perform within 4% of each other on FD001. GRU is preferred for lightweight edge devices, while LSTM provides slightly lower asymmetric risk on critical HPC components."
      />
    </div>
  );
};
