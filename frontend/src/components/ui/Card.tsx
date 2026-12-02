import React from 'react';
import { cn } from '../../utils/cn';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'elevated' | 'bordered';
  glow?: 'cyan' | 'amber' | 'red' | 'none';
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, variant = 'default', glow = 'none', children, ...props }, ref) => {
    const baseStyles = 'rounded border text-[var(--text-primary)] transition-colors';

    const variants = {
      default: 'bg-[var(--bg-surface)] border-[var(--border-subtle)]',
      elevated: 'bg-[var(--bg-elevated)] border-[var(--border-strong)]',
      bordered: 'bg-transparent border-[var(--border-subtle)]',
    };

    const statusBorders = {
      none: '',
      cyan: 'border-[var(--accent-telemetry-border)]',
      amber: 'border-[var(--status-warning-border)]',
      red: 'border-[var(--status-critical-border)]',
    };

    return (
      <div
        ref={ref}
        className={cn(baseStyles, variants[variant], statusBorders[glow], className)}
        {...props}
      >
        {children}
      </div>
    );
  }
);
Card.displayName = 'Card';

export const CardHeader: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className,
  children,
  ...props
}) => {
  return (
    <div
      className={cn(
        'px-4 sm:px-5 py-3.5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};

export const CardTitle: React.FC<React.HTMLAttributes<HTMLHeadingElement>> = ({
  className,
  children,
  ...props
}) => {
  return (
    <h3
      className={cn(
        'text-sm font-semibold tracking-tight text-[var(--text-primary)] flex items-center gap-2',
        className
      )}
      {...props}
    >
      {children}
    </h3>
  );
};

export const CardDescription: React.FC<React.HTMLAttributes<HTMLParagraphElement>> = ({
  className,
  children,
  ...props
}) => {
  return (
    <p className={cn('text-xs text-[var(--text-muted)] mt-0.5', className)} {...props}>
      {children}
    </p>
  );
};

export const CardContent: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className,
  children,
  ...props
}) => {
  return (
    <div className={cn('p-4 sm:p-5', className)} {...props}>
      {children}
    </div>
  );
};

export const CardFooter: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className,
  children,
  ...props
}) => {
  return (
    <div
      className={cn(
        'px-4 sm:px-5 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs text-[var(--text-muted)] flex items-center justify-between',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};
