import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import { TelemetryPoint } from '../../types/api';

export interface SensorTrendChartProps {
  data: TelemetryPoint[];
  metricKey?: 'torque' | 'rotational_speed' | 'process_temperature' | 'tool_wear' | 'all';
}

interface TrackTooltipProps {
  active?: boolean;
  payload?: Array<{ value: number; name: string }>;
  label?: string;
  unit: string;
}

const TrackTooltip: React.FC<TrackTooltipProps> = ({ active, payload, label, unit }) => {
  if (!active || !payload || !payload.length) return null;
  const item = payload[0];
  return (
    <div className="bg-[var(--chart-tooltip-bg)] border border-[var(--chart-tooltip-border)] px-2.5 py-1.5 rounded text-[11px] font-mono text-[var(--text-primary)]">
      <div className="text-[var(--text-muted)] text-[10px]">{label}</div>
      <div className="font-semibold tabular-nums mt-0.5">
        {item.name}: {typeof item.value === 'number' ? item.value.toFixed(1) : item.value} {unit}
      </div>
    </div>
  );
};

export const SensorTrendChart: React.FC<SensorTrendChartProps> = ({ data, metricKey = 'all' }) => {
  const showTorque = metricKey === 'all' || metricKey === 'torque';
  const showSpeed = metricKey === 'all' || metricKey === 'rotational_speed';
  const showTemp = metricKey === 'all' || metricKey === 'process_temperature';
  const latestWear = data.length > 0 ? data[data.length - 1].tool_wear : 0;

  return (
    <div className="space-y-3" aria-label="Synchronized multi-track telemetry stream">
      {showTorque && (
        <div>
          <div className="flex items-center justify-between text-[10px] font-mono text-[var(--text-muted)] mb-1">
            <span className="font-semibold text-[var(--text-secondary)]">Track 1 · Load Torque (Nm)</span>
            <span>Overload Limit (UCL): 65.0 Nm</span>
          </div>
          <div className="w-full h-24">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <AreaChart data={data} syncId="pulse-telemetry" margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                <XAxis dataKey="timestamp" hide />
                <YAxis
                  domain={[20, 75]}
                  stroke="var(--chart-axis)"
                  tick={{ fill: 'var(--chart-tick)', fontSize: 10, fontFamily: 'monospace' }}
                  tickLine={false}
                  width={42}
                />
                <Tooltip content={<TrackTooltip unit="Nm" />} />
                <ReferenceLine y={65} stroke="var(--status-critical)" strokeDasharray="4 4" />
                <Area
                  type="monotone"
                  dataKey="torque"
                  name="Torque"
                  stroke="var(--accent-telemetry)"
                  fill="var(--accent-telemetry-dim)"
                  strokeWidth={1.75}
                  dot={false}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {showSpeed && (
        <div>
          <div className="flex items-center justify-between text-[10px] font-mono text-[var(--text-muted)] mb-1">
            <span className="font-semibold text-[var(--text-secondary)]">Track 2 · Spindle Speed (rpm)</span>
            <span>HDF Cooling Cutoff (LCL): 1,380 rpm</span>
          </div>
          <div className="w-full h-24">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <AreaChart data={data} syncId="pulse-telemetry" margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                <XAxis dataKey="timestamp" hide />
                <YAxis
                  domain={[1200, 1750]}
                  stroke="var(--chart-axis)"
                  tick={{ fill: 'var(--chart-tick)', fontSize: 10, fontFamily: 'monospace' }}
                  tickLine={false}
                  width={42}
                />
                <Tooltip content={<TrackTooltip unit="rpm" />} />
                <ReferenceLine y={1380} stroke="var(--status-warning)" strokeDasharray="4 4" />
                <Area
                  type="monotone"
                  dataKey="rotational_speed"
                  name="Speed"
                  stroke="var(--text-secondary)"
                  fill="var(--bg-subtle)"
                  strokeWidth={1.5}
                  dot={false}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {showTemp && (
        <div>
          <div className="flex items-center justify-between text-[10px] font-mono text-[var(--text-muted)] mb-1">
            <span className="font-semibold text-[var(--text-secondary)]">Track 3 · Process Temp (K)</span>
            <span>Latest Cumulative Wear: {latestWear} min (Limit 200)</span>
          </div>
          <div className="w-full h-28">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <AreaChart data={data} syncId="pulse-telemetry" margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
                <XAxis
                  dataKey="timestamp"
                  stroke="var(--chart-axis)"
                  tick={{ fill: 'var(--chart-tick)', fontSize: 10, fontFamily: 'monospace' }}
                  tickLine={false}
                  minTickGap={24}
                />
                <YAxis
                  domain={[305, 314]}
                  stroke="var(--chart-axis)"
                  tick={{ fill: 'var(--chart-tick)', fontSize: 10, fontFamily: 'monospace' }}
                  tickLine={false}
                  width={42}
                />
                <Tooltip content={<TrackTooltip unit="K" />} />
                <Area
                  type="monotone"
                  dataKey="process_temperature"
                  name="Process Temp"
                  stroke="var(--chart-series-temp)"
                  fill="var(--status-warning-bg)"
                  strokeWidth={1.75}
                  dot={false}
                  isAnimationActive={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};
