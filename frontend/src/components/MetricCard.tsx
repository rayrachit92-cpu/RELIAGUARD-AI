import React from 'react';

interface MetricCardProps {
  label: string;
  value: string | number;
  unit?: string;
  subValue?: string;
  subText?: string;
  icon?: React.ReactNode;
  variant?: 'cyan' | 'emerald' | 'amber' | 'red' | 'default';
  isLarge?: boolean;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  unit,
  subValue,
  subText,
  icon,
  variant = 'cyan',
  isLarge = false,
}) => {
  const valueColor = {
    cyan: 'text-cyan-400 drop-shadow-[0_0_10px_rgba(6,182,212,0.4)]',
    emerald: 'text-emerald-400',
    amber: 'text-amber-400',
    red: 'text-red-400',
    default: 'text-slate-100',
  }[variant];

  return (
    <div className="p-3.5 rounded-xl bg-aerospace-900/80 border border-slate-800/80 shadow-panel backdrop-blur-md hover:border-cyan-500/30 transition-all">
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
          {icon}
          {label}
        </span>
        {subValue && (
          <span className="text-[10px] font-mono text-cyan-300 bg-cyan-950/60 px-1.5 py-0.5 rounded border border-cyan-800/40">
            {subValue}
          </span>
        )}
      </div>

      <div className="flex items-baseline gap-1.5">
        <span className={`font-mono font-bold tracking-tight ${isLarge ? 'text-3xl' : 'text-2xl'} ${valueColor}`}>
          {value}
        </span>
        {unit && (
          <span className="text-xs font-mono text-slate-400">
            {unit}
          </span>
        )}
      </div>

      {subText && (
        <div className="mt-1 text-[11px] text-slate-400 truncate font-sans">
          {subText}
        </div>
      )}
    </div>
  );
};
