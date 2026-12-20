import React from 'react';
import { Plane, Database, RefreshCw } from 'lucide-react';

interface NavbarProps {
  selectedEngine: number;
  onSelectEngine: (engineId: number) => void;
  selectedModel: string;
  onSelectModel: (model: string) => void;
  engineOptions: number[];
  backendOnline: boolean;
  modelsLoaded: boolean;
  datasetLoaded: boolean;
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
  datasetLoaded,
  isAnalyzing,
  onRunAnalysis,
}) => {
  return (
    <header className="min-h-16 px-4 sm:px-6 py-2 bg-aerospace-950/95 border-b border-slate-800/80 backdrop-blur-md flex flex-wrap items-center justify-between gap-2 sticky top-0 z-40">
      {/* Brand */}
      <div className="flex items-center gap-2 sm:gap-3">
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
            Engine Reliability Assessment Platform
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
            disabled={engineOptions.length === 0}
            className="bg-transparent text-xs font-mono font-semibold text-cyan-300 focus:outline-none cursor-pointer"
          >
            {engineOptions.length === 0 && <option value={selectedEngine}>Loading…</option>}
            {engineOptions.map((eng) => (
              <option key={eng} value={eng} className="bg-aerospace-900 text-slate-200">
                Unit #{eng}
              </option>
            ))}
          </select>
        </div>

        <details className="relative">
          <summary className="list-none cursor-pointer text-[11px] text-slate-400 hover:text-slate-200 px-2">Advanced</summary>
          <div className="absolute right-0 top-9 z-50 w-56 rounded-lg border border-slate-700 bg-slate-900 p-3 shadow-xl">
            <label className="block text-[10px] uppercase tracking-wide text-slate-500 mb-1">Prediction model</label>
            <select value={selectedModel} onChange={(e) => onSelectModel(e.target.value)} className="w-full rounded bg-slate-800 px-2 py-2 text-xs text-slate-100">
              <option value="LSTM">LSTM</option><option value="GRU">GRU</option><option value="Ridge">Ridge Regression</option>
            </select>
          </div>
        </details>

        {/* Start Analysis Button */}
        <button
          onClick={onRunAnalysis}
          disabled={isAnalyzing}
          className="hidden sm:flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-mono text-xs font-semibold transition-all shadow-glow-cyan disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isAnalyzing ? 'animate-spin' : ''}`} />
          {isAnalyzing ? 'Analysing…' : 'Analyse Engine'}
        </button>

        {/* System Health Indicators */}
        <div className="flex items-center gap-2 sm:gap-3 pl-2 border-l border-slate-800 text-[10px] sm:text-[11px] font-mono">
          <div className="flex items-center gap-1.5">
            <span className={`w-2 h-2 rounded-full ${backendOnline ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]' : 'bg-red-400'}`} />
            <span className="hidden sm:inline text-slate-400">{backendOnline ? 'API Online' : 'Offline'}</span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-400">
            <Database className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">{datasetLoaded ? 'FD001 Active' : modelsLoaded ? 'Dataset unavailable' : 'Dataset loading'}</span>
          </div>
        </div>
      </div>
    </header>
  );
};
