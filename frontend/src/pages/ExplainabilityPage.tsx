import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Disclosure } from '../components/ui/Disclosure';
import { FeatureImportanceChart } from '../components/charts/FeatureImportanceChart';
import { pulseApi } from '../services/api/pulseApi';
import { mockFleetMachines } from '../services/mock/mockData';
import { MockPredictionService } from '../services/mock/mockService';
import { ExplainabilityResponse } from '../types/api';
import { Sparkles, HelpCircle } from 'lucide-react';
import { cn } from '../utils/cn';

export const ExplainabilityPage: React.FC = () => {
  const [data, setData] = useState<ExplainabilityResponse | null>(null);
  const [selectedAssetId, setSelectedAssetId] = useState<string>(mockFleetMachines[0].id);

  useEffect(() => {
    let isMounted = true;
    async function fetchExplainability() {
      try {
        const res = await pulseApi.getExplainability();
        if (isMounted) setData(res.data);
      } catch {
        // fallback handled inside pulseApi
      }
    }
    fetchExplainability();
    return () => {
      isMounted = false;
    };
  }, []);

  const selectedAsset = useMemo(
    () => mockFleetMachines.find((m) => m.id === selectedAssetId) || mockFleetMachines[0],
    [selectedAssetId]
  );

  const assetPrediction = useMemo(() => {
    return MockPredictionService.predict({
      machine_id: selectedAsset.id,
      machine_type: selectedAsset.type,
      air_temperature: selectedAsset.airTemp,
      process_temperature: selectedAsset.processTemp,
      rotational_speed: selectedAsset.speed,
      torque: selectedAsset.torque,
      tool_wear: selectedAsset.toolWear,
    });
  }, [selectedAsset]);

  return (
    <div className="space-y-5">
      {/* Global + Asset-Level SHAP Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>
                  <Sparkles className="w-4 h-4 text-[var(--accent-telemetry)]" />
                  Global TreeSHAP Feature Attributions
                </CardTitle>
                <CardDescription>
                  Normalized mean |SHAP| share across 2,000 stratified validation observations
                </CardDescription>
              </div>
              <Badge variant="cyan" size="sm">
                Global Cohort
              </Badge>
            </CardHeader>
            <CardContent>
              {data ? (
                <FeatureImportanceChart data={data.feature_importance} />
              ) : (
                <div className="h-72 flex items-center justify-center text-xs font-mono text-[var(--text-muted)]">
                  Loading SHAP attributions...
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Instance-Level Local Asset Attribution Explorer */}
        <div className="lg:col-span-5">
          <Card className="h-full flex flex-col">
            <CardHeader className="flex-wrap">
              <div>
                <CardTitle>
                  <HelpCircle className="w-4 h-4 text-[var(--accent-telemetry)]" />
                  Asset Instance SHAP Breakdown
                </CardTitle>
                <CardDescription>Local marginal drivers for a specific monitored machine</CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 flex-1">
              <div>
                <label
                  htmlFor="explain-asset-select"
                  className="block text-xs font-mono text-[var(--text-secondary)] mb-1.5 font-medium"
                >
                  Select Monitored Work Cell
                </label>
                <select
                  id="explain-asset-select"
                  name="explainAssetSelect"
                  value={selectedAssetId}
                  onChange={(e) => setSelectedAssetId(e.target.value)}
                  className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded px-3 py-2 text-xs font-mono text-[var(--text-primary)] focus:border-[var(--border-focus)]"
                >
                  {mockFleetMachines.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.id} · {m.name} ({m.primaryRisk})
                    </option>
                  ))}
                </select>
              </div>

              <div className="p-3 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-xs font-mono flex items-center justify-between">
                <div>
                  <span className="text-[var(--text-muted)] block text-[10px]">LOCAL OUTCOME</span>
                  <span className="font-bold text-[var(--text-primary)]">{assetPrediction.primary_failure_mode}</span>
                </div>
                <span className="font-bold text-sm text-[var(--accent-telemetry-fg)] tabular-nums">
                  {(assetPrediction.failure_probability * 100).toFixed(1)}%
                </span>
              </div>

              <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded">
                {(assetPrediction.feature_contributions || []).map((fc, idx) => {
                  const isPos = fc.contribution > 0;
                  return (
                    <div key={idx} className="p-2.5 text-xs flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-medium text-[var(--text-primary)] truncate">{fc.feature}</div>
                        <div className="text-[11px] font-mono text-[var(--text-muted)] truncate">{fc.description}</div>
                      </div>
                      <span
                        className={cn(
                          'font-mono font-bold tabular-nums flex-shrink-0',
                          isPos ? 'text-[var(--status-critical)]' : 'text-[var(--status-nominal)]'
                        )}
                      >
                        {isPos ? `+${(fc.contribution * 100).toFixed(1)}%` : `${(fc.contribution * 100).toFixed(1)}%`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Subtle Progressive Disclosure: SHAP Mathematics, Caveat & Failure Driver Equations */}
      <Disclosure
        title="SHAP Methodology & Physical Failure Driver Equations"
        summary="f(x) = E[f(x)] + Σ φᵢ(x) · TWF, HDF, PWF, OSF, RNF rules"
      >
        <div className="divide-y divide-[var(--border-subtle)]">
          <div className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[var(--text-secondary)] bg-[var(--bg-elevated)]">
            <span>
              <strong className="text-[var(--text-primary)]">Methodology Note (Lundberg et al.):</strong> TreeSHAP
              values reflect additive log-odds feature attribution ({' '}
              <code className="font-mono">f(x) = E[f(x)] + Σ φᵢ(x)</code>) rather than mechanical causation.
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[var(--border-subtle)]">
            <div className="p-4 space-y-2 border-b border-[var(--border-subtle)]">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-[var(--text-primary)]">Tool Wear Failure (TWF)</h4>
                <Badge variant="rose" size="sm">TWF</Badge>
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Abrasive cutting-edge wear accumulates continuously. Exceeding the 200–240 minute replacement envelope risks micro-chipping or sudden tool snap.
              </p>
              <div className="font-mono text-[11px] text-[var(--text-muted)]">Rule: Wear ≥ 200 min</div>
            </div>

            <div className="p-4 space-y-2 border-b border-[var(--border-subtle)]">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-[var(--text-primary)]">Heat Dissipation (HDF)</h4>
                <Badge variant="amber" size="sm">HDF</Badge>
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Insufficient convective cooling when process-to-ambient differential drops below 8.6 K while spindle velocity is below 1,380 rpm.
              </p>
              <div className="font-mono text-[11px] text-[var(--text-muted)]">Rule: ΔT &lt; 8.6 K ∧ ω &lt; 1,380 rpm</div>
            </div>

            <div className="p-4 space-y-2 border-b border-[var(--border-subtle)]">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-[var(--text-primary)]">Power Failure (PWF)</h4>
                <Badge variant="cyan" size="sm">PWF</Badge>
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Mechanical shaft power is P = (2π · ω / 60) · τ. Triggers below 3,500 W (underload stall) or above 9,000 W (drive overload).
              </p>
              <div className="font-mono text-[11px] text-[var(--text-muted)]">Safe Band: 3,500 W – 9,000 W</div>
            </div>

            <div className="p-4 space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-[var(--text-primary)]">Overstrain Failure (OSF)</h4>
                <Badge variant="amber" size="sm">OSF</Badge>
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Mechanical fatigue product of tool wear and load torque exceeding structural limits: L &gt; 11,000, M &gt; 12,000, H &gt; 13,000 min·Nm.
              </p>
              <div className="font-mono text-[11px] text-[var(--text-muted)]">Rule: W_tool · τ &gt; Variant Limit</div>
            </div>

            <div className="p-4 space-y-2 md:col-span-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-[var(--text-primary)]">Random Failure (RNF)</h4>
                <Badge variant="slate" size="sm">RNF</Badge>
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Stochastic baseline anomalies (0.1% incidence) caused by material inclusions or external electrical transients uncorrelated with telemetry bounds.
              </p>
              <div className="font-mono text-[11px] text-[var(--text-muted)]">Baseline Incidence: ~0.1%</div>
            </div>
          </div>
        </div>
      </Disclosure>
    </div>
  );
};
