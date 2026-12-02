import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ReferenceDot,
} from 'recharts';
import { CurvePoint } from '../../types/api';

export interface RocPrChartProps {
  type: 'roc' | 'pr';
  data: CurvePoint[];
  threshold?: number;
}

export const RocPrChart: React.FC<RocPrChartProps> = ({ type, data, threshold = 0.42 }) => {
  const isRoc = type === 'roc';

  // Interpolate operating crosshair coordinates (x, y) on curve for active threshold slider
  const activePoint = useMemo(() => {
    if (!data || data.length === 0) return null;
    const sorted = [...data].sort((a, b) => b.threshold - a.threshold);
    // Find nearest / enclosing interval by descending threshold (1.0 -> 0.0)
    for (let i = 0; i < sorted.length - 1; i++) {
      const p1 = sorted[i];
      const p2 = sorted[i + 1];
      if (threshold <= p1.threshold && threshold >= p2.threshold) {
        const span = p1.threshold - p2.threshold || 1;
        const alpha = (p1.threshold - threshold) / span;
        const x1 = isRoc ? p1.fpr ?? 0 : p1.recall ?? 0;
        const x2 = isRoc ? p2.fpr ?? 0 : p2.recall ?? 0;
        const y1 = isRoc ? p1.tpr ?? 0 : p1.precision ?? 0;
        const y2 = isRoc ? p2.tpr ?? 0 : p2.precision ?? 0;
        return {
          x: parseFloat((x1 + alpha * (x2 - x1)).toFixed(3)),
          y: parseFloat((y1 + alpha * (y2 - y1)).toFixed(3)),
        };
      }
    }
    const fallback = sorted[0];
    return {
      x: isRoc ? fallback.fpr ?? 0 : fallback.recall ?? 0,
      y: isRoc ? fallback.tpr ?? 0 : fallback.precision ?? 0,
    };
  }, [data, threshold, isRoc]);

  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <LineChart data={data} margin={{ top: 10, right: 20, left: -10, bottom: 12 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
          <XAxis
            dataKey={isRoc ? 'fpr' : 'recall'}
            domain={[0, 1]}
            type="number"
            stroke="var(--chart-axis)"
            tick={{ fill: 'var(--chart-tick)', fontSize: 10, fontFamily: 'monospace' }}
            label={{
              value: isRoc ? 'False Positive Rate (FPR)' : 'Recall (Sensitivity)',
              position: 'insideBottom',
              offset: -6,
              fill: 'var(--chart-tick)',
              fontSize: 10,
              fontFamily: 'monospace',
            }}
          />
          <YAxis
            dataKey={isRoc ? 'tpr' : 'precision'}
            domain={[0, 1]}
            stroke="var(--chart-axis)"
            tick={{ fill: 'var(--chart-tick)', fontSize: 10, fontFamily: 'monospace' }}
            label={{
              value: isRoc ? 'True Positive Rate (TPR)' : 'Precision (PPV)',
              angle: -90,
              position: 'insideLeft',
              fill: 'var(--chart-tick)',
              fontSize: 10,
              fontFamily: 'monospace',
            }}
          />
          <Tooltip
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const pt = payload[0].payload as CurvePoint;
                return (
                  <div className="bg-[var(--chart-tooltip-bg)] border border-[var(--chart-tooltip-border)] p-2 rounded text-xs font-mono">
                    <p className="text-[var(--accent-telemetry)] font-bold mb-1">Cutoff τ = {pt.threshold}</p>
                    {isRoc ? (
                      <>
                        <p className="text-[var(--text-primary)]">TPR: {(pt.tpr! * 100).toFixed(1)}%</p>
                        <p className="text-[var(--text-muted)]">FPR: {(pt.fpr! * 100).toFixed(1)}%</p>
                      </>
                    ) : (
                      <>
                        <p className="text-[var(--text-primary)]">Precision: {(pt.precision! * 100).toFixed(1)}%</p>
                        <p className="text-[var(--text-muted)]">Recall: {(pt.recall! * 100).toFixed(1)}%</p>
                      </>
                    )}
                  </div>
                );
              }
              return null;
            }}
          />
          {isRoc && (
            <ReferenceLine
              segment={[
                { x: 0, y: 0 },
                { x: 1, y: 1 },
              ]}
              stroke="var(--border-strong)"
              strokeDasharray="4 4"
            />
          )}
          <Line
            type="monotone"
            dataKey={isRoc ? 'tpr' : 'precision'}
            stroke={isRoc ? 'var(--accent-telemetry)' : 'var(--status-nominal)'}
            strokeWidth={2}
            dot={{ r: 2.5, fill: isRoc ? 'var(--accent-telemetry)' : 'var(--status-nominal)' }}
            activeDot={{ r: 5 }}
            isAnimationActive={false}
          />
          {activePoint && (
            <>
              <ReferenceLine
                x={activePoint.x}
                stroke="var(--status-warning)"
                strokeDasharray="3 3"
              />
              <ReferenceLine
                y={activePoint.y}
                stroke="var(--status-warning)"
                strokeDasharray="3 3"
              />
              <ReferenceDot
                x={activePoint.x}
                y={activePoint.y}
                r={5.5}
                fill="var(--status-warning)"
                stroke="var(--bg-surface)"
                strokeWidth={2}
              />
            </>
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};
