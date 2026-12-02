import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Tabs } from '../components/ui/Tabs';
import { Disclosure } from '../components/ui/Disclosure';
import { BookOpen, Binary, Scale, GitBranch, Info } from 'lucide-react';

export const AboutPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'physics' | 'evaluation' | 'architecture'>('physics');

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      {/* Platform Overview & Pipeline Architecture Diagram */}
      <Card>
        <CardHeader className="flex-wrap">
          <div>
            <CardTitle>
              <BookOpen className="w-4 h-4 text-[var(--accent-telemetry)]" />
              PULSE: Industrial Intelligence &amp; Predictive Maintenance Platform
            </CardTitle>
            <CardDescription>
              System architecture, thermodynamic failure boundaries, evaluation methodology, and citations
            </CardDescription>
          </div>
          <Badge variant="cyan" size="sm">
            AI4I 2020 BENCHMARK SPECIFICATION
          </Badge>
        </CardHeader>

        <CardContent className="space-y-4 text-xs text-[var(--text-secondary)] leading-relaxed">
          <p>
            <strong className="text-[var(--text-primary)]">PULSE</strong> is an explainable predictive maintenance
            workbench built for industrial CNC milling cells. It integrates deterministic mechanical and thermal
            operating bounds with calibrated gradient-boosted classification and TreeSHAP local attributions.
          </p>

          {/* Purposeful System Pipeline Architecture SVG (Progressive Disclosure) */}
          <Disclosure
            title="Pipeline Architecture Diagram"
            summary="5-stage telemetry-to-triage dataflow"
          >
            <div className="p-3 bg-[var(--bg-elevated)] overflow-x-auto">
              <svg
                viewBox="0 0 760 88"
                className="w-full min-w-[560px] h-20"
                role="img"
                aria-label="PULSE pipeline from sensor telemetry through physics derivation, calibrated ML classifier, TreeSHAP explanation, and operator triage"
              >
                <line x1="138" y1="44" x2="178" y2="44" stroke="var(--border-strong)" strokeWidth="1.5" />
                <line x1="318" y1="44" x2="358" y2="44" stroke="var(--border-strong)" strokeWidth="1.5" />
                <line x1="498" y1="44" x2="538" y2="44" stroke="var(--border-strong)" strokeWidth="1.5" />
                <line x1="648" y1="44" x2="668" y2="44" stroke="var(--border-strong)" strokeWidth="1.5" />

                <rect x="8" y="14" width="130" height="60" rx="4" fill="var(--bg-surface)" stroke="var(--border-strong)" />
                <text x="18" y="34" fill="var(--text-primary)" fontSize="10.5" fontWeight="700" fontFamily="monospace">1. Telemetry</text>
                <text x="18" y="52" fill="var(--text-muted)" fontSize="9.5" fontFamily="monospace">T, ω, τ, Wear</text>

                <rect x="178" y="14" width="140" height="60" rx="4" fill="var(--bg-surface)" stroke="var(--border-strong)" />
                <text x="188" y="34" fill="var(--text-primary)" fontSize="10.5" fontWeight="700" fontFamily="monospace">2. Physics Layer</text>
                <text x="188" y="52" fill="var(--text-muted)" fontSize="9.5" fontFamily="monospace">ΔT, Power, OSF</text>

                <rect x="358" y="14" width="140" height="60" rx="4" fill="var(--bg-surface)" stroke="var(--accent-telemetry)" />
                <text x="368" y="34" fill="var(--accent-telemetry-fg)" fontSize="10.5" fontWeight="700" fontFamily="monospace">3. Calibrated ML</text>
                <text x="368" y="52" fill="var(--text-muted)" fontSize="9.5" fontFamily="monospace">GBDT · Cutoff τ</text>

                <rect x="538" y="14" width="110" height="60" rx="4" fill="var(--bg-surface)" stroke="var(--border-strong)" />
                <text x="548" y="34" fill="var(--text-primary)" fontSize="10.5" fontWeight="700" fontFamily="monospace">4. TreeSHAP</text>
                <text x="548" y="52" fill="var(--text-muted)" fontSize="9.5" fontFamily="monospace">φᵢ Attributions</text>

                <rect x="668" y="14" width="84" height="60" rx="4" fill="var(--bg-surface)" stroke="var(--status-warning)" />
                <text x="676" y="34" fill="var(--text-primary)" fontSize="10.5" fontWeight="700" fontFamily="monospace">5. Triage</text>
                <text x="676" y="52" fill="var(--text-muted)" fontSize="9.5" fontFamily="monospace">Alerts / WO</text>
              </svg>
            </div>
          </Disclosure>
        </CardContent>
      </Card>

      {/* Structured Documentation Tabs */}
      <Card>
        <Tabs
          activeTab={activeTab}
          onChange={(id) => setActiveTab(id as 'physics' | 'evaluation' | 'architecture')}
          tabs={[
            { id: 'physics', label: 'Physics Formulations', icon: <Binary className="w-3.5 h-3.5" /> },
            { id: 'evaluation', label: 'Class Imbalance & Calibration', icon: <Scale className="w-3.5 h-3.5" /> },
            { id: 'architecture', label: 'System Scope & Citations', icon: <GitBranch className="w-3.5 h-3.5" /> },
          ]}
        />

        <CardContent className="space-y-4 text-xs text-[var(--text-secondary)] leading-relaxed">
          {activeTab === 'physics' && (
            <div className="space-y-4">
              <p>
                The AI4I 2020 dataset captures 10,000 continuous machining cycles governed by exact thermodynamic and mechanical boundary conditions:
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-3.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-mono text-[11px] space-y-1.5">
                  <span className="text-[var(--accent-telemetry-fg)] font-bold block">1. Spindle Power (PWF)</span>
                  <div className="text-[var(--text-primary)] font-semibold">P = (2π · ω / 60) · τ</div>
                  <div className="text-[var(--text-muted)] text-[11px]">
                    Triggers when calculated power drops below 3,500 W (stall) or exceeds 9,000 W (overload).
                  </div>
                </div>
                <div className="p-3.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-mono text-[11px] space-y-1.5">
                  <span className="text-[var(--status-warning-fg)] font-bold block">2. Heat Dissipation (HDF)</span>
                  <div className="text-[var(--text-primary)] font-semibold">ΔT = T_proc - T_air &lt; 8.6 K</div>
                  <div className="text-[var(--text-muted)] text-[11px]">
                    Triggers when ΔT &lt; 8.6 K coincides with low rotational speed (ω &lt; 1,380 rpm).
                  </div>
                </div>
                <div className="p-3.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] font-mono text-[11px] space-y-1.5">
                  <span className="text-[var(--status-critical-fg)] font-bold block">3. Overstrain (OSF)</span>
                  <div className="text-[var(--text-primary)] font-semibold">Stress = W_tool · τ</div>
                  <div className="text-[var(--text-muted)] text-[11px]">
                    Variant shear limits: L &gt; 11,000, M &gt; 12,000, H &gt; 13,000 min·Nm.
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'evaluation' && (
            <div className="space-y-3">
              <p>
                Only <strong className="text-[var(--text-primary)]">339 of 10,000 observations (3.39%)</strong> represent
                machine failures. Naive majority-class prediction reaches 96.61% raw accuracy while missing every breakdown.
              </p>
              <ul className="list-disc pl-5 space-y-1.5">
                <li>
                  <strong className="text-[var(--text-primary)]">Precision-Recall AUC (PR-AUC 89.2%):</strong> Directly
                  evaluates positive-class catch quality under severe class imbalance.
                </li>
                <li>
                  <strong className="text-[var(--text-primary)]">Recall / Sensitivity:</strong> Prioritizes early fault
                  interception before catastrophic tool fracture or stator burnout.
                </li>
                <li>
                  <strong className="text-[var(--text-primary)]">Calibrated Operating Threshold (τ):</strong> Separates
                  decision boundary tuning cleanly from model scoring to match plant inspection economics.
                </li>
              </ul>
            </div>
          )}

          {activeTab === 'architecture' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2">
                  <span className="font-mono text-[var(--accent-telemetry-fg)] font-semibold block text-xs">
                    Part A · ML Research &amp; FastAPI Backend
                  </span>
                  <ul className="list-disc pl-4 space-y-1 text-[var(--text-muted)] text-[11px]">
                    <li>Stratified K-fold evaluation &amp; serialized model artifacts (.joblib)</li>
                    <li>FastAPI inference endpoints (`/api/predict`, `/api/predict/batch`)</li>
                    <li>Physics rule attribution engine &amp; model comparison artifacts</li>
                  </ul>
                </div>

                <div className="p-4 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2">
                  <span className="font-mono text-[var(--status-nominal-fg)] font-semibold block text-xs">
                    Part B · Industrial Reliability Workbench
                  </span>
                  <ul className="list-disc pl-4 space-y-1 text-[var(--text-muted)] text-[11px]">
                    <li>Dual-theme Plant Light / Control Dark semantic token architecture</li>
                    <li>Master-detail Command Center with synchronized multi-track telemetry</li>
                    <li>Hybrid slider + numeric sandbox, persistent triage alerts &amp; CSV pipeline</li>
                  </ul>
                </div>
              </div>

              <div className="p-4 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-1.5 font-mono text-[11px] text-[var(--text-muted)]">
                <div className="flex items-center gap-1.5 text-[var(--text-primary)] font-semibold mb-1">
                  <Info className="w-3.5 h-3.5" /> Academic References
                </div>
                <div>
                  1. Matzka, S. (2020). <em>Explainable Artificial Intelligence for Predictive Maintenance Applications</em>. AI4I 2020, pp. 69–74.
                </div>
                <div>
                  2. Lundberg, S. M., &amp; Lee, S. I. (2017). <em>A Unified Approach to Interpreting Model Predictions</em>. NeurIPS 30.
                </div>
                <div>3. UCI Machine Learning Repository: AI4I 2020 Dataset. DOI: 10.24432/C5HS5C.</div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
