import React from 'react';
import { Info, ShieldAlert, Award, FileCode2, ExternalLink } from 'lucide-react';
import { ProgressiveDisclosure } from '../components/ProgressiveDisclosure';

export const AboutPage: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-4 rounded-2xl bg-aerospace-900/80 border border-slate-800/80 backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-mono font-bold text-slate-100 flex items-center gap-2">
            ABOUT RELIAGUARD AI & ACADEMIC RESEARCH CONTEXT
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Reliability-Gated Predictive Maintenance Using Sensor Integrity and Uncertainty-Aware RUL Estimation.
          </p>
        </div>

        <span className="text-xs font-mono px-3 py-1.5 rounded-lg bg-cyan-950/80 border border-cyan-500/30 text-cyan-400">
          Academic Research Edition
        </span>
      </div>

      {/* Scientific Honesty & Disclaimers Card */}
      <div className="p-5 rounded-2xl bg-aerospace-900/80 border border-amber-500/40 shadow-panel backdrop-blur-md space-y-3">
        <div className="flex items-center gap-2 text-amber-400 font-mono font-bold text-sm">
          <ShieldAlert className="w-5 h-5" /> MANDATORY SCIENTIFIC HONESTY & REGULATORY DISCLAIMERS
        </div>

        <div className="space-y-2 text-xs font-mono text-slate-300">
          <p>
            1. <strong>Simulated Benchmark Data:</strong> This platform is powered by the NASA Commercial Modular Aero-Propulsion System Simulation (C-MAPSS) FD001 dataset. It represents simulated turbofan engine degradation under sea-level conditions.
          </p>
          <p>
            2. <strong>Synthetic Fault Injections:</strong> The faults simulated in the Fault Simulation Lab (Gaussian noise, linear drift, stuck-at ADC, sample deletion) are synthetically generated for algorithm stress-testing and do not represent physical aircraft flight recorder tapes.
          </p>
          <p>
            3. <strong>Operational Limitation:</strong> This platform is an academic research platform designed for methodology evaluation and demonstration. It has <em>not</em> been certified by the FAA, EASA, or military aviation authorities for commercial flight operations.
          </p>
          <p>
            4. <strong>Benchmark vs Inference Distinction:</strong> The reported benchmark metrics (RMSE 13.09, PHM08 284.82) are fleet-wide test results published in prognostic literature, distinct from live individual engine inference.
          </p>
        </div>
      </div>

      {/* Dataset Specifications Card */}
      <div className="p-5 rounded-2xl bg-aerospace-900/80 border border-slate-800/80 shadow-panel space-y-3 font-mono text-xs">
        <h2 className="text-sm font-bold text-cyan-400 uppercase tracking-wide flex items-center gap-2">
          <FileCode2 className="w-4 h-4" /> NASA C-MAPSS FD001 SPECIFICATION MATRIX
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-slate-300">
          <div className="p-3 rounded-lg bg-aerospace-950/60 border border-slate-800">
            <span className="text-slate-400 block text-[10px]">TRAINING FLEET:</span>
            <span className="font-bold text-slate-100">100 Turbofan Engines (Run to Failure)</span>
          </div>
          <div className="p-3 rounded-lg bg-aerospace-950/60 border border-slate-800">
            <span className="text-slate-400 block text-[10px]">TEST FLEET:</span>
            <span className="font-bold text-slate-100">100 Engines (Truncated Trajectories with Ground Truth)</span>
          </div>
          <div className="p-3 rounded-lg bg-aerospace-950/60 border border-slate-800">
            <span className="text-slate-400 block text-[10px]">OPERATIONAL REGIME:</span>
            <span className="font-bold text-slate-100">Sea Level (Single Operating Condition)</span>
          </div>
          <div className="p-3 rounded-lg bg-aerospace-950/60 border border-slate-800">
            <span className="text-slate-400 block text-[10px]">FAULT MODE:</span>
            <span className="font-bold text-slate-100">High-Pressure Compressor (HPC) Degradation</span>
          </div>
          <div className="p-3 rounded-lg bg-aerospace-950/60 border border-slate-800">
            <span className="text-slate-400 block text-[10px]">SELECTED SENSORS:</span>
            <span className="font-bold text-slate-100">14 Informative Transducers (7 Constant Removed)</span>
          </div>
          <div className="p-3 rounded-lg bg-aerospace-950/60 border border-slate-800">
            <span className="text-slate-400 block text-[10px]">RUL UPPER BOUND:</span>
            <span className="font-bold text-slate-100">Capped at 125 Flight Cycles (Piecewise Linear)</span>
          </div>
        </div>
      </div>

      <ProgressiveDisclosure
        title="Author & Academic Citation Information"
        whatItMeans="RELIAGUARD AI was developed as a flagship academic research demonstration platform showcasing the synergy of deep recurrent learning, Monte Carlo Dropout uncertainty, conformal calibration, and deterministic sensor integrity gating."
        whyCalculated="Demonstrates practical applicability to senior faculty, industrial advisory boards, and aerospace predictive maintenance symposia."
        maintenanceImplication="Establishes a blueprint for next-generation aviation health and usage monitoring systems (HUMS)."
      />
    </div>
  );
};
