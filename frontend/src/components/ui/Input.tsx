import React from 'react';
import { cn } from '../../utils/cn';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  unit?: string;
  error?: string;
  helperText?: string;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, unit, error, helperText, id, ...props }, ref) => {
    const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-xs font-mono text-[var(--text-secondary)] mb-1.5 font-medium"
          >
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          <input
            id={inputId}
            ref={ref}
            className={cn(
              'w-full bg-[var(--bg-input)] border rounded px-3 py-2 text-sm text-[var(--text-primary)] placeholder-[var(--text-muted)] font-mono focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-1 transition-colors',
              unit ? 'pr-14' : 'pr-3',
              error
                ? 'border-rose-500/80 focus:border-rose-400 focus-visible:outline-rose-400'
                : 'border-[var(--border-subtle)] focus:border-[var(--border-focus)] focus-visible:outline-[var(--border-focus)]',
              className
            )}
            {...props}
          />
          {unit && (
            <div className="absolute right-3 text-xs font-mono text-[var(--text-muted)] select-none pointer-events-none">
              {unit}
            </div>
          )}
        </div>
        {error && <p className="mt-1 text-xs text-rose-300 font-mono">{error}</p>}
        {!error && helperText && (
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">{helperText}</p>
        )}
      </div>
    );
  }
);
Input.displayName = 'Input';
