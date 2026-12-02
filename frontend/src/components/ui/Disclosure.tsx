import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { cn } from '../../utils/cn';

export interface DisclosureProps {
  title: string;
  summary?: string;
  defaultOpen?: boolean;
  keepMounted?: boolean;
  children: React.ReactNode;
  className?: string;
}

/**
 * Subtle progressive-disclosure container for advanced metrics, equations,
 * schematics, and statistical breakdowns until explicitly requested.
 */
export const Disclosure: React.FC<DisclosureProps> = ({
  title,
  summary,
  defaultOpen = false,
  keepMounted = false,
  children,
  className,
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div
      className={cn(
        'rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden',
        className
      )}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left text-xs bg-[var(--bg-elevated)] hover:bg-[var(--bg-card-hover)] transition-colors"
      >
        <span className="flex items-center gap-2 font-medium text-[var(--text-primary)] min-w-0">
          {isOpen ? (
            <ChevronDown className="w-3.5 h-3.5 text-[var(--text-muted)] flex-shrink-0" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-[var(--text-muted)] flex-shrink-0" />
          )}
          <span className="truncate">{title}</span>
        </span>
        {summary && (
          <span className="text-[10px] font-mono text-[var(--text-muted)] flex-shrink-0 hidden sm:inline">
            {isOpen ? 'Hide' : summary}
          </span>
        )}
      </button>

      {(isOpen || keepMounted) && (
        <div className={cn('border-t border-[var(--border-subtle)]', !isOpen && 'hidden')}>
          {children}
        </div>
      )}
    </div>
  );
};
