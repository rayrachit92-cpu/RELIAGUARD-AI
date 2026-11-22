import React from 'react';
import { Plane, Cpu, Database, Activity, RefreshCw } from 'lucide-react';

interface NavbarProps {
  selectedEngine: number;
  onSelectEngine: (engineId: number) => void;
  selectedModel: string;
  onSelectModel: (model: string) => void;
  engineOptions: number[];
  backendOnline: boolean;
  modelsLoaded: boolean;
  isAnalyzing: boolean;
  onRunAnalysis: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  selectedEngine,
  onSelectEngine,
  selectedModel,
  onSelectModel,
  engineOptions,
  backendOnline,
  modelsLoaded,
  isAnalyzing,
  onRunAnalysis,
}) => {
  return (
    <header className="h-16 px-6 bg-aerospace-950/80 border-b border-slate-800/80 backdrop-blur-md flex items-center justify-between sticky top-0 z-40">
      {/* Brand */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-cyan-950/60 border border-cyan-500/30 flex items-center justify-center text-cyan-400 shadow-glow-cyan">
          <Plane className="w-5 h-5 transform -rotate-45" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono font-extrabold tracking-wider text-base text-slate-100">
              RELIAGUARD <span className="text-cyan-400">AI</span>
            </span>
            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-cyan-950 border border-cyan-500/30 text-cyan-400">
              C-MAPSS FD001
            </span>
          </div>
          <span className="text-[10px] font-sans text-slate-400 block -mt-0.5">
            Reliability-Gated Predictive Maintenance Platform
          </span>
        </div>
      </div>

      {/* Selectors & Actions */}
      <div className="flex items-center gap-3">
        {/* Engine Dropdown */}
        <div className="flex items-center gap-1.5 bg-aerospace-900 px-3 py-1.5 rounded-lg border border-slate-800">
          <span className="text-[11px] font-mono text-slate-400 uppercase">Engine:</span>
          <select
            value={selectedEngine}
            onChange={(e) => onSelectEngine(Number(e.target.value))}
            className="bg-transparent text-xs font-mono font-semibold text-cyan-300 focus:outline-none cursor-pointer"
          >
            {engineOptions.map((eng) => (
              <option key={eng} value={eng} className="bg-aerospace-900 text-slate-200">
                Unit #{eng}
              </option>
            ))}
          </select>
        </div>

        {/* Model Dropdown */}
        <div className="flex items-center gap-1.5 bg-aerospace-900 px-3 py-1.5 rounded-lg border border-slate-800">
          <Cpu className="w-3.5 h-3.5 text-cyan-400" />
          <select
            value={selectedModel}
            onChange={(e) => onSelectModel(e.target.value)}
            className="bg-transparent text-xs font-mono font-semibold text-slate-200 focus:outline-none cursor-pointer"
          >
            <option value="LSTM" className="bg-aerospace-900 text-slate-200">LSTM (2-Layer, 64-dim)</option>
            <option value="GRU" className="bg-aerospace-900 text-slate-200">GRU (2-Layer, 64-dim)</option>
            <option value="Ridge" className="bg-aerospace-900 text-slate-200">Ridge Regression</option>
          </select>
        </div>

        {/* Start Analysis Button */}
        <button
          onClick={onRunAnalysis}
          disabled={isAnalyzing}
          className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-mono text-xs font-semibold transition-all shadow-glow-cyan disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isAnalyzing ? 'animate-spin' : ''}`} />
          {isAnalyzing ? 'Analyzing Window...' : 'Run Engine Analysis'}
        </button>

        {/* System Health Indicators */}
        <div className="hidden lg:flex items-center gap-3 pl-2 border-l border-slate-800 text-[11px] font-mono">
          <div className="flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full ${backendOnline ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-red-400'}`} />
            <span className="text-slate-400">{backendOnline ? 'API Online' : 'Offline'}</span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-400">
            <Database className="w-3.5 h-3.5 text-cyan-400" />
            <span>FD001 Active</span>
          </div>
        </div>
      </div>
    </header>
  );
};
