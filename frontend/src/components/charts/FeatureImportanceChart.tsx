import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { FeatureImportanceItem } from '../../types/api';

export interface FeatureImportanceChartProps {
  data: FeatureImportanceItem[];
}

export const FeatureImportanceChart: React.FC<FeatureImportanceChartProps> = ({ data }) => {
  const sorted = [...data].sort((a, b) => b.importance - a.importance);

  return (
    <div className="w-full h-72">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart
          layout="vertical"
          data={sorted}
          margin={{ top: 5, right: 24, left: 24, bottom: 16 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" horizontal={false} />
          <XAxis
            type="number"
            domain={[0, 0.36]}
            stroke="var(--chart-axis)"
            tick={{ fill: 'var(--chart-tick)', fontSize: 10, fontFamily: 'monospace' }}
            tickFormatter={(val) => `${(val * 100).toFixed(0)}%`}
            label={{
              value: 'Normalized Mean |SHAP| Share (%)',
              position: 'insideBottom',
              offset: -8,
              fill: 'var(--chart-tick)',
              fontSize: 10,
              fontFamily: 'monospace',
            }}
          />
          <YAxis
            type="category"
            dataKey="feature"
            stroke="var(--chart-axis)"
            tick={{ fill: 'var(--text-primary)', fontSize: 10, fontFamily: 'monospace' }}
            width={168}
          />
          <Tooltip
            cursor={{ fill: 'var(--bg-subtle)', opacity: 0.45 }}
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const item = payload[0].payload as FeatureImportanceItem;
                return (
                  <div className="bg-[var(--chart-tooltip-bg)] border border-[var(--chart-tooltip-border)] p-2.5 rounded text-xs font-mono">
                    <p className="text-[var(--text-primary)] font-semibold mb-1">{item.feature}</p>
                    <p className="text-[var(--accent-telemetry)]">
                      Mean |SHAP| Share: {(item.importance * 100).toFixed(1)}%
                    </p>
                    <p className="text-[var(--text-muted)]">Attribution Rank: #{item.rank}</p>
                  </div>
                );
              }
              return null;
            }}
          />
          <Bar dataKey="importance" radius={[0, 2, 2, 0]} isAnimationActive={false}>
            {sorted.map((_entry, index) => (
              <Cell
                key={`bar-${index}`}
                fill={index < 2 ? 'var(--accent-telemetry)' : 'var(--chart-series-muted)'}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};
