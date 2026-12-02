import React from 'react';
import { cn } from '../../utils/cn';

export interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: React.ReactNode;
  trend?: {
    value: string;
    isPositive?: boolean;
    isNeutral?: boolean;
  };
  accentColor?: 'cyan' | 'emerald' | 'amber' | 'rose' | 'slate';
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon,
  trend,
  accentColor = 'cyan',
  className,
}) => {
  const accentIcons = {
    cyan: 'text-[var(--accent-telemetry-fg)] bg-[var(--bg-elevated)] border-[var(--border-subtle)]',
    emerald: 'text-[var(--status-nominal-fg)] bg-[var(--bg-elevated)] border-[var(--border-subtle)]',
    amber: 'text-[var(--status-warning-fg)] bg-[var(--bg-elevated)] border-[var(--border-subtle)]',
    rose: 'text-[var(--status-critical-fg)] bg-[var(--bg-elevated)] border-[var(--border-subtle)]',
    slate: 'text-[var(--text-muted)] bg-[var(--bg-elevated)] border-[var(--border-subtle)]',
  };

  return (
    <div
      className={cn(
        'relative bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded p-3.5 transition-colors hover:border-[var(--border-strong)]',
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
            {title}
          </span>
          <div className="text-xl font-bold font-mono tracking-tight text-[var(--text-primary)] mt-0.5 tabular-nums">
            {value}
          </div>
        </div>
        {icon && <div className={cn('p-1.5 rounded border', accentIcons[accentColor])}>{icon}</div>}
      </div>

      {(subtitle || trend) && (
        <div className="mt-2.5 pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-[11px]">
          {subtitle && <span className="text-[var(--text-muted)] truncate">{subtitle}</span>}
          {trend && (
            <span
              className={cn(
                'font-mono text-[10px] font-medium tabular-nums flex items-center gap-0.5',
                trend.isNeutral
                  ? 'text-[var(--text-muted)]'
                  : trend.isPositive
                  ? 'text-[var(--status-nominal-fg)]'
                  : 'text-[var(--status-critical-fg)]'
              )}
            >
              {trend.value}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
