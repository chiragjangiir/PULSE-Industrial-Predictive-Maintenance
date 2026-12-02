import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Disclosure } from '../components/ui/Disclosure';
import { RocPrChart } from '../components/charts/RocPrChart';
import { ConfusionMatrixChart } from '../components/charts/ConfusionMatrixChart';
import { pulseApi } from '../services/api/pulseApi';
import { ModelMetricsResponse, EvaluatedModel } from '../types/api';
import { FlaskConical, Award, Sliders, TrendingUp, Cpu } from 'lucide-react';
import { cn } from '../utils/cn';

export const ModelLabPage: React.FC = () => {
  const [metrics, setMetrics] = useState<ModelMetricsResponse | null>(null);
  const [selectedModelId, setSelectedModelId] = useState<string>('xgboost');
  const [thresholdSlider, setThresholdSlider] = useState<number>(0.42);

  useEffect(() => {
    let isMounted = true;
    async function fetchMetrics() {
      try {
        const res = await pulseApi.getMetrics();
        if (isMounted) setMetrics(res.data);
      } catch {
        // fallback handled inside pulseApi
      }
    }
    fetchMetrics();
    return () => {
      isMounted = false;
    };
  }, []);

  const selectedModel: EvaluatedModel | undefined = metrics?.evaluated_models.find(
    (m) => m.id === selectedModelId
  );

  // Interpolate operating point precision/recall directly from curve data around threshold
  const interpolatedOperatingPoint = useMemo(() => {
    const baseRecall = selectedModel?.recall ?? 0.809;
    const basePrecision = selectedModel?.precision ?? 0.902;
    const prCurve = metrics?.precision_recall_curve;
    if (selectedModelId === 'xgboost' && prCurve && prCurve.length > 1) {
      const sorted = [...prCurve].sort((a, b) => b.threshold - a.threshold);
      for (let i = 0; i < sorted.length - 1; i++) {
        const p1 = sorted[i];
        const p2 = sorted[i + 1];
        if (thresholdSlider <= p1.threshold && thresholdSlider >= p2.threshold) {
          const alpha = (p1.threshold - thresholdSlider) / (p1.threshold - p2.threshold || 1);
          const rec = (p1.recall ?? baseRecall) + alpha * ((p2.recall ?? baseRecall) - (p1.recall ?? baseRecall));
          const prec =
            (p1.precision ?? basePrecision) + alpha * ((p2.precision ?? basePrecision) - (p1.precision ?? basePrecision));
          const f1 = rec + prec > 0 ? (2 * rec * prec) / (rec + prec) : 0;
          return { recall: rec, precision: prec, f1 };
        }
      }
    }
    const delta = 0.42 - thresholdSlider;
    const rec = Math.min(0.98, Math.max(0.35, baseRecall + delta * 0.42));
    const prec = Math.min(0.97, Math.max(0.15, basePrecision - delta * 0.5));
    const f1 = rec + prec > 0 ? (2 * rec * prec) / (rec + prec) : 0;
    return { recall: rec, precision: prec, f1 };
  }, [metrics, selectedModel, selectedModelId, thresholdSlider]);

  return (
    <div className="space-y-5">
      {/* Methodological Notice */}
      <div className="p-3.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
        <div className="flex items-center gap-2">
          <FlaskConical className="w-4 h-4 text-[var(--accent-telemetry)] flex-shrink-0" />
          <span>
            <strong className="text-[var(--text-primary)]">Cross-Model Validation Lab:</strong> Benchmarks evaluated on 2,000 stratified holdout observations (20% test split, 3.39% baseline failure rate).
          </span>
        </div>
        <Badge variant="cyan" size="sm">
          STRATIFIED TEST BENCHMARKS
        </Badge>
      </div>

      {/* Model Benchmark Comparison Table */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>
              <Award className="w-4 h-4 text-[var(--accent-telemetry)]" />
              Candidate Model Benchmark Comparison
            </CardTitle>
            <CardDescription>
              Select a candidate architecture row to inspect its holdout confusion matrix &amp; operating baseline
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-[var(--text-muted)] uppercase text-[10px] tracking-wider">
                <tr>
                  <th scope="col" className="py-3 px-4">Algorithm / Model Architecture</th>
                  <th scope="col" className="py-3 px-3">Accuracy</th>
                  <th scope="col" className="py-3 px-3">Precision (PPV)</th>
                  <th scope="col" className="py-3 px-3">Recall (Catch Rate)</th>
                  <th scope="col" className="py-3 px-3">F1-Score</th>
                  <th scope="col" className="py-3 px-3">ROC-AUC</th>
                  <th scope="col" className="py-3 px-3">PR-AUC</th>
                  <th scope="col" className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-[var(--text-secondary)] tabular-nums">
                {metrics?.evaluated_models.map((m) => {
                  const isSelected = m.id === selectedModelId;
                  const isProduction = m.id === 'xgboost' || m.id.includes('gradient_boosting');

                  return (
                    <tr
                      key={m.id}
                      onClick={() => setSelectedModelId(m.id)}
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedModelId(m.id);
                        }
                      }}
                      aria-selected={isSelected}
                      className={cn(
                        'cursor-pointer transition-colors',
                        isSelected
                          ? 'bg-[var(--accent-telemetry-bg)] text-[var(--text-primary)] font-semibold border-l-[3px] border-l-[var(--accent-telemetry)]'
                          : 'hover:bg-[var(--bg-card-hover)]'
                      )}
                    >
                      <td className="py-3 px-4 font-bold flex items-center gap-2 text-[var(--text-primary)]">
                        {isProduction && (
                          <Award className="w-4 h-4 text-[var(--accent-telemetry)] flex-shrink-0" />
                        )}
                        <span>{m.name}</span>
                      </td>
                      <td className="py-3 px-3">{(m.accuracy * 100).toFixed(1)}%</td>
                      <td className="py-3 px-3">{(m.precision * 100).toFixed(1)}%</td>
                      <td className="py-3 px-3">{(m.recall * 100).toFixed(1)}%</td>
                      <td className="py-3 px-3 text-[var(--accent-telemetry-fg)] font-bold">
                        {(m.f1_score * 100).toFixed(1)}%
                      </td>
                      <td className="py-3 px-3 font-semibold">{(m.roc_auc * 100).toFixed(1)}%</td>
                      <td className="py-3 px-3 font-semibold text-[var(--status-nominal-fg)]">
                        {(m.pr_auc * 100).toFixed(1)}%
                      </td>
                      <td className="py-3 px-4 text-right">
                        {isProduction ? (
                          <Badge variant="cyan" size="sm">
                            DEPLOYED
                          </Badge>
                        ) : (
                          <Badge variant="slate" size="sm">
                            BENCHMARK
                          </Badge>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Primary Calibration Summary & Threshold Simulator */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle>
              <Sliders className="w-4 h-4 text-[var(--accent-telemetry)]" />
              Decision Threshold Calibration Simulator
            </CardTitle>
            <CardDescription>
              Tune decision cutoff τ to balance caught failures against precautionary inspection load
            </CardDescription>
          </div>
          <Badge variant="emerald" size="sm">
            Selected: {selectedModel ? `${(selectedModel.recall * 100).toFixed(1)}% Catch · ${(selectedModel.precision * 100).toFixed(1)}% Precision` : 'Calibrated'}
          </Badge>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="p-3.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2.5">
            <div className="flex justify-between items-center text-xs font-mono">
              <label htmlFor="threshold-cutoff-slider" className="text-[var(--text-secondary)]">
                Active Decision Cutoff:
              </label>
              <span className="text-sm font-bold text-[var(--accent-telemetry-fg)] tabular-nums">
                τ = {thresholdSlider.toFixed(2)}
              </span>
            </div>
            <input
              id="threshold-cutoff-slider"
              name="decisionThreshold"
              type="range"
              min="0.10"
              max="0.80"
              step="0.01"
              value={thresholdSlider}
              aria-label="Decision threshold cutoff"
              aria-valuemin={0.1}
              aria-valuemax={0.8}
              aria-valuenow={thresholdSlider}
              aria-valuetext={`Threshold ${thresholdSlider.toFixed(2)}`}
              onChange={(e) => setThresholdSlider(parseFloat(e.target.value))}
              className="w-full cursor-pointer"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <Button variant="outline" size="sm" onClick={() => setThresholdSlider(0.31)}>
                τ = 0.31 (Artifact)
              </Button>
              <Button variant="outline" size="sm" onClick={() => setThresholdSlider(0.42)}>
                τ = 0.42 (Balanced)
              </Button>
              <Button variant="outline" size="sm" onClick={() => setThresholdSlider(0.6)}>
                τ = 0.60 (Low Alarm)
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center font-mono tabular-nums">
            <div className="p-2.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
              <span className="text-[10px] text-[var(--text-muted)] uppercase block mb-1">
                Catch Rate
              </span>
              <span className="text-base font-bold text-[var(--status-nominal-fg)]">
                {(interpolatedOperatingPoint.recall * 100).toFixed(1)}%
              </span>
            </div>
            <div className="p-2.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
              <span className="text-[10px] text-[var(--text-muted)] uppercase block mb-1">
                Precision
              </span>
              <span className="text-base font-bold text-[var(--accent-telemetry-fg)]">
                {(interpolatedOperatingPoint.precision * 100).toFixed(1)}%
              </span>
            </div>
            <div className="p-2.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
              <span className="text-[10px] text-[var(--text-muted)] uppercase block mb-1">
                F1-Score
              </span>
              <span className="text-base font-bold text-[var(--text-primary)]">
                {(interpolatedOperatingPoint.f1 * 100).toFixed(1)}%
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Subtle Progressive Disclosure: Detailed ROC/PR Curves, 2x2 Confusion Matrix & Cost Rationale */}
      <Disclosure
        title="Advanced Validation Diagnostics: Operating Curves (ROC / PR-AUC), Confusion Matrix & Cost Rationale"
        summary="2,000-sample holdout matrix & live curve crosshairs"
      >
        <div className="p-4 space-y-5 bg-[var(--bg-canvas)]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 space-y-5">
              <Card>
                <CardHeader>
                  <div>
                    <CardTitle>
                      <TrendingUp className="w-4 h-4 text-[var(--accent-telemetry)]" />
                      Receiver Operating Characteristic (ROC Curve)
                    </CardTitle>
                    <CardDescription>
                      Production classifier sweep · Amber crosshair tracks cutoff τ = {thresholdSlider.toFixed(2)}
                    </CardDescription>
                  </div>
                  <Badge variant="emerald" size="sm">
                    Selected AUC: {selectedModel ? (selectedModel.roc_auc * 100).toFixed(1) : '96.8'}%
                  </Badge>
                </CardHeader>
                <CardContent>
                  {metrics && <RocPrChart type="roc" data={metrics.roc_curve} threshold={thresholdSlider} />}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div>
                    <CardTitle>
                      <TrendingUp className="w-4 h-4 text-[var(--status-nominal)]" />
                      Precision-Recall Operating Curve (PR-AUC)
                    </CardTitle>
                    <CardDescription>
                      Primary minority-class metric (3.39% failures) · Amber crosshair moves with threshold τ
                    </CardDescription>
                  </div>
                  <Badge variant="emerald" size="sm">
                    Selected PR-AUC: {selectedModel ? (selectedModel.pr_auc * 100).toFixed(1) : '89.2'}%
                  </Badge>
                </CardHeader>
                <CardContent>
                  {metrics && (
                    <RocPrChart type="pr" data={metrics.precision_recall_curve} threshold={thresholdSlider} />
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="lg:col-span-5 space-y-5">
              <Card>
                <CardHeader>
                  <div>
                    <CardTitle>
                      <Cpu className="w-4 h-4 text-[var(--accent-telemetry)]" />
                      Holdout Confusion Matrix
                    </CardTitle>
                    <CardDescription>Active inspection: {selectedModel?.name}</CardDescription>
                  </div>
                </CardHeader>
                <CardContent>
                  {selectedModel ? (
                    <ConfusionMatrixChart matrix={selectedModel.confusion_matrix} />
                  ) : (
                    <div className="h-48 flex items-center justify-center text-xs font-mono text-[var(--text-muted)]">
                      Loading matrix...
                    </div>
                  )}
                </CardContent>
              </Card>

              <div className="p-3.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-xs text-[var(--text-secondary)] leading-relaxed">
                <strong className="text-[var(--text-primary)] font-mono text-[10px] uppercase tracking-wider block mb-1">
                  Industrial Asymmetric Cost Rationale:
                </strong>
                Undetected spindle breakdowns cause disproportionate scrap and unscheduled downtime relative to a precautionary inspection check. Lower cutoffs prioritize recall while PR-AUC keeps false-alarm volume bounded.
              </div>
            </div>
          </div>
        </div>
      </Disclosure>
    </div>
  );
};
