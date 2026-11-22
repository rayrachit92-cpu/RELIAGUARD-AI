import React from 'react';

interface CircularGaugeProps {
  value: number; // 0 to 100
  title?: string;
  size?: number;
  strokeWidth?: number;
  statusText?: string;
  onActionClick?: () => void;
  actionLabel?: string;
}

export const CircularGauge: React.FC<CircularGaugeProps> = ({
  value,
  title = "SENSOR INTEGRITY",
  size = 140,
  strokeWidth = 10,
  statusText,
  onActionClick,
  actionLabel = "System",
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  // Partial circle arc (270 degrees)
  const arcLength = circumference * 0.75;
  const clampedVal = Math.min(100, Math.max(0, value));
  const strokeDashoffset = arcLength - (arcLength * clampedVal) / 100;

  // Color logic
  let colorClass = "text-cyan-400";
  let strokeColor = "#00f2fe";
  if (value < 70) {
    colorClass = "text-red-400";
    strokeColor = "#ef4444";
  } else if (value < 85) {
    colorClass = "text-amber-400";
    strokeColor = "#f59e0b";
  }

  return (
    <div className="flex flex-col items-center justify-center p-3 rounded-xl bg-aerospace-900/80 border border-slate-800/80 shadow-panel backdrop-blur-md">
      <span className="text-[10px] tracking-wider uppercase font-mono text-slate-400 mb-1">
        {title}
      </span>

      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg
          className="transform -rotate-135"
          width={size}
          height={size}
        >
          {/* Background Track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke="#1e293b"
            strokeWidth={strokeWidth}
            fill="transparent"
            strokeDasharray={`${arcLength} ${circumference}`}
            strokeLinecap="round"
          />
          {/* Progress Arc */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            fill="transparent"
            strokeDasharray={`${arcLength} ${circumference}`}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-700 ease-out drop-shadow-[0_0_8px_rgba(0,242,254,0.5)]"
          />
        </svg>

        {/* Center Text */}
        <div className="absolute flex flex-col items-center justify-center text-center">
          <span className={`text-2xl font-bold font-mono tracking-tight ${colorClass}`}>
            {value.toFixed(0)}%
          </span>
          {statusText && (
            <span className="text-[9px] uppercase font-mono text-slate-400">
              {statusText}
            </span>
          )}
        </div>
      </div>

      {actionLabel && (
        <button
          onClick={onActionClick}
          className="mt-2 px-3 py-1 text-xs font-mono font-medium rounded-md bg-cyan-950/80 hover:bg-cyan-900/90 text-cyan-300 border border-cyan-500/30 transition-all hover:border-cyan-400 shadow-glow-cyan"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};
