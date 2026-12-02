import React from 'react';
import { cn } from '../../utils/cn';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      leftIcon,
      rightIcon,
      children,
      disabled,
      ...props
    },
    ref
  ) => {
    const baseStyles =
      'inline-flex items-center justify-center whitespace-nowrap font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--border-focus)] focus-visible:outline-offset-1 disabled:opacity-50 disabled:cursor-not-allowed select-none rounded border';

    const variants = {
      primary:
        'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-fg)] border-[var(--btn-primary-border)] hover:bg-[var(--btn-primary-hover)] font-semibold',
      secondary:
        'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)] hover:bg-[var(--bg-card-hover)]',
      outline:
        'bg-transparent text-[var(--text-secondary)] border-[var(--border-strong)] hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)]',
      danger:
        'bg-[var(--status-critical-bg)] text-[var(--status-critical-fg)] border-[var(--status-critical-border)] hover:opacity-90',
      ghost:
        'bg-transparent text-[var(--text-muted)] border-transparent hover:bg-[var(--bg-card-hover)] hover:text-[var(--text-primary)]',
    };

    const sizes = {
      sm: 'text-xs px-2.5 py-1.5 min-h-8 gap-1.5',
      md: 'text-sm px-3.5 py-2 min-h-9 gap-2',
      lg: 'text-base px-5 py-2.5 min-h-10 gap-2.5',
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        {...props}
      >
        {isLoading ? <Loader2 className="w-4 h-4 animate-spin text-current" /> : leftIcon}
        <span>{children}</span>
        {!isLoading && rightIcon}
      </button>
    );
  }
);

Button.displayName = 'Button';
