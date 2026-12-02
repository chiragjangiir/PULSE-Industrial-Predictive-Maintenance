import React from 'react';
import { cn } from '../../utils/cn';
import { RiskLevel } from '../../types/api';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'cyan' | 'emerald' | 'amber' | 'rose' | 'slate';
  size?: 'sm' | 'md';
}

export const Badge: React.FC<BadgeProps> = ({
  className,
  variant = 'default',
  size = 'md',
  children,
  ...props
}) => {
  const baseStyles =
    'inline-flex items-center font-mono font-medium rounded-[2px] border transition-colors';

  const variants = {
    default:
      'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-strong)]',
    cyan: 'bg-[var(--accent-telemetry-bg)] text-[var(--accent-telemetry-fg)] border-[var(--accent-telemetry-border)]',
    emerald:
      'bg-[var(--status-nominal-bg)] text-[var(--status-nominal-fg)] border-[var(--status-nominal-border)]',
    amber:
      'bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border-[var(--status-warning-border)]',
    rose: 'bg-[var(--status-critical-bg)] text-[var(--status-critical-fg)] border-[var(--status-critical-border)]',
    slate: 'bg-[var(--bg-subtle)] text-[var(--text-muted)] border-[var(--border-subtle)]',
  };

  const sizes = {
    sm: 'text-[10px] px-1.5 py-0.5 leading-tight',
    md: 'text-xs px-2 py-0.5 leading-normal',
  };

  return (
    <span className={cn(baseStyles, variants[variant], sizes[size], className)} {...props}>
      {children}
    </span>
  );
};

export const RiskBadge: React.FC<{ level: RiskLevel; size?: 'sm' | 'md' }> = ({
  level,
  size = 'md',
}) => {
  switch (level) {
    case 'CRITICAL':
      return (
        <Badge variant="rose" size={size} className="gap-1.5 font-semibold">
          <span
            className="w-1.5 h-1.5 rounded-full bg-[var(--status-critical)]"
            aria-hidden="true"
          />
          CRITICAL
        </Badge>
      );
    case 'HIGH':
      return (
        <Badge variant="amber" size={size} className="gap-1.5 font-semibold">
          <span
            className="w-1.5 h-1.5 rounded-full bg-[var(--status-warning)]"
            aria-hidden="true"
          />
          HIGH RISK
        </Badge>
      );
    case 'MEDIUM':
      return (
        <Badge variant="amber" size={size} className="gap-1.5">
          <span
            className="w-1.5 h-1.5 rounded-full bg-[var(--status-warning)]"
            aria-hidden="true"
          />
          MEDIUM RISK
        </Badge>
      );
    case 'LOW':
    default:
      return (
        <Badge variant="emerald" size={size} className="gap-1.5">
          <span
            className="w-1.5 h-1.5 rounded-full bg-[var(--status-nominal)]"
            aria-hidden="true"
          />
          LOW RISK
        </Badge>
      );
  }
};

export const MachineStatusBadge: React.FC<{
  status: 'OPERATIONAL' | 'WARNING' | 'CRITICAL' | 'MAINTENANCE';
}> = ({ status }) => {
  switch (status) {
    case 'CRITICAL':
      return (
        <Badge variant="rose" size="sm" className="font-semibold gap-1">
          <span
            className="w-1.5 h-1.5 rounded-full bg-[var(--status-critical)]"
            aria-hidden="true"
          />
          CRITICAL
        </Badge>
      );
    case 'WARNING':
      return (
        <Badge variant="amber" size="sm" className="gap-1">
          <span
            className="w-1.5 h-1.5 rounded-full bg-[var(--status-warning)]"
            aria-hidden="true"
          />
          WARNING
        </Badge>
      );
    case 'MAINTENANCE':
      return (
        <Badge variant="cyan" size="sm" className="gap-1">
          <span
            className="w-1.5 h-1.5 rounded-full bg-[var(--accent-telemetry)]"
            aria-hidden="true"
          />
          MAINTENANCE
        </Badge>
      );
    case 'OPERATIONAL':
    default:
      return (
        <Badge variant="emerald" size="sm" className="gap-1">
          <span
            className="w-1.5 h-1.5 rounded-full bg-[var(--status-nominal)]"
            aria-hidden="true"
          />
          OPERATIONAL
        </Badge>
      );
  }
};
