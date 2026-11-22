import React, { useState } from 'react';
import { BookOpen, ArrowDown, Database, Cpu, Layers, ShieldCheck, GitFork, CheckCircle2 } from 'lucide-react';
import { ProgressiveDisclosure } from '../components/ProgressiveDisclosure';

export const MethodologyPage: React.FC = () => {
  const [activeStep, setActiveStep] = useState<number>(1);

  const PIPELINE_STEPS = [
    {
      step: 1,
      title: 'NASA C-MAPSS FD001 Dataset',
      icon: <Database className="w-5 h-5 text-cyan-400" />,
      desc: '100 training engines, 100 test engines simulating high-pressure compressor (HPC) degradation under sea-level conditions.',
      details: 'Original 21 sensors recorded. Seven constant or non-informative sensors (s1, s5, s6, s10, s16, s18, s19) removed, leaving 14 selected sensors.',
    },
    {
      step: 2,
      title: 'RUL Labelling & Min-Max Normalization',
      icon: <Layers className="w-5 h-5 text-cyan-400" />,
      desc: 'Piecewise linear remaining useful life target clipped at 125 cycles to model initial healthy steady-state operation.',
      details: 'All 14 sensors scaled to [0, 1] using min and max computed strictly on the training set to prevent data leakage.',
    },
    {
      step: 3,
      title: '30-Cycle Observation Windowing',
      icon: <Layers className="w-5 h-5 text-cyan-400" />,
      desc: 'Sliding temporal windows of shape (30, 14) represent dynamic component wear trajectories across cycles.',
      details: 'At test time, the latest 30 operating cycles form the inference tensor passed to both integrity checks and neural predictors.',
    },
    {
      step: 4,
      title: 'Four-Fold Sensor Integrity Verification',
      icon: <ShieldCheck className="w-5 h-5 text-cyan-400" />,
      desc: 'Evaluates Missing Data, High-Frequency Noise, Cross-Sensor Drift, and Stuck-at Faults for each sensor.',
      details: 'Per-sensor score is min of four checks. Overall window integrity score S is the mean across 14 sensors, ranging from 0.0 to 1.0.',
    },
    {
      step: 5,
      title: 'Deep Recurrent Inference (LSTM & GRU)',
      icon: <Cpu className="w-5 h-5 text-cyan-400" />,
      desc: 'Separate 2-layer LSTM and GRU networks (64 hidden units, dropout = 0.20) predict continuous Remaining Useful Life.',
      details: 'LSTM uses forget/input/output gates with cell state; GRU uses update/reset gates with single hidden state. Ridge regression serves as linear baseline.',
    },
    {
      step: 6,
      title: '30-Pass Monte Carlo Dropout Uncertainty',
      icon: <Cpu className="w-5 h-5 text-cyan-400" />,
      desc: 'Keeps dropout layers active at inference to sample the model posterior over 30 stochastic forward passes.',
      details: 'Standard deviation across passes represents epistemic uncertainty σ, reflecting model doubt due to unfamiliar degradation patterns.',
    },
    {
      step: 7,
      title: 'Conformal Prediction Calibration (α = 0.10)',
      icon: <CheckCircle2 className="w-5 h-5 text-cyan-400" />,
      desc: 'Calibrated non-conformity quantiles produce mathematically guaranteed 90% target prediction intervals.',
      details: 'Prediction interval [ŷ - q·σ, ŷ + q·σ] provides finite-sample coverage guarantees without parametric Gaussian distribution assumptions.',
    },
    {
      step: 8,
      title: 'Reliability Decision Gate',
      icon: <GitFork className="w-5 h-5 text-cyan-400" />,
      desc: 'Tri-state operational cutoff evaluating integrity S, interval width w, and critical failure horizon r_crit.',
      details: 'Emits ESTIMATE (release RUL), INSPECT (trigger manual line check), or ABSTAIN (withhold RUL entirely for safety).',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-4 rounded-2xl bg-aerospace-900/80 border border-slate-800/80 backdrop-blur-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-mono font-bold text-slate-100 flex items-center gap-2">
            RESEARCH METHODOLOGY PIPELINE
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            End-to-end mathematical and architectural progression from NASA C-MAPSS raw data to reliability gate.
          </p>
        </div>

        <span className="text-xs font-mono px-3 py-1.5 rounded-lg bg-cyan-950/80 border border-cyan-500/30 text-cyan-400">
          8-Stage Architecture
        </span>
      </div>

      {/* Interactive Flowchart */}
      <div className="space-y-3">
        {PIPELINE_STEPS.map((step, idx) => {
          const isSelected = activeStep === step.step;
          return (
            <React.Fragment key={step.step}>
              <div
                onClick={() => setActiveStep(step.step)}
                className={`p-4 rounded-xl border transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-cyan-950/50 border-cyan-500/60 shadow-glow-cyan'
                    : 'bg-aerospace-900/80 border-slate-800/80 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center">
                      {step.icon}
                    </div>
                    <div>
                      <span className="text-xs font-mono text-cyan-400 font-bold block">
                        STAGE {step.step}: {step.title}
                      </span>
                      <p className="text-xs text-slate-300 font-sans mt-0.5">{step.desc}</p>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-slate-400 hidden sm:block">
                    {isSelected ? 'Details Expanded' : 'Click to View Formula'}
                  </span>
                </div>

                {isSelected && (
                  <div className="mt-3 pt-3 border-t border-slate-800 text-xs font-mono text-slate-300 bg-aerospace-950/50 p-3 rounded-lg">
                    <span className="font-bold text-cyan-300 block mb-1">Mathematical Implementation:</span>
                    <p className="leading-relaxed">{step.details}</p>
                  </div>
                )}
              </div>

              {idx < PIPELINE_STEPS.length - 1 && (
                <div className="flex justify-center my-0.5">
                  <ArrowDown className="w-4 h-4 text-cyan-500/50" />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      <ProgressiveDisclosure
        title="Theoretical Contribution of Reliability-Gated Deep Learning"
        whatItMeans="Traditional predictive maintenance assumes sensor data is always pristine and that models are infallible. In high-stakes aviation, unvalidated neural network outputs can ground healthy aircraft or miss catastrophic failures."
        whyCalculated="By coupling deterministic signal integrity checks with conformal epistemic uncertainty bounds, RELIAGUARD AI provides the world's first multi-tier gating architecture for turbofan prognostics."
        maintenanceImplication="Airlines can safely deploy deep recurrent neural networks in production because the reliability gate prevents hazardous predictions from ever being released."
      />
    </div>
  );
};
