import React from 'react';
import { ConfusionMatrix } from '../../types/api';

export interface ConfusionMatrixChartProps {
  matrix: ConfusionMatrix;
}

export const ConfusionMatrixChart: React.FC<ConfusionMatrixChartProps> = ({ matrix }) => {
  const { true_negatives, false_positives, false_negatives, true_positives } = matrix;
  const total = true_negatives + false_positives + false_negatives + true_positives || 1;

  const precision =
    true_positives + false_positives > 0
      ? (true_positives / (true_positives + false_positives)) * 100
      : 0;
  const recall =
    true_positives + false_negatives > 0
      ? (true_positives / (true_positives + false_negatives)) * 100
      : 0;
  const specificity =
    true_negatives + false_positives > 0
      ? (true_negatives / (true_negatives + false_positives)) * 100
      : 0;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2 text-center text-xs font-mono">
        {/* Header row */}
        <div className="col-span-2 grid grid-cols-2 text-[var(--text-muted)] font-semibold mb-0.5">
          <span>Predicted Normal (0)</span>
          <span>Predicted Failure (1)</span>
        </div>

        {/* Row 1: Actual Normal */}
        <div className="p-3 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
          <span className="text-[10px] text-[var(--text-muted)] uppercase tracking-wider block mb-1">
            True Negative (TN · Normal Kept Running)
          </span>
          <span className="text-xl font-bold text-[var(--text-primary)] tabular-nums">
            {true_negatives.toLocaleString()}
          </span>
          <span className="text-[10px] text-[var(--text-muted)] block mt-1 tabular-nums">
            {((true_negatives / total) * 100).toFixed(1)}% of holdout
          </span>
        </div>

        <div className="p-3 rounded bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)]">
          <span className="text-[10px] text-[var(--status-warning-fg)] uppercase tracking-wider block mb-1 font-semibold">
            False Positive (FP · False Alarm)
          </span>
          <span className="text-xl font-bold text-[var(--status-warning-fg)] tabular-nums">
            {false_positives.toLocaleString()}
          </span>
          <span className="text-[10px] text-[var(--status-warning-fg)] block mt-1 tabular-nums">
            {((false_positives / total) * 100).toFixed(1)}% false alarms
          </span>
        </div>

        {/* Row 2: Actual Failure */}
        <div className="p-3 rounded bg-[var(--status-critical-bg)] border border-[var(--status-critical-border)]">
          <span className="text-[10px] text-[var(--status-critical-fg)] uppercase tracking-wider block mb-1 font-bold">
            False Negative (FN · Missed Breakdown)
          </span>
          <span className="text-xl font-bold text-[var(--status-critical-fg)] tabular-nums">
            {false_negatives.toLocaleString()}
          </span>
          <span className="text-[10px] text-[var(--status-critical-fg)] block mt-1 font-medium tabular-nums">
            {((false_negatives / total) * 100).toFixed(1)}% missed defects
          </span>
        </div>

        <div className="p-3 rounded bg-[var(--accent-telemetry-bg)] border border-[var(--accent-telemetry-border)]">
          <span className="text-[10px] text-[var(--accent-telemetry-fg)] uppercase tracking-wider block mb-1 font-semibold">
            True Positive (TP · Intercepted)
          </span>
          <span className="text-xl font-bold text-[var(--accent-telemetry-fg)] tabular-nums">
            {true_positives.toLocaleString()}
          </span>
          <span className="text-[10px] text-[var(--accent-telemetry-fg)] block mt-1 tabular-nums">
            {((true_positives / total) * 100).toFixed(1)}% caught defects
          </span>
        </div>
      </div>

      {/* Metrics footer */}
      <div className="grid grid-cols-3 gap-2 pt-2.5 border-t border-[var(--border-subtle)] text-[11px] font-mono">
        <div>
          <span className="text-[var(--text-muted)] block">Matrix Precision:</span>
          <span className="font-bold text-[var(--accent-telemetry-fg)] tabular-nums">
            {precision.toFixed(1)}%
          </span>
        </div>
        <div>
          <span className="text-[var(--text-muted)] block">Matrix Recall:</span>
          <span className="font-bold text-[var(--status-nominal-fg)] tabular-nums">
            {recall.toFixed(1)}%
          </span>
        </div>
        <div>
          <span className="text-[var(--text-muted)] block">Specificity:</span>
          <span className="font-bold text-[var(--text-primary)] tabular-nums">
            {specificity.toFixed(1)}%
          </span>
        </div>
      </div>
    </div>
  );
};
