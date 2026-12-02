import React from 'react';
import { cn } from '../../utils/cn';

export interface ProgressProps {
  value: number; // 0 to 100
  max?: number;
  threshold?: number; // e.g. 42 for 0.42
  variant?: 'cyan' | 'emerald' | 'amber' | 'rose' | 'risk';
  showValue?: boolean;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const Progress: React.FC<ProgressProps> = ({
  value,
  max = 100,
  threshold,
  variant = 'cyan',
  showValue = false,
  className,
  size = 'md',
}) => {
  const percentage = Math.min(100, Math.max(0, (value / max) * 100));

  let barStyle = 'bg-[var(--accent-telemetry)]';
  if (variant === 'risk') {
    if (percentage >= 70) barStyle = 'bg-[var(--status-critical)]';
    else if (percentage >= 42) barStyle = 'bg-[var(--status-warning)]';
    else barStyle = 'bg-[var(--status-nominal)]';
  } else if (variant === 'emerald') {
    barStyle = 'bg-[var(--status-nominal)]';
  } else if (variant === 'amber') {
    barStyle = 'bg-[var(--status-warning)]';
  } else if (variant === 'rose') {
    barStyle = 'bg-[var(--status-critical)]';
  }

  const heights = {
    sm: 'h-1.5',
    md: 'h-2.5',
    lg: 'h-3.5',
  };

  return (
    <div className={cn('w-full', className)}>
      <div
        className={cn(
          'relative w-full bg-[var(--bg-subtle)] rounded-[2px] overflow-hidden border border-[var(--border-subtle)]',
          heights[size]
        )}
      >
        <div
          className={cn('h-full transition-all duration-300 rounded-[1px]', barStyle)}
          style={{ width: `${percentage}%` }}
        />
        {threshold !== undefined && (
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-[var(--status-critical)] z-10"
            style={{ left: `${(threshold / max) * 100}%` }}
            title={`Decision threshold: ${threshold}%`}
          />
        )}
      </div>
      {showValue && (
        <div className="flex justify-between items-center text-[11px] font-mono text-[var(--text-muted)] mt-1">
          <span>0%</span>
          <span className="font-semibold text-[var(--text-primary)]">{percentage.toFixed(1)}%</span>
          <span>100%</span>
        </div>
      )}
    </div>
  );
};
