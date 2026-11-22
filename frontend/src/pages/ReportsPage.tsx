import React, { useEffect, useState } from 'react';
import { FileText, Download, Clock, Database, CheckCircle2 } from 'lucide-react';
import { api, API_BASE } from '../services/api';
import { ProgressiveDisclosure } from '../components/ProgressiveDisclosure';

export const ReportsPage: React.FC = () => {
  const [history, setHistory] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.getHistory(), api.getReportsSummary()])
      .then(([hist, summ]) => {
        setHistory(hist);
        setSummary(summ);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const handleDownloadCSV = () => {
    window.open(`${API_BASE}/reports/export-csv`, '_blank');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-4 rounded-2xl bg-aerospace-900/80 border border-slate-800/80 backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-mono font-bold text-slate-100 flex items-center gap-2">
            RESEARCH REPORTS & AUDIT TRAIL
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Exportable engineering telemetry logs, gate decision history, and academic research summary.
          </p>
        </div>

        <button
          onClick={handleDownloadCSV}
          className="px-4 py-2 rounded-lg text-xs font-mono font-semibold bg-cyan-600 hover:bg-cyan-500 text-white shadow-glow-cyan transition-all flex items-center gap-2"
        >
          <Download className="w-4 h-4" /> Download Analysis CSV
        </button>
      </div>

      {/* Research Executive Summary Card */}
      <div className="p-5 rounded-2xl bg-aerospace-900/80 border border-slate-800/80 shadow-panel backdrop-blur-md space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <h2 className="text-sm font-mono font-bold text-cyan-400 uppercase tracking-wide flex items-center gap-2">
            <FileText className="w-4 h-4" /> {summary?.title || 'RESEARCH TECHNICAL SUMMARY'}
          </h2>
          <span className="text-[10px] font-mono text-slate-400">NASA C-MAPSS FD001</span>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed font-sans">
          This platform demonstrates <strong>Reliability-Gated Predictive Maintenance</strong>. By synthesizing a 4-component sensor integrity score S and pairing it with 30-pass Monte Carlo Dropout epistemic uncertainty intervals calibrated under conformal prediction (α = 0.10), RELIAGUARD AI enforces airworthiness safety guarantees.
        </p>

        <div className="space-y-1 text-xs font-mono text-slate-300">
          <span className="text-cyan-400 font-bold block mb-1">KEY TECHNICAL CONTRIBUTIONS:</span>
          {(summary?.core_innovations || [
            'Four-fold Sensor Integrity Verification (Missing, Noise, Drift, Stuck-At)',
            'Independent 2-layer LSTM and GRU Deep Recurrent Models',
            '30-Pass MC Dropout Epistemic Uncertainty Estimation',
            'Conformal Prediction with 90% Target Coverage Guarantees',
            'Tri-State Reliability Gate (ESTIMATE, INSPECT, ABSTAIN)'
          ]).map((item: string, idx: number) => (
            <div key={idx} className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Analysis History Table */}
      <div className="p-5 rounded-2xl bg-aerospace-900/80 border border-slate-800/80 shadow-panel backdrop-blur-md space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-mono font-semibold text-slate-200 flex items-center gap-2">
            <Clock className="w-4 h-4 text-cyan-400" /> PERSISTED ANALYSIS AUDIT LOGS (SQL DATABASE)
          </h2>
          <span className="text-[11px] font-mono text-slate-400">Total Logged: {history.length}</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs font-mono">
            <thead>
              <tr className="text-slate-500 border-b border-slate-800 text-left">
                <th className="pb-2">Engine</th>
                <th className="pb-2">Cycle</th>
                <th className="pb-2">Model</th>
                <th className="pb-2">Released RUL</th>
                <th className="pb-2">Ground Truth</th>
                <th className="pb-2">Integrity</th>
                <th className="pb-2">Decision</th>
                <th className="pb-2">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {history.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-6 text-center text-slate-500">
                    No analyses stored yet. Run an analysis from the Overview Dashboard to log records.
                  </td>
                </tr>
              ) : (
                history.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-2.5 font-bold text-slate-200">Unit #{r.engine_id}</td>
                    <td className="py-2.5 text-slate-300">{r.cycle}</td>
                    <td className="py-2.5 text-slate-400">{r.model_name}</td>
                    <td className="py-2.5 font-bold text-cyan-400">
                      {r.predicted_rul ? `${r.predicted_rul.toFixed(1)} cyc` : 'WITHHELD'}
                    </td>
                    <td className="py-2.5 text-slate-400">
                      {r.ground_truth_rul ? `${r.ground_truth_rul.toFixed(0)} cyc` : 'N/A'}
                    </td>
                    <td className="py-2.5 text-slate-200">{(r.integrity_score * 100).toFixed(1)}%</td>
                    <td className="py-2.5">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          r.reliability_decision === 'ESTIMATE'
                            ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/30'
                            : r.reliability_decision === 'INSPECT'
                            ? 'bg-amber-950 text-amber-400 border border-amber-500/30'
                            : 'bg-red-950 text-red-400 border border-red-500/30'
                        }`}
                      >
                        {r.reliability_decision}
                      </span>
                    </td>
                    <td className="py-2.5 text-slate-500 text-[11px]">
                      {r.timestamp ? new Date(r.timestamp).toLocaleTimeString() : 'N/A'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ProgressiveDisclosure
        title="FAA & EASA Audit Compliance Requirements"
        whatItMeans="Aviation safety regulatory bodies (such as the FAA and EASA) require complete deterministic traceability for all AI/ML algorithmic decisions affecting airworthiness."
        whyCalculated="Every single model forward pass, uncertainty interval, sensor integrity score, and reliability gate trigger is stored in SQL persistence with cryptographic timestamps."
        maintenanceImplication="Enables post-flight safety audits to prove why maintenance was or was not performed on a specific aircraft."
      />
    </div>
  );
};
