import React from 'react';
import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';

export interface TorqueSpeedScatterProps {
  currentPoint?: { torque: number; speed: number; machine_id?: string };
  seriesFilter?: 'ALL' | 'L' | 'M' | 'H';
  showNominal?: boolean;
  showFailures?: boolean;
}

export const TorqueSpeedScatter: React.FC<TorqueSpeedScatterProps> = ({
  currentPoint,
  seriesFilter = 'ALL',
  showNominal = true,
  showFailures = true,
}) => {
  // Representative operating points grounded in AI4I 2020 speed/torque distributions
  const points = React.useMemo(() => {
    const list: Array<{
      speed: number;
      torque: number;
      isFailure: boolean;
      type: string;
      series: 'L' | 'M' | 'H';
      powerW: number;
    }> = [];

    const seriesCycle: Array<'L' | 'M' | 'H'> = ['L', 'L', 'M', 'L', 'H'];
    for (let i = 0; i < 40; i++) {
      const speed = Math.round(1350 + Math.sin(i * 1.7) * 420 + (i % 5) * 55);
      const torque = parseFloat((40 + Math.cos(i * 2.1) * 11).toFixed(1));
      const powerW = Math.round(((speed * 2 * Math.PI) / 60) * torque);
      list.push({
        speed,
        torque,
        isFailure: false,
        type: 'Normal Operating Point',
        series: seriesCycle[i % seriesCycle.length],
        powerW,
      });
    }

    const failures: Array<{ speed: number; torque: number; type: string; series: 'L' | 'M' | 'H' }> = [
      { speed: 1220, torque: 68.4, type: 'Overstrain / High Load (OSF)', series: 'L' },
      { speed: 1280, torque: 72.1, type: 'Power Overload (> 9,000 W)', series: 'M' },
      { speed: 1310, torque: 64.2, type: 'Heat Dissipation Deficit (HDF)', series: 'L' },
      { speed: 2750, torque: 38.5, type: 'High-RPM Overload (PWF)', series: 'H' },
      { speed: 1180, torque: 22.0, type: 'Underload Stall (< 3,500 W)', series: 'L' },
    ];
    failures.forEach((f) => {
      list.push({
        ...f,
        isFailure: true,
        powerW: Math.round(((f.speed * 2 * Math.PI) / 60) * f.torque),
      });
    });

    return list.filter((p) => {
      if (seriesFilter !== 'ALL' && p.series !== seriesFilter) return false;
      if (!showNominal && !p.isFailure) return false;
      if (!showFailures && p.isFailure) return false;
      return true;
    });
  }, [seriesFilter, showNominal, showFailures]);

  // Hyperbolic boundary curve P = (2*pi*omega/60) * tau => tau = (60*P)/(2*pi*omega)
  const overloadCurve = React.useMemo(() => {
    const pts = [];
    for (let speed = 1100; speed <= 2950; speed += 100) {
      const torque = (60 * 9000) / (2 * Math.PI * speed);
      pts.push({ speed, torque: parseFloat(Math.min(84, torque).toFixed(1)) });
    }
    return pts;
  }, []);

  const stallCurve = React.useMemo(() => {
    const pts = [];
    for (let speed = 1050; speed <= 2950; speed += 100) {
      const torque = (60 * 3500) / (2 * Math.PI * speed);
      pts.push({ speed, torque: parseFloat(torque.toFixed(1)) });
    }
    return pts;
  }, []);

  return (
    <div className="space-y-2">
      <div className="w-full h-72">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <ScatterChart margin={{ top: 10, right: 16, left: 6, bottom: 16 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" />
            <XAxis
              type="number"
              dataKey="speed"
              name="Spindle Speed"
              unit=" rpm"
              domain={[1000, 3000]}
              stroke="var(--chart-axis)"
              tick={{ fill: 'var(--chart-tick)', fontSize: 10, fontFamily: 'monospace' }}
              label={{
                value: 'Spindle Speed (rpm)',
                position: 'insideBottom',
                offset: -8,
                fill: 'var(--chart-tick)',
                fontSize: 10,
                fontFamily: 'monospace',
              }}
            />
            <YAxis
              type="number"
              dataKey="torque"
              name="Load Torque"
              unit=" Nm"
              domain={[0, 85]}
              stroke="var(--chart-axis)"
              tick={{ fill: 'var(--chart-tick)', fontSize: 10, fontFamily: 'monospace' }}
              label={{
                value: 'Torque (Nm)',
                angle: -90,
                position: 'insideLeft',
                fill: 'var(--chart-tick)',
                fontSize: 10,
                fontFamily: 'monospace',
              }}
            />
            <Tooltip
              cursor={{ strokeDasharray: '3 3' }}
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const data = payload[0].payload;
                  if (!data.type) return null;
                  return (
                    <div className="bg-[var(--chart-tooltip-bg)] border border-[var(--chart-tooltip-border)] p-2.5 rounded text-xs font-mono">
                      <p
                        className="font-bold"
                        style={{
                          color: data.isFailure ? 'var(--status-critical)' : 'var(--accent-telemetry)',
                        }}
                      >
                        {data.type} ({data.series}-Series)
                      </p>
                      <p className="text-[var(--text-primary)] mt-1">Speed: {data.speed} rpm</p>
                      <p className="text-[var(--text-primary)]">Torque: {data.torque} Nm</p>
                      <p className="text-[var(--text-muted)]">Power: {data.powerW?.toLocaleString()} W</p>
                    </div>
                  );
                }
                return null;
              }}
            />

            {/* Upper Power Envelope Curve P = 9,000 W */}
            <Scatter
              name="9,000 W Overload Envelope"
              data={overloadCurve}
              line={{ stroke: 'var(--status-critical)', strokeWidth: 1.5, strokeDasharray: '5 4' }}
              shape={() => <g />}
              isAnimationActive={false}
            />

            {/* Lower Power Envelope Curve P = 3,500 W */}
            <Scatter
              name="3,500 W Stall Envelope"
              data={stallCurve}
              line={{ stroke: 'var(--status-warning)', strokeWidth: 1.5, strokeDasharray: '4 4' }}
              shape={() => <g />}
              isAnimationActive={false}
            />

            {/* Operating Samples */}
            <Scatter name="Telemetry Points" data={points} isAnimationActive={false}>
              {points.map((entry, index) => (
                <Cell
                  key={`point-${index}`}
                  fill={entry.isFailure ? 'var(--status-critical)' : 'var(--accent-telemetry)'}
                  opacity={entry.isFailure ? 0.92 : 0.65}
                />
              ))}
            </Scatter>

            {currentPoint && (
              <Scatter
                name="Selected Machine"
                data={[
                  {
                    speed: currentPoint.speed,
                    torque: currentPoint.torque,
                    isFailure: false,
                    series: 'M',
                    type: `Selected: ${currentPoint.machine_id || 'Inspected Unit'}`,
                  },
                ]}
                fill="var(--status-warning)"
                shape="cross"
              />
            )}
          </ScatterChart>
        </ResponsiveContainer>
      </div>

      {/* Explicit Boundary Curve Legend */}
      <div className="flex flex-wrap items-center gap-4 text-[10px] font-mono text-[var(--text-muted)] pt-1">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 border-t-2 border-dashed border-[var(--status-critical)]" /> Upper Limit: P = 9,000 W
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-4 border-t-2 border-dashed border-[var(--status-warning)]" /> Lower Limit: P = 3,500 W
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[var(--accent-telemetry)]" /> Nominal Sample
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-[var(--status-critical)]" /> Recorded Failure
        </span>
      </div>
    </div>
  );
};
