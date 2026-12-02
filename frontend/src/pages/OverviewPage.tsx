import React, { useState, useEffect } from 'react';
import { cn } from '../utils/cn';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge, RiskBadge } from '../components/ui/Badge';
import { Disclosure } from '../components/ui/Disclosure';
import { SensorTrendChart } from '../components/charts/SensorTrendChart';
import { FailureDistributionChart } from '../components/charts/FailureDistributionChart';
import { SpindleSchematicSvg } from '../components/machines/SpindleSchematicSvg';
import { useApp } from '../context/AppContext';
import { pulseApi } from '../services/api/pulseApi';
import { mockTelemetryStream, mockFleetMachines, FleetMachineRecord } from '../services/mock/mockData';
import { FailureType } from '../types/api';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  ShieldCheck,
  Zap,
  Info,
  ClipboardCheck,
  Eye,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

function mapRiskToFailureType(primaryRisk: string): FailureType {
  if (primaryRisk.includes('Heat')) return 'Heat Dissipation Failure (HDF)';
  if (primaryRisk.includes('Tool')) return 'Tool Wear Failure (TWF)';
  if (primaryRisk.includes('Power')) return 'Power Failure (PWF)';
  if (primaryRisk.includes('Overstrain')) return 'Overstrain Failure (OSF)';
  return 'No Failure';
}

export const OverviewPage: React.FC = () => {
  const { isDemoMode, setSelectedMachine, alerts, acknowledgeAlert, dispatchWorkOrder } = useApp();
  const navigate = useNavigate();
  const [analytics, setAnalytics] = useState<any>(null);
  const [modelInfo, setModelInfo] = useState<any>(null);
  const [dispatchedWoMap, setDispatchedWoMap] = useState<Record<string, string>>({});

  const rankedMachines = [...mockFleetMachines].sort((a, b) => b.riskScore - a.riskScore);
  const [activeMachine, setActiveMachine] = useState<FleetMachineRecord>(
    rankedMachines[0] || mockFleetMachines[0]
  );

  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      try {
        const [aRes, mRes] = await Promise.all([
          pulseApi.getAnalyticsOverview(),
          pulseApi.getModelInfo(),
        ]);
        if (isMounted) {
          setAnalytics(aRes.data);
          setModelInfo(mRes.data);
        }
      } catch {
        // Fallback already handled in pulseApi
      }
    }
    loadData();
    return () => {
      isMounted = false;
    };
  }, []);

  const totalMachines = mockFleetMachines.length;
  const operationalCount = mockFleetMachines.filter((m) => m.status === 'OPERATIONAL').length;
  const atRiskCount = mockFleetMachines.filter((m) => m.riskScore >= 0.42).length;
  const criticalCount = mockFleetMachines.filter((m) => m.status === 'CRITICAL').length;
  const activeAlerts = alerts.filter((a) => a.status === 'ACTIVE').slice(0, 4);

  const activeTempDelta = parseFloat((activeMachine.processTemp - activeMachine.airTemp).toFixed(1));
  const activePowerW = Math.round(((activeMachine.speed * 2 * Math.PI) / 60) * activeMachine.torque);

  const handleLaunchDiagnostics = (m: FleetMachineRecord) => {
    navigate(
      `/predict?type=${m.type}&air=${m.airTemp}&proc=${m.processTemp}&speed=${m.speed}&torque=${m.torque}&wear=${m.toolWear}&id=${m.id}`
    );
  };

  const handleDispatchForActive = () => {
    const failureMode = mapRiskToFailureType(activeMachine.primaryRisk);
    const { workOrderId } = dispatchWorkOrder({
      machineId: activeMachine.id,
      riskScore: activeMachine.riskScore,
      failureMode,
      message: `${activeMachine.primaryRisk} detected on ${activeMachine.name} (ΔT=${activeTempDelta}K, Power=${activePowerW}W, Wear=${activeMachine.toolWear}min).`,
      suggestedAction: `Inspect ${activeMachine.name} (${activeMachine.location}) per ${failureMode} protocol.`,
    });
    setDispatchedWoMap((prev) => ({ ...prev, [activeMachine.id]: workOrderId }));
  };

  const existingActiveWo = dispatchedWoMap[activeMachine.id];

  return (
    <div className="space-y-5">
      {/* Simulation Notice Strip */}
      {isDemoMode && (
        <div className="px-3.5 py-2 rounded bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)] flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--status-warning-fg)]">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 flex-shrink-0" />
            <span className="font-mono text-[11px]">
              <strong>BENCHMARK REPLAY ACTIVE:</strong> Deterministic replay grounded in AI4I 2020 milling corpus.
            </span>
          </div>
          <Badge variant="amber" size="sm">
            OFFLINE SIMULATION
          </Badge>
        </div>
      )}

      {/* 1. COMPACT ISA-101 OPERATIONAL POSTURE RIBBON (Single unified masthead, no 4-card stack) */}
      <section
        aria-label="Plant operational posture summary"
        className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded"
      >
        <div className="px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-start sm:items-center gap-2.5">
            <span
              className="w-2.5 h-2.5 rounded-full bg-[var(--status-critical)] flex-shrink-0 mt-1 sm:mt-0"
              aria-hidden="true"
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-mono uppercase tracking-wider text-[var(--text-primary)] font-bold">
                  Plant Operational Posture: {criticalCount} Critical Trip Risk
                </span>
                <Badge variant="rose" size="sm">
                  Shift Day-1
                </Badge>
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                MCH-L-1044 breached safe thermal dissipation envelope (ΔT &lt; 8.6 K). Immediate triage advised.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-1 w-full sm:w-72 flex-shrink-0">
            <div className="flex items-center justify-between text-[10px] font-mono tabular-nums">
              <span className="text-[var(--status-nominal-fg)] font-semibold">{operationalCount} Nominal (37.5%)</span>
              <span className="text-[var(--status-warning-fg)] font-semibold">4 Advisory (50.0%)</span>
              <span className="text-[var(--status-critical-fg)] font-bold">{criticalCount} Critical</span>
            </div>
            <div className="w-full h-1.5 rounded-[2px] bg-[var(--bg-subtle)] flex overflow-hidden">
              <div className="bg-[var(--status-nominal)] h-full" style={{ width: '37.5%' }} />
              <div className="bg-[var(--status-warning)] h-full" style={{ width: '50.0%' }} />
              <div className="bg-[var(--status-critical)] h-full" style={{ width: '12.5%' }} />
            </div>
          </div>
        </div>

        {/* Inline Operational Telemetry Summary Ribbon */}
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)] text-xs font-mono tabular-nums bg-[var(--bg-elevated)]">
          <div className="px-3.5 py-2.5 flex flex-col items-start gap-0.5 xl:flex-row xl:items-center xl:justify-between">
            <span className="text-[11px] text-[var(--text-muted)]">Monitored Fleet</span>
            <span className="font-bold text-[var(--text-primary)]">{totalMachines} Units · 100% online</span>
          </div>
          <div className="px-3.5 py-2.5 flex flex-col items-start gap-0.5 xl:flex-row xl:items-center xl:justify-between">
            <span className="text-[11px] text-[var(--status-critical-fg)] font-semibold">Critical Risk Machines</span>
            <span className="font-bold text-[var(--status-critical-fg)]">{criticalCount} Flagged (&lt; 2h)</span>
          </div>
          <div className="px-3.5 py-2.5 flex flex-col items-start gap-0.5 xl:flex-row xl:items-center xl:justify-between">
            <span className="text-[11px] text-[var(--status-warning-fg)] font-semibold">High Probability Risks</span>
            <span className="font-bold text-[var(--status-warning-fg)]">{atRiskCount} Machines</span>
          </div>
          <div className="px-3.5 py-2.5 flex flex-col items-start gap-0.5 xl:flex-row xl:items-center xl:justify-between">
            <span className="text-[11px] text-[var(--text-muted)]">Production Model</span>
            <span className="font-semibold text-[var(--text-primary)]">
              {modelInfo ? modelInfo.version : 'v1.2.0'} · Calibrated
            </span>
          </div>
        </div>
      </section>

      {/* 2. MASTER-DETAIL RELIABILITY WORKBENCH */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left (5 cols): Risk Priority Watchlist */}
        <Card className="lg:col-span-5 flex flex-col">
          <CardHeader>
            <div>
              <CardTitle>
                <AlertTriangle className="w-4 h-4 text-[var(--status-critical)]" />
                Risk Priority Watchlist
              </CardTitle>
              <CardDescription>Select a work cell to inspect envelopes & telemetry trends</CardDescription>
            </div>
            <Link to="/fleet">
              <Button variant="ghost" size="sm" rightIcon={<ArrowUpRight className="w-3.5 h-3.5" />}>
                All Fleet
              </Button>
            </Link>
          </CardHeader>

          <CardContent className="space-y-1.5 p-3 flex-1 overflow-y-auto">
            {rankedMachines.map((m) => {
              const isSelected = activeMachine.id === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActiveMachine(m)}
                  aria-pressed={isSelected}
                  className={cn(
                    'w-full text-left p-2.5 rounded border transition-colors flex items-center justify-between gap-2',
                    isSelected
                      ? 'bg-[var(--accent-telemetry-bg)] border-l-[3px] border-l-[var(--accent-telemetry)] border-[var(--accent-telemetry-border)]'
                      : m.riskScore >= 0.7
                      ? 'bg-[var(--status-critical-bg)] border-[var(--status-critical-border)] hover:opacity-95'
                      : m.riskScore >= 0.42
                      ? 'bg-[var(--status-warning-bg)] border-[var(--status-warning-border)] hover:opacity-95'
                      : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:bg-[var(--bg-card-hover)]'
                  )}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={cn(
                          'font-mono text-xs font-bold',
                          isSelected ? 'text-[var(--accent-telemetry-fg)]' : 'text-[var(--text-primary)]'
                        )}
                      >
                        {m.id}
                      </span>
                      <span className="text-[10px] font-mono text-[var(--text-muted)] border border-[var(--border-subtle)] px-1 rounded-[2px]">
                        {m.type}-Series
                      </span>
                      {m.riskScore >= 0.7 && (
                        <Badge variant="rose" size="sm">
                          &lt; 2h Cutoff
                        </Badge>
                      )}
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] truncate">
                      {m.name} · {m.primaryRisk}
                    </div>
                  </div>

                  <div className="text-right flex-shrink-0 flex flex-col items-end gap-1">
                    <span className="font-mono text-xs font-bold text-[var(--text-primary)] tabular-nums">
                      {(m.riskScore * 100).toFixed(0)}%
                    </span>
                    <RiskBadge
                      level={
                        m.riskScore >= 0.7
                          ? 'CRITICAL'
                          : m.riskScore >= 0.42
                          ? 'HIGH'
                          : m.riskScore >= 0.2
                          ? 'MEDIUM'
                          : 'LOW'
                      }
                      size="sm"
                    />
                  </div>
                </button>
              );
            })}
          </CardContent>
        </Card>

        {/* Right (7 cols): Active Asset Diagnostic Inspector */}
        <Card className="lg:col-span-7 flex flex-col justify-between">
          <CardHeader className="flex-wrap">
            <div className="min-w-0">
              <CardTitle>
                <Activity className="w-4 h-4 text-[var(--accent-telemetry)] flex-shrink-0" />
                Live Asset Diagnostic Inspector: {activeMachine.id}
              </CardTitle>
              <CardDescription>
                {activeMachine.name} · {activeMachine.location} · Primary Driver: {activeMachine.primaryRisk}
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Eye className="w-3.5 h-3.5" />}
                onClick={() => setSelectedMachine(activeMachine)}
              >
                Full Dossier
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => handleLaunchDiagnostics(activeMachine)}
                rightIcon={<ArrowUpRight className="w-3.5 h-3.5" />}
              >
                Launch Diagnostics
              </Button>
            </div>
          </CardHeader>

          <CardContent className="space-y-4 p-4">
            {/* Key Sensor Readouts */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono tabular-nums">
              <div className="p-2.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                <span className="text-[10px] text-[var(--text-muted)] block">Thermal Delta (ΔT)</span>
                <span
                  className={cn(
                    'font-bold text-sm block mt-0.5',
                    activeTempDelta < 8.6 ? 'text-[var(--status-critical)]' : 'text-[var(--text-primary)]'
                  )}
                >
                  {activeTempDelta} K
                </span>
              </div>

              <div className="p-2.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                <span className="text-[10px] text-[var(--text-muted)] block">Spindle Power</span>
                <span
                  className={cn(
                    'font-bold text-sm block mt-0.5',
                    activePowerW > 0 && (activePowerW > 9000 || activePowerW < 3500)
                      ? 'text-[var(--status-critical)]'
                      : 'text-[var(--text-primary)]'
                  )}
                >
                  {activePowerW.toLocaleString()} W
                </span>
              </div>

              <div className="p-2.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                <span className="text-[10px] text-[var(--text-muted)] block">Load Torque</span>
                <span
                  className={cn(
                    'font-bold text-sm block mt-0.5',
                    activeMachine.torque > 65 ? 'text-[var(--status-critical)]' : 'text-[var(--text-primary)]'
                  )}
                >
                  {activeMachine.torque.toFixed(1)} Nm
                </span>
              </div>

              <div className="p-2.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                <span className="text-[10px] text-[var(--text-muted)] block">Tool Wear Time</span>
                <span
                  className={cn(
                    'font-bold text-sm block mt-0.5',
                    activeMachine.toolWear >= 200 ? 'text-[var(--status-critical)]' : 'text-[var(--text-primary)]'
                  )}
                >
                  {activeMachine.toolWear} min
                </span>
              </div>
            </div>

            {/* Synchronized 3-Track Multi-Axis Telemetry Stream */}
            <div>
              <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)] mb-2">
                <span className="font-semibold text-[var(--text-secondary)]">
                  Telemetry Stream (24-Hour Cell Trend)
                </span>
                <span>Synced Crosshair</span>
              </div>
              <SensorTrendChart data={mockTelemetryStream} metricKey="all" />
            </div>

            {/* Subtle Progressive Disclosure: Subsystem Schematic & Physical Envelopes */}
            <Disclosure
              title="Inspect Subsystem Schematic & Engineering Limits"
              summary="Drive · Cooling · Tool Bounds"
            >
              <div className="p-3 space-y-2.5">
                <SpindleSchematicSvg
                  machineId={activeMachine.id}
                  speed={activeMachine.speed}
                  torque={activeMachine.torque}
                  airTemp={activeMachine.airTemp}
                  processTemp={activeMachine.processTemp}
                  toolWear={activeMachine.toolWear}
                />
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px] font-mono text-[var(--text-muted)]">
                  <div>Thermal Floor: ≥ 8.6 K</div>
                  <div>Power Safe: 3.5k–9.0k W</div>
                  <div>Overload Torque: &gt; 65 Nm</div>
                  <div>Tool Replacement: 200 min</div>
                </div>
              </div>
            </Disclosure>

            {/* Direct Work Order Action Bar */}
            <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="text-[var(--text-secondary)]">
                <span className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)] mr-1.5">
                  Action Loop:
                </span>
                {existingActiveWo ? (
                  <span className="font-mono text-[var(--status-nominal-fg)] font-semibold">
                    Work Order {existingActiveWo} logged to Maintenance Alerts
                  </span>
                ) : (
                  <span>Issue tracked maintenance inspection directly to the Alerts Hub queue.</span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {existingActiveWo ? (
                  <Link to="/alerts">
                    <Button variant="outline" size="sm" leftIcon={<ClipboardCheck className="w-3.5 h-3.5" />}>
                      View {existingActiveWo}
                    </Button>
                  </Link>
                ) : (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleDispatchForActive}
                    leftIcon={<ClipboardCheck className="w-3.5 h-3.5" />}
                  >
                    Dispatch Work Order
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* 3. FAILURE MODE HISTOGRAM & ACTIVE TRIAGE FEED */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>
                <Zap className="w-4 h-4 text-[var(--accent-telemetry)]" />
                Benchmark Failure Mode Distribution
              </CardTitle>
              <CardDescription>
                Historical failure incidence across AI4I 2020 validation records
              </CardDescription>
            </div>
            <Link to="/explainability">
              <Button variant="ghost" size="sm" rightIcon={<ArrowUpRight className="w-3.5 h-3.5" />}>
                SHAP Attributions
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {analytics?.failure_types_count ? (
              <FailureDistributionChart data={analytics.failure_types_count} />
            ) : (
              <div className="h-64 flex items-center justify-center text-[var(--text-muted)] text-xs font-mono">
                Loading benchmark metrics...
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>
                <ShieldCheck className="w-4 h-4 text-[var(--status-nominal)]" />
                Active Maintenance Triage Feed
              </CardTitle>
              <CardDescription>Unacknowledged anomaly events requiring operator verification</CardDescription>
            </div>
            <Link to="/alerts">
              <Button variant="ghost" size="sm" rightIcon={<ArrowUpRight className="w-3.5 h-3.5" />}>
                Alerts Center
              </Button>
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-[var(--border-subtle)] p-0">
            {activeAlerts.length === 0 ? (
              <div className="p-6 text-center text-xs text-[var(--text-muted)] font-mono">
                No active unacknowledged alerts. All shift events triaged.
              </div>
            ) : (
              activeAlerts.map((alert) => (
                <div key={alert.id} className="p-3.5 flex items-start justify-between gap-3 text-xs">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-[var(--text-primary)]">{alert.machine_id}</span>
                      <Badge
                        variant={
                          alert.severity === 'CRITICAL'
                            ? 'rose'
                            : alert.severity === 'HIGH'
                            ? 'amber'
                            : 'cyan'
                        }
                        size="sm"
                      >
                        {alert.severity}
                      </Badge>
                      <span className="text-[10px] font-mono text-[var(--text-muted)]">{alert.id}</span>
                    </div>
                    <p className="text-[var(--text-secondary)] leading-snug text-xs">{alert.message}</p>
                    <p className="text-[11px] font-mono text-[var(--accent-telemetry-fg)]">
                      Action: {alert.suggested_action}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => acknowledgeAlert(alert.id)}
                    >
                      Ack
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
