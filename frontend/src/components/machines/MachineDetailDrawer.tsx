import React from 'react';
import { Drawer } from '../ui/Drawer';
import { RiskBadge, MachineStatusBadge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { Progress } from '../ui/Progress';
import { SpindleSchematicSvg } from './SpindleSchematicSvg';
import { formatTemperature } from '../../utils/formatters';
import { useApp } from '../../context/AppContext';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, Cpu } from 'lucide-react';

export const MachineDetailDrawer: React.FC = () => {
  const { selectedMachine, setSelectedMachine } = useApp();
  const navigate = useNavigate();

  if (!selectedMachine) return null;

  const tempDiff = selectedMachine.processTemp - selectedMachine.airTemp;
  const powerKw = ((selectedMachine.speed * 2 * Math.PI) / 60) * (selectedMachine.torque / 1000);
  const overstrainScore = selectedMachine.toolWear * selectedMachine.torque;

  const handleDiagnose = () => {
    const m = selectedMachine;
    setSelectedMachine(null);
    navigate(
      `/predict?type=${m.type}&air=${m.airTemp}&proc=${m.processTemp}&speed=${m.speed}&torque=${m.torque}&wear=${m.toolWear}&id=${m.id}`
    );
  };

  return (
    <Drawer
      isOpen={Boolean(selectedMachine)}
      onClose={() => setSelectedMachine(null)}
      title={selectedMachine.name}
      subtitle={`ID: ${selectedMachine.id} · Variant: ${selectedMachine.type}-Series · ${selectedMachine.location}`}
      width="lg"
      footer={
        <>
          <Button variant="secondary" size="sm" onClick={() => setSelectedMachine(null)}>
            Close
          </Button>
          <Button variant="primary" size="sm" leftIcon={<Cpu className="w-4 h-4" />} onClick={handleDiagnose}>
            Load In Diagnostics Sandbox
          </Button>
        </>
      }
    >
      {/* Top Status & Risk Overview */}
      <div className="grid grid-cols-2 gap-3 p-4 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
        <div>
          <span className="text-[10px] font-mono uppercase text-[var(--text-muted)]">Operational State</span>
          <div className="mt-1">
            <MachineStatusBadge status={selectedMachine.status} />
          </div>
        </div>
        <div>
          <span className="text-[10px] font-mono uppercase text-[var(--text-muted)]">Failure Risk Assessment</span>
          <div className="mt-1 flex items-center gap-2">
            <RiskBadge
              level={
                selectedMachine.riskScore >= 0.7
                  ? 'CRITICAL'
                  : selectedMachine.riskScore >= 0.42
                  ? 'HIGH'
                  : selectedMachine.riskScore >= 0.2
                  ? 'MEDIUM'
                  : 'LOW'
              }
            />
            <span className="font-mono text-xs font-semibold text-[var(--text-primary)] tabular-nums">
              {(selectedMachine.riskScore * 100).toFixed(1)}%
            </span>
          </div>
        </div>
      </div>

      {/* Primary Risk Warning if elevated */}
      {selectedMachine.riskScore >= 0.42 && (
        <div className="p-3.5 rounded bg-[var(--status-critical-bg)] border border-[var(--status-critical-border)] flex items-start gap-3 text-xs text-[var(--status-critical-fg)]">
          <ShieldAlert className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold block mb-0.5">Elevated Failure Likelihood</span>
            <span>
              Telemetry indicates probable <strong>{selectedMachine.primaryRisk}</strong>. Review spindle parameters and thermal dissipation metrics below.
            </span>
          </div>
        </div>
      )}

      {/* Visual Subsystem Schematic */}
      <SpindleSchematicSvg
        machineId={selectedMachine.id}
        speed={selectedMachine.speed}
        torque={selectedMachine.torque}
        airTemp={selectedMachine.airTemp}
        processTemp={selectedMachine.processTemp}
        toolWear={selectedMachine.toolWear}
      />

      {/* Sensor Metrics Breakdown */}
      <div className="space-y-3">
        <h4 className="text-xs font-mono uppercase tracking-wider text-[var(--text-muted)] font-semibold">
          Active Telemetry Parameters
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] mb-1">
              <span>Air Temperature</span>
              <span className="font-mono text-[var(--text-primary)] font-semibold tabular-nums">
                {selectedMachine.airTemp.toFixed(1)} K
              </span>
            </div>
            <div className="text-[11px] font-mono text-[var(--text-muted)]">
              {formatTemperature(selectedMachine.airTemp, true)}
            </div>
          </div>

          <div className="p-3 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] mb-1">
              <span>Process Temperature</span>
              <span className="font-mono text-[var(--text-primary)] font-semibold tabular-nums">
                {selectedMachine.processTemp.toFixed(1)} K
              </span>
            </div>
            <div className="text-[11px] font-mono text-[var(--text-muted)]">
              Thermal Delta:{' '}
              <span className={tempDiff < 8.6 ? 'text-[var(--status-critical)] font-semibold' : 'text-[var(--text-primary)]'}>
                {tempDiff.toFixed(1)} K
              </span>{' '}
              (min safe 8.6 K)
            </div>
          </div>

          <div className="p-3 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] mb-1">
              <span>Rotational Speed</span>
              <span className="font-mono text-[var(--text-primary)] font-semibold tabular-nums">
                {selectedMachine.speed} rpm
              </span>
            </div>
            <div className="text-[11px] font-mono text-[var(--text-muted)]">Safe range: 1,380 - 2,800 rpm</div>
          </div>

          <div className="p-3 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)] mb-1">
              <span>Load Torque</span>
              <span className="font-mono text-[var(--text-primary)] font-semibold tabular-nums">
                {selectedMachine.torque.toFixed(1)} Nm
              </span>
            </div>
            <div className="text-[11px] font-mono text-[var(--text-muted)]">Calculated Power: {powerKw.toFixed(2)} kW</div>
          </div>
        </div>

        {/* Tool Wear Meter */}
        <div className="p-3.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[var(--text-secondary)] font-medium">Cumulative Tool Wear</span>
            <span className="font-mono text-xs font-semibold text-[var(--text-primary)] tabular-nums">
              {selectedMachine.toolWear} / 240 min
            </span>
          </div>
          <Progress
            value={selectedMachine.toolWear}
            max={240}
            threshold={200}
            variant={selectedMachine.toolWear >= 200 ? 'rose' : selectedMachine.toolWear >= 160 ? 'amber' : 'cyan'}
            size="md"
          />
          <div className="flex justify-between text-[10px] font-mono text-[var(--text-muted)]">
            <span>Fresh Blade (0 min)</span>
            <span className="text-[var(--status-warning-fg)]">Warning (160 min)</span>
            <span className="text-[var(--status-critical-fg)]">Critical Limit (200+ min)</span>
          </div>
        </div>
      </div>

      {/* Operational Metadata */}
      <div className="border-t border-[var(--border-subtle)] pt-4 space-y-2 text-xs">
        <div className="flex justify-between py-1 border-b border-[var(--border-subtle)]">
          <span className="text-[var(--text-muted)]">Total Operational Hours</span>
          <span className="font-mono text-[var(--text-primary)] tabular-nums">{selectedMachine.hoursOnline} hrs</span>
        </div>
        <div className="flex justify-between py-1 border-b border-[var(--border-subtle)]">
          <span className="text-[var(--text-muted)]">Last Maintenance Inspection</span>
          <span className="font-mono text-[var(--text-primary)]">{selectedMachine.lastInspection}</span>
        </div>
        <div className="flex justify-between py-1">
          <span className="text-[var(--text-muted)]">Tool Wear x Torque Stress Product</span>
          <span className="font-mono text-[var(--text-primary)] tabular-nums">
            {overstrainScore.toLocaleString()} min·Nm
          </span>
        </div>
      </div>
    </Drawer>
  );
};
