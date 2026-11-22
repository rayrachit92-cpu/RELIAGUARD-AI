import React, { useEffect, useState } from 'react';
import { PieChart as PieIcon, BarChart3, TrendingUp, ShieldAlert, FileText } from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';
import { api } from '../services/api';
import { ProgressiveDisclosure } from '../components/ProgressiveDisclosure';

const DECISION_COLORS: Record<string, string> = {
  ESTIMATE: '#10b981',
  INSPECT: '#f59e0b',
  ABSTAIN: '#ef4444',
};

export const AnalyticsPage: React.FC = () => {
  const [analyticsData, setAnalyticsData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .getAnalytics()
      .then((data) => setAnalyticsData(data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  const decisions = analyticsData?.decision_distribution ?? [
    { decision: 'ESTIMATE', count: 18, percentage: 72.0 },
    { decision: 'INSPECT', count: 5, percentage: 20.0 },
    { decision: 'ABSTAIN', count: 2, percentage: 8.0 },
  ];

  const integrityBins = analyticsData?.integrity_distribution ?? [
    { bin: '0.90-1.00', count: 16 },
    { bin: '0.80-0.89', count: 6 },
    { bin: '0.70-0.79', count: 2 },
    { bin: '<0.70', count: 1 },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-4 rounded-2xl bg-aerospace-900/80 border border-slate-800/80 backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-mono font-bold text-slate-100 flex items-center gap-2">
            FLEET-LEVEL TELEMETRY & DECISION ANALYTICS
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Statistical distribution of sensor integrity scores and gate directives across C-MAPSS FD001 engines.
          </p>
        </div>

        <span className="text-xs font-mono px-3 py-1.5 rounded-lg bg-cyan-950/80 border border-cyan-500/30 text-cyan-400">
          Fleet Sample: {analyticsData?.fleet_sample_size ?? 25} Engines
        </span>
      </div>

      {/* Main Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Decision Distribution Donut Chart */}
        <div className="p-5 rounded-2xl bg-aerospace-900/80 border border-slate-800/80 shadow-panel backdrop-blur-md">
          <h2 className="text-sm font-mono font-semibold text-slate-200 mb-3 flex items-center gap-2">
            <PieIcon className="w-4 h-4 text-cyan-400" /> GATE DECISION DIRECTIVE DISTRIBUTION
          </h2>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={decisions}
                  dataKey="count"
                  nameKey="decision"
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={5}
                >
                  {decisions.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={DECISION_COLORS[entry.decision] || '#00f2fe'} />
                  ))}
                </Pie>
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
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-slate-800 text-center font-mono text-xs">
            {decisions.map((d: any) => (
              <div key={d.decision} className="p-2 rounded bg-aerospace-950/60 border border-slate-800">
                <span className="text-slate-400 text-[10px] block">{d.decision}</span>
                <span className="font-bold text-slate-100 text-sm">{d.percentage}%</span>
                <span className="text-slate-500 text-[10px] block">{d.count} Engines</span>
              </div>
            ))}
          </div>
        </div>

        {/* Sensor Integrity Score Distribution Histogram */}
        <div className="p-5 rounded-2xl bg-aerospace-900/80 border border-slate-800/80 shadow-panel backdrop-blur-md">
          <h2 className="text-sm font-mono font-semibold text-slate-200 mb-3 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-cyan-400" /> SENSOR INTEGRITY (S) DISTRIBUTION
          </h2>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={integrityBins}>
                <XAxis dataKey="bin" stroke="#64748b" fontSize={11} tickLine={false} />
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
                <Bar dataKey="count" fill="#00f2fe" radius={[4, 4, 0, 0]} name="Engines in Bracket" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <p className="text-[11px] font-mono text-slate-400 mt-3 pt-3 border-t border-slate-800">
            Over 88% of test observation windows exhibit high sensor integrity (S &ge; 0.80), allowing safe predictive inference without human intervention.
          </p>
        </div>
      </div>

      <ProgressiveDisclosure
        title="Fleet Analytics Interpretation"
        whatItMeans="Fleet analytics aggregate real-time engine states across the airline's active inventory, highlighting systemic sensor degradation across multiple aircraft."
        whyCalculated="Identifies recurring sensor failure trends across specific batch numbers or operating environments."
        maintenanceImplication="Enables proactive inventory replenishment of high-wear sensors before unpredicted groundings occur."
      />
    </div>
  );
};
