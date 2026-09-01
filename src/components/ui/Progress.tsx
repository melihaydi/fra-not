import React from 'react';

type Tone = 'accent' | 'success' | 'warning' | 'danger' | 'info';

export function ProgressBar({ value, max = 100, tone = 'accent', label }: { value: number; max?: number; tone?: Tone; label?: string }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  return (
    <div className="ui-progress-bar" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={max} aria-label={label}>
      <div className={`ui-progress-fill tone-${tone}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function ProgressRing({
  percentage,
  size = 56,
  strokeWidth = 5,
  color = 'var(--accent)',
  trackColor = 'var(--border)',
  label,
}: {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
  label?: React.ReactNode;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.min(100, Math.max(0, percentage));
  const offset = circumference - (clamped / 100) * circumference;
  const center = size / 2;

  return (
    <div className="ui-progress-ring-wrap" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={center} cy={center} r={radius} stroke={trackColor} strokeWidth={strokeWidth} fill="transparent" />
        <circle
          cx={center}
          cy={center}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          fill="transparent"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          transform={`rotate(-90 ${center} ${center})`}
          style={{ transition: 'stroke-dashoffset 0.4s cubic-bezier(0.16,1,0.3,1)' }}
        />
      </svg>
      <span className="ui-progress-ring-text" style={{ color, fontSize: size * 0.22 }}>
        {label ?? `${Math.round(clamped)}%`}
      </span>
    </div>
  );
}
