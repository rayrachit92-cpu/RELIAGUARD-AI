import React, { useState } from 'react';
import { HelpCircle, ChevronDown, ChevronUp } from 'lucide-react';

interface ProgressiveDisclosureProps {
  title: string;
  whatItMeans: string;
  whyCalculated: string;
  maintenanceImplication: string;
  technicalDetails?: string;
  initiallyOpen?: boolean;
}

export const ProgressiveDisclosure: React.FC<ProgressiveDisclosureProps> = ({
  title,
  whatItMeans,
  whyCalculated,
  maintenanceImplication,
  technicalDetails,
  initiallyOpen = false,
}) => {
  const [isOpen, setIsOpen] = useState(initiallyOpen);

  return (
    <div className="rounded-xl border border-slate-800 bg-aerospace-900/60 backdrop-blur-sm overflow-hidden transition-all">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full p-3 flex items-center justify-between text-left hover:bg-slate-800/40 transition-colors"
      >
        <div className="flex items-center gap-2">
          <HelpCircle className="w-4 h-4 text-cyan-400 shrink-0" />
          <span className="text-xs font-mono font-semibold uppercase tracking-wider text-slate-200">
            {title} — Practical Explanation
          </span>
        </div>
        <div className="flex items-center gap-1 text-xs font-mono text-cyan-400">
          <span>{isOpen ? 'Collapse' : 'Explain Result'}</span>
          {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </button>

      {isOpen && (
        <div className="p-4 pt-1 border-t border-slate-800/80 bg-aerospace-950/40 space-y-3 text-xs">
          <div>
            <span className="font-mono font-semibold text-cyan-300 block mb-0.5">
              1. What does this value mean?
            </span>
            <p className="text-slate-300 leading-relaxed">{whatItMeans}</p>
          </div>

          <div>
            <span className="font-mono font-semibold text-cyan-300 block mb-0.5">
              2. Why is it calculated?
            </span>
            <p className="text-slate-300 leading-relaxed">{whyCalculated}</p>
          </div>

          <div>
            <span className="font-mono font-semibold text-amber-300 block mb-0.5">
              3. What does it mean for engine maintenance?
            </span>
            <p className="text-slate-300 leading-relaxed">{maintenanceImplication}</p>
          </div>

          {technicalDetails && (
            <div className="pt-2 border-t border-slate-800">
              <span className="font-mono font-semibold text-slate-400 block mb-0.5 text-[11px]">
                Technical Research Methodology:
              </span>
              <p className="text-slate-400 font-mono text-[11px] leading-relaxed">
                {technicalDetails}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
