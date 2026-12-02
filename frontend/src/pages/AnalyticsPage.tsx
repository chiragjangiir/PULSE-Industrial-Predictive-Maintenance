import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Disclosure } from '../components/ui/Disclosure';
import { FailureDistributionChart } from '../components/charts/FailureDistributionChart';
import { TorqueSpeedScatter } from '../components/charts/TorqueSpeedScatter';
import { pulseApi } from '../services/api/pulseApi';
import { AnalyticsOverviewResponse } from '../types/api';
import { BarChart3, Gauge, Info } from 'lucide-react';
import { cn } from '../utils/cn';

export const AnalyticsPage: React.FC = () => {
  const [data, setData] = useState<AnalyticsOverviewResponse | null>(null);
  const [seriesFilter, setSeriesFilter] = useState<'ALL' | 'L' | 'M' | 'H'>('ALL');
  const [showFailuresOnly, setShowFailuresOnly] = useState(false);

  useEffect(() => {
    let isMounted = true;
    async function fetchAnalytics() {
      try {
        const res = await pulseApi.getAnalyticsOverview();
        if (isMounted) setData(res.data);
      } catch {
        // fallback handled inside pulseApi
      }
    }
    fetchAnalytics();
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="space-y-5">
      {/* Compact AI4I Corpus Context & Benchmark Strip (Replaces redundant 4-KPI cards) */}
      <section
        aria-label="AI4I 2020 Reference Corpus Summary"
        className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded"
      >
        <div className="px-4 py-3 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-[var(--text-secondary)]">
            <Info className="w-4 h-4 text-[var(--accent-telemetry)] flex-shrink-0" />
            <span>
              <strong className="text-[var(--text-primary)]">Benchmark Dataset Analytics:</strong>{' '}
              10,000-record UCI AI4I 2020 Predictive Maintenance reference corpus.
            </span>
          </div>
          <Badge variant="cyan" size="sm">
            EDA REFERENCE CORPUS
          </Badge>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)] text-xs font-mono tabular-nums bg-[var(--bg-elevated)]">
          <div className="px-4 py-2.5">
            <span className="text-[10px] text-[var(--text-muted)] uppercase block">Observations</span>
            <span className="font-bold text-[var(--text-primary)]">
              {(data?.total_records ?? 10000).toLocaleString()} cycles
            </span>
          </div>
          <div className="px-4 py-2.5">
            <span className="text-[10px] text-[var(--text-muted)] uppercase block">Failure Events</span>
            <span className="font-bold text-[var(--status-critical-fg)]">
              {data?.total_failures ?? 339} ({((data?.overall_failure_rate ?? 0.0339) * 100).toFixed(2)}%)
            </span>
          </div>
          <div className="px-4 py-2.5">
            <span className="text-[10px] text-[var(--text-muted)] uppercase block">L-Series Rate</span>
            <span className="font-bold text-[var(--status-warning-fg)]">3.92% (235 / 6,000)</span>
          </div>
          <div className="px-4 py-2.5">
            <span className="text-[10px] text-[var(--text-muted)] uppercase block">M-Series Rate</span>
            <span className="font-bold text-[var(--text-primary)]">2.77% (83 / 2,997)</span>
          </div>
          <div className="px-4 py-2.5">
            <span className="text-[10px] text-[var(--text-muted)] uppercase block">H-Series Rate</span>
            <span className="font-bold text-[var(--status-nominal-fg)]">2.09% (21 / 1,003)</span>
          </div>
        </div>
      </section>

      {/* Failure Mode Breakdown & Power Boundary Envelope */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>
                <BarChart3 className="w-4 h-4 text-[var(--accent-telemetry)]" />
                Failure Mode Classification Breakdown
              </CardTitle>
              <CardDescription>
                Absolute failure incidence across AI4I 2020 validation classes (amber marks top two drivers)
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {data ? (
              <FailureDistributionChart data={data.failure_types_count} />
            ) : (
              <div className="h-64 flex items-center justify-center text-xs font-mono text-[var(--text-muted)]">
                Loading distributions...
              </div>
            )}
            <div className="mt-3 pt-3 border-t border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] leading-relaxed">
              <strong>Observation:</strong> Heat Dissipation (HDF, 115) and Overstrain (OSF, 98) account for over 62% of recorded downtime events, followed closely by Power Failure (PWF, 95).
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-wrap">
            <div>
              <CardTitle>
                <Gauge className="w-4 h-4 text-[var(--accent-telemetry)]" />
                Torque vs Speed Operational Safety Envelope
              </CardTitle>
              <CardDescription>
                Hyperbolic power bounds (3,500 W stall &amp; 9,000 W overload) over telemetry samples
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(['ALL', 'L', 'M', 'H'] as const).map((sr) => (
                <button
                  key={sr}
                  type="button"
                  onClick={() => setSeriesFilter(sr)}
                  aria-pressed={seriesFilter === sr}
                  className={cn(
                    'px-2 py-0.5 rounded-[2px] text-[10px] font-mono border transition-colors',
                    seriesFilter === sr
                      ? 'bg-[var(--accent-telemetry-bg)] text-[var(--accent-telemetry-fg)] border-[var(--accent-telemetry-border)] font-semibold'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                  )}
                >
                  {sr === 'ALL' ? 'All Series' : `${sr}`}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShowFailuresOnly(!showFailuresOnly)}
                aria-pressed={showFailuresOnly}
                className={cn(
                  'px-2 py-0.5 rounded-[2px] text-[10px] font-mono border transition-colors',
                  showFailuresOnly
                    ? 'bg-[var(--status-critical-bg)] text-[var(--status-critical-fg)] border-[var(--status-critical-border)] font-semibold'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                )}
              >
                Failures Only
              </button>
            </div>
          </CardHeader>
          <CardContent>
            <TorqueSpeedScatter
              seriesFilter={seriesFilter}
              showNominal={!showFailuresOnly}
              showFailures={true}
            />
            <div className="mt-3">
              <Disclosure title="Operating Boundary Equation" summary="P = (2π · ω / 60) · τ">
                <div className="p-3 text-xs text-[var(--text-secondary)] leading-relaxed">
                  <strong>Physics Rule:</strong> Mechanical spindle power is calculated as{' '}
                  <code className="font-mono text-[11px] bg-[var(--bg-elevated)] px-1 py-0.5 rounded-[2px]">
                    P = (2π · ω / 60) · τ
                  </code>
                  . Power failures trigger whenever required spindle power drops below 3,500 W or exceeds 9,000 W.
                </div>
              </Disclosure>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Collapsible Sensor Statistical Summary Table (μ/σ remain in DOM cleanly while tucked visually) */}
      <Disclosure
        title="Sensor Statistical Bounds & Nominal Operating Ranges (μ, σ)"
        summary="5 parameters · 10,000-row AI4I corpus"
        keepMounted={true}
      >
        <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-[var(--text-muted)] uppercase text-[10px] tracking-wider">
                <tr>
                  <th scope="col" className="py-3 px-4">Telemetry Parameter</th>
                  <th scope="col" className="py-3 px-4">Physical Unit</th>
                  <th scope="col" className="py-3 px-4">
                    Mean (<span className="normal-case">μ</span>)
                  </th>
                  <th scope="col" className="py-3 px-4">
                    Std Dev (<span className="normal-case">σ</span>)
                  </th>
                  <th scope="col" className="py-3 px-4">Minimum Bound</th>
                  <th scope="col" className="py-3 px-4">Maximum Bound</th>
                  <th scope="col" className="py-3 px-4">Critical Boundary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-[var(--text-secondary)] tabular-nums">
                <tr>
                  <td className="py-3 px-4 font-bold text-[var(--text-primary)]">Air Temperature</td>
                  <td className="py-3 px-4 text-[var(--text-muted)]">Kelvin [K]</td>
                  <td className="py-3 px-4">300.0 K</td>
                  <td className="py-3 px-4">±2.0 K</td>
                  <td className="py-3 px-4">295.3 K</td>
                  <td className="py-3 px-4">304.5 K</td>
                  <td className="py-3 px-4 text-[var(--text-muted)]">Ambient dependent</td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-bold text-[var(--text-primary)]">Process Temperature</td>
                  <td className="py-3 px-4 text-[var(--text-muted)]">Kelvin [K]</td>
                  <td className="py-3 px-4">310.0 K</td>
                  <td className="py-3 px-4">±1.48 K</td>
                  <td className="py-3 px-4">305.7 K</td>
                  <td className="py-3 px-4">313.8 K</td>
                  <td className="py-3 px-4 text-[var(--status-critical-fg)] font-semibold">
                    ΔT &lt; 8.6 K (HDF)
                  </td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-bold text-[var(--text-primary)]">Rotational Speed</td>
                  <td className="py-3 px-4 text-[var(--text-muted)]">rpm</td>
                  <td className="py-3 px-4">1,538.7 rpm</td>
                  <td className="py-3 px-4">±179.3 rpm</td>
                  <td className="py-3 px-4">1,168 rpm</td>
                  <td className="py-3 px-4">2,886 rpm</td>
                  <td className="py-3 px-4 text-[var(--status-warning-fg)]">
                    &lt; 1,380 rpm low cooling
                  </td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-bold text-[var(--text-primary)]">Load Torque</td>
                  <td className="py-3 px-4 text-[var(--text-muted)]">Nm</td>
                  <td className="py-3 px-4">39.98 Nm</td>
                  <td className="py-3 px-4">±9.97 Nm</td>
                  <td className="py-3 px-4">3.8 Nm</td>
                  <td className="py-3 px-4">76.6 Nm</td>
                  <td className="py-3 px-4 text-[var(--status-critical-fg)] font-semibold">
                    &gt; 65.0 Nm overload
                  </td>
                </tr>
                <tr>
                  <td className="py-3 px-4 font-bold text-[var(--text-primary)]">Tool Wear Contact</td>
                  <td className="py-3 px-4 text-[var(--text-muted)]">minutes [min]</td>
                  <td className="py-3 px-4">107.95 min</td>
                  <td className="py-3 px-4">±63.65 min</td>
                  <td className="py-3 px-4">0 min</td>
                  <td className="py-3 px-4">253 min</td>
                  <td className="py-3 px-4 text-[var(--status-critical-fg)] font-semibold">
                    &gt; 200 min replacement
                  </td>
                </tr>
              </tbody>
            </table>
        </div>
      </Disclosure>
    </div>
  );
};
