import React, { useState, useMemo } from 'react';
import { cn } from '../utils/cn';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge, RiskBadge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { Input } from '../components/ui/Input';
import { useApp } from '../context/AppContext';
import { AlertItem } from '../types/api';
import { formatTimestamp } from '../utils/formatters';
import { mockFleetMachines } from '../services/mock/mockData';
import { Search, Filter, Download, ShieldAlert, Eye } from 'lucide-react';

export const MaintenanceAlertsPage: React.FC = () => {
  const { alerts, acknowledgeAlert, resolveAlert, setSelectedMachine, addToast } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Resolve incident modal state (IEC 62682 handover)
  const [resolvingAlert, setResolvingAlert] = useState<AlertItem | null>(null);
  const [workOrderId, setWorkOrderId] = useState('');
  const [operatorNote, setOperatorNote] = useState('');

  const filteredAlerts = useMemo(() => {
    return alerts.filter((a) => {
      const q = searchTerm.toLowerCase();
      const matchesSearch =
        a.machine_id.toLowerCase().includes(q) ||
        a.message.toLowerCase().includes(q) ||
        a.failure_mode.toLowerCase().includes(q) ||
        (a.work_order_id || '').toLowerCase().includes(q);

      const matchesSeverity = severityFilter === 'ALL' || a.severity === severityFilter;
      const matchesStatus = statusFilter === 'ALL' || a.status === statusFilter;

      return matchesSearch && matchesSeverity && matchesStatus;
    });
  }, [alerts, searchTerm, severityFilter, statusFilter]);

  const handleOpenResolveModal = (alert: AlertItem) => {
    setResolvingAlert(alert);
    setWorkOrderId(alert.work_order_id || `WO-${alert.id.replace('ALT-', '')}`);
    setOperatorNote(alert.resolution_note || 'Verified physical telemetry envelope and executed corrective inspection.');
  };

  const handleConfirmResolve = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvingAlert) return;
    resolveAlert(resolvingAlert.id, {
      workOrderId: workOrderId.trim() || `WO-${resolvingAlert.id.replace('ALT-', '')}`,
      operatorNote: operatorNote.trim(),
    });
    setResolvingAlert(null);
  };

  const handleExportCsv = () => {
    const headers = [
      'Alert_ID',
      'Work_Order_ID',
      'Machine_ID',
      'Severity',
      'Risk_Score',
      'Failure_Mode',
      'Status',
      'Timestamp',
      'Message',
      'Action',
      'Resolution_Note',
    ];
    const rows = filteredAlerts.map((a) => [
      a.id,
      a.work_order_id || '',
      a.machine_id,
      a.severity,
      a.predicted_risk,
      `"${a.failure_mode}"`,
      a.status,
      a.timestamp,
      `"${a.message.replace(/"/g, '""')}"`,
      `"${a.suggested_action.replace(/"/g, '""')}"`,
      `"${(a.resolution_note || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `PULSE_Alerts_Export_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast('Alerts CSV exported successfully', 'success');
  };

  const handleInspect = (machineId: string) => {
    const found = mockFleetMachines.find((m) => m.id === machineId);
    if (found) {
      setSelectedMachine(found);
    } else {
      addToast(`Telemetry for ${machineId} loaded in inspection drawer`, 'info');
      setSelectedMachine({
        id: machineId,
        type: 'M',
        name: `Milling Unit ${machineId}`,
        location: 'Machining Bay 1',
        status: 'WARNING',
        riskScore: 0.65,
        primaryRisk: 'Parameter Anomaly',
        airTemp: 299.5,
        processTemp: 310.2,
        speed: 1420,
        torque: 55.4,
        toolWear: 185,
        lastInspection: '4 hrs ago',
        hoursOnline: 1890,
      });
    }
  };

  return (
    <div className="space-y-5">
      {/* Operations Triage Queue Posture */}
      <div className="p-3.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[var(--text-secondary)]">
        <div className="flex items-center gap-2.5">
          <ShieldAlert className="w-4 h-4 text-[var(--status-warning)] flex-shrink-0" />
          <span>
            <strong className="text-[var(--text-primary)] font-mono uppercase text-[11px] tracking-wider">
              Maintenance Triage Queue:
            </strong>{' '}
            Confirm physical sensor telemetry envelopes prior to executing machine halts. State persists in local shift log.
          </span>
        </div>
        <Button
          variant="outline"
          size="sm"
          leftIcon={<Download className="w-3.5 h-3.5" />}
          onClick={handleExportCsv}
        >
          Export CSV (Shift Log)
        </Button>
      </div>

      {/* Controls & Search */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search
                className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="alerts-search"
                name="alertsSearch"
                aria-label="Search alerts by machine ID, failure mode, or work order"
                type="text"
                placeholder="Search alerts by machine, failure mode, WO..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded pl-9 pr-3 py-2 text-xs font-mono text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--border-focus)]"
              />
            </div>

            {/* Status Quick Filter */}
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-mono text-[var(--text-muted)] mr-1">Status:</span>
              {['ALL', 'ACTIVE', 'ACKNOWLEDGED', 'RESOLVED'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  aria-pressed={statusFilter === st}
                  className={cn(
                    'px-2.5 py-1 rounded-[2px] text-xs font-mono border transition-colors',
                    statusFilter === st
                      ? 'bg-[var(--accent-telemetry-bg)] text-[var(--accent-telemetry-fg)] border-[var(--accent-telemetry-border)] font-semibold'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)] border-[var(--border-subtle)]'
                  )}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Severity Quick Filters */}
          <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-[var(--border-subtle)] text-xs">
            <span className="text-[11px] font-mono text-[var(--text-muted)] flex items-center gap-1 mr-1">
              <Filter className="w-3.5 h-3.5" /> Severity:
            </span>
            {['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'INFO'].map((sev) => (
              <button
                key={sev}
                type="button"
                onClick={() => setSeverityFilter(sev)}
                aria-pressed={severityFilter === sev}
                className={cn(
                  'px-2 py-0.5 rounded-[2px] text-[11px] font-mono border transition-colors',
                  severityFilter === sev
                    ? 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border-[var(--border-strong)] font-semibold'
                    : 'bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-primary)] border-[var(--border-subtle)]'
                )}
              >
                {sev}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Alerts Table with Distinct Anomaly & Prescribed Action Columns */}
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-[var(--text-muted)] uppercase text-[10px] tracking-wider">
              <tr>
                <th scope="col" className="py-3 px-4">Severity & ID</th>
                <th scope="col" className="py-3 px-3">Machine</th>
                <th scope="col" className="py-3 px-3">Risk</th>
                <th scope="col" className="py-3 px-4">Anomaly Signature</th>
                <th scope="col" className="py-3 px-4">Prescribed Action</th>
                <th scope="col" className="py-3 px-3">Timestamp</th>
                <th scope="col" className="py-3 px-3">State</th>
                <th scope="col" className="py-3 px-4 text-right">Triage Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-[var(--text-secondary)]">
              {filteredAlerts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-[var(--text-muted)]">
                    No active maintenance alerts matching current filters.
                  </td>
                </tr>
              ) : (
                filteredAlerts.map((alert) => (
                  <tr
                    key={alert.id}
                    className={cn(
                      'hover:bg-[var(--bg-card-hover)] transition-colors',
                      alert.status === 'ACTIVE' &&
                        alert.severity === 'CRITICAL' &&
                        'bg-[var(--status-critical-bg)] border-l-[3px] border-l-[var(--status-critical)]'
                    )}
                  >
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <Badge
                          variant={
                            alert.severity === 'CRITICAL'
                              ? 'rose'
                              : alert.severity === 'HIGH'
                              ? 'amber'
                              : alert.severity === 'INFO'
                              ? 'cyan'
                              : 'slate'
                          }
                          size="sm"
                        >
                          {alert.severity}
                        </Badge>
                        <span className="text-[var(--text-muted)] text-[11px]">{alert.id}</span>
                      </div>
                      {alert.work_order_id && (
                        <div className="text-[10px] text-[var(--accent-telemetry-fg)] mt-1">
                          {alert.work_order_id}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-3 font-bold text-[var(--text-primary)] whitespace-nowrap">
                      {alert.machine_id}
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <RiskBadge
                          level={
                            alert.predicted_risk >= 0.7
                              ? 'CRITICAL'
                              : alert.predicted_risk >= 0.42
                              ? 'HIGH'
                              : alert.predicted_risk >= 0.2
                              ? 'MEDIUM'
                              : 'LOW'
                          }
                          size="sm"
                        />
                        <span className="font-bold text-[var(--text-primary)] tabular-nums">
                          {(alert.predicted_risk * 100).toFixed(0)}%
                        </span>
                      </div>
                    </td>

                    <td className="py-3 px-4 max-w-xs">
                      <div className="font-semibold text-[var(--text-primary)] font-sans text-xs mb-0.5">
                        {alert.failure_mode}
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)] font-sans leading-relaxed">
                        {alert.message}
                      </p>
                    </td>

                    <td className="py-3 px-4 max-w-xs">
                      <p className="text-[11px] text-[var(--text-primary)] font-sans leading-relaxed">
                        {alert.suggested_action}
                      </p>
                      {alert.resolution_note && (
                        <p className="text-[10px] text-[var(--status-nominal-fg)] mt-1 font-sans">
                          Handover: {alert.resolution_note}
                        </p>
                      )}
                    </td>

                    <td className="py-3 px-3 text-[var(--text-muted)] text-[11px] whitespace-nowrap">
                      {formatTimestamp(alert.timestamp)}
                    </td>

                    <td className="py-3 px-3 whitespace-nowrap">
                      <Badge
                        variant={
                          alert.status === 'ACTIVE'
                            ? 'rose'
                            : alert.status === 'ACKNOWLEDGED'
                            ? 'amber'
                            : 'emerald'
                        }
                        size="sm"
                      >
                        {alert.status}
                      </Badge>
                    </td>

                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleInspect(alert.machine_id)}
                          aria-label={`Inspect machine ${alert.machine_id}`}
                          title="Inspect machine telemetry"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </Button>

                        {alert.status === 'ACTIVE' && (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => acknowledgeAlert(alert.id)}
                          >
                            Ack
                          </Button>
                        )}

                        {alert.status !== 'RESOLVED' && (
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={() => handleOpenResolveModal(alert)}
                          >
                            Resolve
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Incident Resolution Handover Modal (IEC 62682) */}
      <Modal
        isOpen={Boolean(resolvingAlert)}
        onClose={() => setResolvingAlert(null)}
        title={resolvingAlert ? `Resolve Incident ${resolvingAlert.id}` : 'Resolve Incident'}
        description={
          resolvingAlert
            ? `${resolvingAlert.machine_id} · ${resolvingAlert.failure_mode}`
            : undefined
        }
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setResolvingAlert(null)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleConfirmResolve}>
              Confirm & Log Resolution
            </Button>
          </>
        }
      >
        <form onSubmit={handleConfirmResolve} className="space-y-4">
          <Input
            id="resolve-wo-id"
            label="Work Order Reference ID"
            value={workOrderId}
            onChange={(e) => setWorkOrderId(e.target.value)}
            placeholder="e.g. WO-9041"
          />

          <div>
            <label
              htmlFor="resolve-operator-note"
              className="block text-xs font-mono text-[var(--text-secondary)] mb-1.5 font-medium"
            >
              Shift Handover / Technician Inspection Note
            </label>
            <textarea
              id="resolve-operator-note"
              rows={3}
              value={operatorNote}
              onChange={(e) => setOperatorNote(e.target.value)}
              className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded px-3 py-2 text-xs font-sans text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--border-focus)]"
              placeholder="Document physical inspection outcome or corrective action completed..."
            />
          </div>
        </form>
      </Modal>
    </div>
  );
};
