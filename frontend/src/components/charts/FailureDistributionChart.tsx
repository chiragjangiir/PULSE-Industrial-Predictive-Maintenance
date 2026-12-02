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

export interface FailureDistributionChartProps {
  data: Record<string, number>;
}

export const FailureDistributionChart: React.FC<FailureDistributionChartProps> = ({ data }) => {
  const chartData = Object.entries(data)
    .filter(([key]) => key !== 'No Failure')
    .map(([key, count]) => {
      const shortLabel = key.includes('(') ? key.split('(')[1].replace(')', '') : key;
      return {
        fullName: key,
        label: shortLabel,
        count,
      };
    });

  return (
    <div className="w-full h-64">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
          <XAxis
            dataKey="label"
            stroke="var(--chart-axis)"
            tick={{ fill: 'var(--chart-tick)', fontSize: 11, fontFamily: 'monospace' }}
            tickLine={false}
          />
          <YAxis
            stroke="var(--chart-axis)"
            tick={{ fill: 'var(--chart-tick)', fontSize: 11, fontFamily: 'monospace' }}
            tickLine={false}
          />
          <Tooltip
            cursor={{ fill: 'var(--bg-subtle)', opacity: 0.45 }}
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                const item = payload[0].payload;
                return (
                  <div className="bg-[var(--chart-tooltip-bg)] border border-[var(--chart-tooltip-border)] p-2.5 rounded text-xs font-mono">
                    <p className="text-[var(--text-primary)] font-semibold mb-1">{item.fullName}</p>
                    <p className="text-[var(--accent-telemetry)]">Recorded events: {item.count}</p>
                  </div>
                );
              }
              return null;
            }}
          />
          <Bar dataKey="count" radius={[2, 2, 0, 0]}>
            {chartData.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={
                  entry.label === 'HDF' || entry.label === 'OSF'
                    ? 'var(--status-warning)'
                    : 'var(--chart-series-muted)'
                }
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};
