import React, { useState, useMemo } from 'react';
import { cn } from '../utils/cn';
import { Card, CardContent } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge, RiskBadge, MachineStatusBadge } from '../components/ui/Badge';
import { Progress } from '../components/ui/Progress';
import { useApp } from '../context/AppContext';
import { mockFleetMachines, FleetMachineRecord } from '../services/mock/mockData';
import {
  Search,
  LayoutGrid,
  List,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Filter,
  Download,
  RotateCcw,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

type SortField = 'riskScore' | 'id' | 'speed' | 'torque' | 'processTemp' | 'toolWear';
type SortDirection = 'asc' | 'desc';

export const FleetMonitorPage: React.FC = () => {
  const { setSelectedMachine, addToast } = useApp();
  const navigate = useNavigate();

  const [viewMode, setViewMode] = useState<'grid' | 'table'>('table');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [riskFilter, setRiskFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [sortField, setSortField] = useState<SortField>('riskScore');
  const [sortDir, setSortDir] = useState<SortDirection>('desc');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortField(field);
      setSortDir(field === 'id' ? 'asc' : 'desc');
    }
  };

  const resetFilters = () => {
    setSearchTerm('');
    setStatusFilter('ALL');
    setRiskFilter('ALL');
    setTypeFilter('ALL');
  };

  const filteredMachines = useMemo(() => {
    return mockFleetMachines
      .filter((m) => {
        const q = searchTerm.toLowerCase();
        const matchesSearch =
          m.id.toLowerCase().includes(q) ||
          m.name.toLowerCase().includes(q) ||
          m.location.toLowerCase().includes(q) ||
          m.primaryRisk.toLowerCase().includes(q);

        const matchesStatus = statusFilter === 'ALL' || m.status === statusFilter;
        const matchesType = typeFilter === 'ALL' || m.type === typeFilter;

        let matchesRisk = true;
        if (riskFilter === 'CRITICAL') matchesRisk = m.riskScore >= 0.7;
        else if (riskFilter === 'HIGH') matchesRisk = m.riskScore >= 0.42 && m.riskScore < 0.7;
        else if (riskFilter === 'MEDIUM') matchesRisk = m.riskScore >= 0.2 && m.riskScore < 0.42;
        else if (riskFilter === 'LOW') matchesRisk = m.riskScore < 0.2;

        return matchesSearch && matchesStatus && matchesType && matchesRisk;
      })
      .sort((a, b) => {
        const dir = sortDir === 'asc' ? 1 : -1;
        if (sortField === 'id') return a.id.localeCompare(b.id) * dir;
        return (a[sortField] - b[sortField]) * dir;
      });
  }, [searchTerm, statusFilter, riskFilter, typeFilter, sortField, sortDir]);

  const handleDiagnose = (e: React.MouseEvent, m: FleetMachineRecord) => {
    e.stopPropagation();
    navigate(
      `/predict?type=${m.type}&air=${m.airTemp}&proc=${m.processTemp}&speed=${m.speed}&torque=${m.torque}&wear=${m.toolWear}&id=${m.id}`
    );
  };

  const toggleSelectId = (e: React.MouseEvent | React.ChangeEvent, id: string) => {
    e.stopPropagation();
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const toggleSelectAll = () => {
    const visibleIds = filteredMachines.map((m) => m.id);
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
    setSelectedIds(allSelected ? [] : visibleIds);
  };

  const handleExportCsv = () => {
    const rowsToExport =
      selectedIds.length > 0
        ? filteredMachines.filter((m) => selectedIds.includes(m.id))
        : filteredMachines;
    if (rowsToExport.length === 0) return;

    const headers = [
      'Machine_ID',
      'Series',
      'Name',
      'Location',
      'Status',
      'Risk_Score',
      'Primary_Driver',
      'Speed_RPM',
      'Torque_Nm',
      'Process_Temp_K',
      'Air_Temp_K',
      'Tool_Wear_Min',
    ];
    const csvRows = rowsToExport.map((m) => [
      m.id,
      m.type,
      `"${m.name}"`,
      `"${m.location}"`,
      m.status,
      (m.riskScore * 100).toFixed(1) + '%',
      `"${m.primaryRisk}"`,
      m.speed,
      m.torque,
      m.processTemp,
      m.airTemp,
      m.toolWear,
    ]);
    const csvContent =
      'data:text/csv;charset=utf-8,' + [headers.join(','), ...csvRows.map((r) => r.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `PULSE_Fleet_Status_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast(`Exported ${rowsToExport.length} unit records to CSV`, 'success');
  };

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) return <ArrowUpDown className="w-3 h-3 opacity-50" />;
    return sortDir === 'asc' ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />;
  };

  const hasActiveFilters =
    searchTerm !== '' || statusFilter !== 'ALL' || riskFilter !== 'ALL' || typeFilter !== 'ALL';

  return (
    <div className="space-y-5">
      {/* Top Filter & Batch Action Bar */}
      <Card>
        <CardContent className="p-4 space-y-3.5">
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
            {/* Search */}
            <div className="relative w-full md:w-80">
              <Search
                className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="fleet-search"
                name="fleetSearch"
                aria-label="Search fleet machines by ID, name, bay location, or failure driver"
                type="text"
                placeholder="Search machine, ID, bay location..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded pl-9 pr-3 py-2 text-xs font-mono text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:border-[var(--border-focus)]"
              />
            </div>

            {/* View Mode, Export & Sorter */}
            <div className="flex flex-wrap items-center gap-2 justify-end">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Download className="w-3.5 h-3.5" />}
                onClick={handleExportCsv}
                disabled={filteredMachines.length === 0}
              >
                {selectedIds.length > 0 ? `Export (${selectedIds.length})` : 'Export CSV'}
              </Button>

              <div
                role="group"
                aria-label="Fleet display view mode"
                className="flex items-center gap-1 bg-[var(--bg-elevated)] border border-[var(--border-subtle)] rounded p-0.5"
              >
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Grid View"
                  aria-pressed={viewMode === 'grid'}
                  className={cn(
                    'p-1.5 rounded text-xs transition-colors',
                    viewMode === 'grid'
                      ? 'bg-[var(--accent-telemetry-bg)] text-[var(--accent-telemetry-fg)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  )}
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  aria-label="Table View"
                  aria-pressed={viewMode === 'table'}
                  className={cn(
                    'p-1.5 rounded text-xs transition-colors',
                    viewMode === 'table'
                      ? 'bg-[var(--accent-telemetry-bg)] text-[var(--accent-telemetry-fg)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  )}
                >
                  <List className="w-4 h-4" />
                </button>
              </div>

              <select
                id="fleet-sort"
                name="fleetSort"
                aria-label="Sort fleet machines"
                value={`${sortField}:${sortDir}`}
                onChange={(e) => {
                  const [f, d] = e.target.value.split(':') as [SortField, SortDirection];
                  setSortField(f);
                  setSortDir(d);
                }}
                className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded px-2.5 py-1.5 text-xs font-mono text-[var(--text-secondary)]"
              >
                <option value="riskScore:desc">Sort: Highest Failure Risk</option>
                <option value="riskScore:asc">Sort: Lowest Risk First</option>
                <option value="toolWear:desc">Sort: Highest Tool Wear</option>
                <option value="id:asc">Sort: Machine ID (A–Z)</option>
              </select>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-[var(--border-subtle)] text-xs">
            <span className="text-[11px] font-mono text-[var(--text-muted)] flex items-center gap-1 mr-1">
              <Filter className="w-3.5 h-3.5" /> Status:
            </span>
            {['ALL', 'OPERATIONAL', 'WARNING', 'CRITICAL', 'MAINTENANCE'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                aria-label={`Status filter ${st}`}
                aria-pressed={statusFilter === st}
                className={cn(
                  'px-2 py-0.5 rounded-[2px] text-[11px] font-mono border transition-colors',
                  statusFilter === st
                    ? 'bg-[var(--accent-telemetry-bg)] text-[var(--accent-telemetry-fg)] border-[var(--accent-telemetry-border)] font-semibold'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)] border-[var(--border-subtle)]'
                )}
              >
                {st}
              </button>
            ))}

            <div className="w-px h-4 bg-[var(--border-subtle)] mx-1 hidden sm:block" />

            <span className="text-[11px] font-mono text-[var(--text-muted)] mr-1">Risk:</span>
            {['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((rf) => (
              <button
                key={rf}
                type="button"
                onClick={() => setRiskFilter(rf)}
                aria-label={`Risk filter ${rf}`}
                aria-pressed={riskFilter === rf}
                className={cn(
                  'px-2 py-0.5 rounded-[2px] text-[11px] font-mono border transition-colors',
                  riskFilter === rf
                    ? 'bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border-[var(--status-warning-border)] font-semibold'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)] border-[var(--border-subtle)]'
                )}
              >
                {rf}
              </button>
            ))}

            <div className="w-px h-4 bg-[var(--border-subtle)] mx-1 hidden sm:block" />

            <span className="text-[11px] font-mono text-[var(--text-muted)] mr-1">Series:</span>
            {['ALL', 'L', 'M', 'H'].map((tp) => (
              <button
                key={tp}
                type="button"
                onClick={() => setTypeFilter(tp)}
                aria-label={`Series filter ${tp}`}
                aria-pressed={typeFilter === tp}
                className={cn(
                  'px-2 py-0.5 rounded-[2px] text-[11px] font-mono border transition-colors',
                  typeFilter === tp
                    ? 'bg-[var(--accent-telemetry-bg)] text-[var(--accent-telemetry-fg)] border-[var(--accent-telemetry-border)] font-semibold'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)] border-[var(--border-subtle)]'
                )}
              >
                {tp === 'ALL' ? 'ALL' : `${tp}-Series`}
              </button>
            ))}

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="ml-auto inline-flex items-center gap-1 text-[11px] font-mono text-[var(--accent-telemetry-fg)] hover:underline"
              >
                <RotateCcw className="w-3 h-3" /> Reset filters
              </button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Empty Contradictory Filter Explanation */}
      {filteredMachines.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center space-y-3">
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              No fleet units match the combined filter criteria
            </p>
            <p className="text-xs text-[var(--text-muted)] max-w-md mx-auto">
              Current filters (Status: <span className="font-mono">{statusFilter}</span>, Risk:{' '}
              <span className="font-mono">{riskFilter}</span>, Series:{' '}
              <span className="font-mono">{typeFilter}</span>) returned 0 matching work cells.
            </p>
            <Button variant="secondary" size="sm" onClick={resetFilters} leftIcon={<RotateCcw className="w-3.5 h-3.5" />}>
              Clear All Filters
            </Button>
          </CardContent>
        </Card>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {filteredMachines.map((m) => (
            <div
              key={m.id}
              onClick={() => setSelectedMachine(m)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedMachine(m);
                }
              }}
              className={cn(
                'rounded p-3.5 space-y-3 cursor-pointer transition-colors border text-left',
                m.riskScore >= 0.7
                  ? 'bg-[var(--status-critical-bg)] border-[var(--status-critical-border)]'
                  : m.riskScore >= 0.42
                  ? 'bg-[var(--status-warning-bg)] border-[var(--status-warning-border)]'
                  : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-xs font-bold text-[var(--text-primary)]">{m.id}</span>
                    <Badge variant="slate" size="sm">
                      {m.type}-Series
                    </Badge>
                  </div>
                  <h3 className="text-xs font-semibold text-[var(--text-primary)] truncate mt-0.5">{m.name}</h3>
                  <span className="text-[11px] text-[var(--text-muted)] truncate block">{m.location}</span>
                </div>
                <MachineStatusBadge status={m.status} />
              </div>

              <div className="space-y-1 p-2 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                <div className="flex justify-between items-center text-[10px] font-mono tabular-nums">
                  <span className="text-[var(--text-muted)]">Failure Risk</span>
                  <span className="font-bold text-[var(--text-primary)]">{(m.riskScore * 100).toFixed(0)}%</span>
                </div>
                <Progress value={m.riskScore * 100} threshold={42} variant="risk" size="sm" />
              </div>

              <div className="grid grid-cols-2 gap-1.5 text-[10px] font-mono text-[var(--text-secondary)] tabular-nums">
                <div className="flex items-center justify-between p-1.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                  <span className="text-[var(--text-muted)]">Speed</span>
                  <span>{m.speed} rpm</span>
                </div>
                <div className="flex items-center justify-between p-1.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                  <span className="text-[var(--text-muted)]">Torque</span>
                  <span>{m.torque} Nm</span>
                </div>
                <div className="flex items-center justify-between p-1.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                  <span className="text-[var(--text-muted)]">Temp</span>
                  <span>{m.processTemp} K</span>
                </div>
                <div className="flex items-center justify-between p-1.5 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
                  <span className="text-[var(--text-muted)]">Wear</span>
                  <span className={m.toolWear >= 200 ? 'text-[var(--status-critical)] font-bold' : ''}>
                    {m.toolWear} min
                  </span>
                </div>
              </div>

              <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2 text-xs">
                <span className="text-[11px] text-[var(--text-muted)] truncate font-mono">{m.primaryRisk}</span>
                <Button variant="secondary" size="sm" onClick={(e) => handleDiagnose(e, m)}>
                  Diagnose
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Table View with Sortable Headers & Severity Left Strip */
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-[var(--text-muted)] uppercase text-[10px] tracking-wider">
                <tr>
                  <th scope="col" className="py-3 pl-4 pr-2 w-8">
                    <input
                      type="checkbox"
                      aria-label="Select all visible machines"
                      checked={
                        filteredMachines.length > 0 &&
                        filteredMachines.every((m) => selectedIds.includes(m.id))
                      }
                      onChange={toggleSelectAll}
                      className="rounded border-[var(--border-strong)]"
                    />
                  </th>
                  <th
                    scope="col"
                    className="py-3 px-3"
                    aria-sort={sortField === 'id' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                  >
                    <button
                      type="button"
                      onClick={() => handleSort('id')}
                      className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] uppercase"
                    >
                      Machine ID & Name {renderSortIcon('id')}
                    </button>
                  </th>
                  <th scope="col" className="py-3 px-3">
                    Status
                  </th>
                  <th
                    scope="col"
                    className="py-3 px-3"
                    aria-sort={sortField === 'riskScore' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                  >
                    <button
                      type="button"
                      onClick={() => handleSort('riskScore')}
                      className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] uppercase"
                    >
                      Failure Risk {renderSortIcon('riskScore')}
                    </button>
                  </th>
                  <th
                    scope="col"
                    className="py-3 px-3"
                    aria-sort={sortField === 'speed' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                  >
                    <button
                      type="button"
                      onClick={() => handleSort('speed')}
                      className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] uppercase"
                    >
                      Spindle Speed {renderSortIcon('speed')}
                    </button>
                  </th>
                  <th
                    scope="col"
                    className="py-3 px-3"
                    aria-sort={sortField === 'torque' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                  >
                    <button
                      type="button"
                      onClick={() => handleSort('torque')}
                      className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] uppercase"
                    >
                      Load Torque {renderSortIcon('torque')}
                    </button>
                  </th>
                  <th
                    scope="col"
                    className="py-3 px-3"
                    aria-sort={sortField === 'processTemp' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                  >
                    <button
                      type="button"
                      onClick={() => handleSort('processTemp')}
                      className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] uppercase"
                    >
                      Process Temp {renderSortIcon('processTemp')}
                    </button>
                  </th>
                  <th
                    scope="col"
                    className="py-3 px-3"
                    aria-sort={sortField === 'toolWear' ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none'}
                  >
                    <button
                      type="button"
                      onClick={() => handleSort('toolWear')}
                      className="inline-flex items-center gap-1 hover:text-[var(--text-primary)] uppercase"
                    >
                      Tool Wear {renderSortIcon('toolWear')}
                    </button>
                  </th>
                  <th scope="col" className="py-3 px-4 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-[var(--text-secondary)]">
                {filteredMachines.map((m) => {
                  const isCriticalRow = m.riskScore >= 0.7;
                  const isWarningRow = !isCriticalRow && m.riskScore >= 0.42;
                  return (
                    <tr
                      key={m.id}
                      onClick={() => setSelectedMachine(m)}
                      className={cn(
                        'cursor-pointer transition-colors hover:bg-[var(--bg-card-hover)]',
                        isCriticalRow && 'bg-[var(--status-critical-bg)] border-l-[3px] border-l-[var(--status-critical)]',
                        isWarningRow && 'border-l-[3px] border-l-[var(--status-warning)]'
                      )}
                    >
                      <td className="py-3 pl-4 pr-2" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          aria-label={`Select machine ${m.id}`}
                          checked={selectedIds.includes(m.id)}
                          onChange={(e) => toggleSelectId(e, m.id)}
                          className="rounded border-[var(--border-strong)]"
                        />
                      </td>
                      <td className="py-3 px-3">
                        <div className="font-bold text-[var(--text-primary)]">{m.id}</div>
                        <div className="text-[11px] text-[var(--text-muted)] font-sans">{m.name}</div>
                      </td>
                      <td className="py-3 px-3">
                        <MachineStatusBadge status={m.status} />
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2">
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
                          <span className="font-bold text-[var(--text-primary)] tabular-nums">
                            {(m.riskScore * 100).toFixed(0)}%
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3 tabular-nums">{m.speed} rpm</td>
                      <td className="py-3 px-3 tabular-nums">{m.torque} Nm</td>
                      <td className="py-3 px-3 tabular-nums">{m.processTemp} K</td>
                      <td className="py-3 px-3 tabular-nums">
                        <span className={m.toolWear >= 200 ? 'text-[var(--status-critical)] font-bold' : ''}>
                          {m.toolWear} min
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Button variant="secondary" size="sm" onClick={(e) => handleDiagnose(e, m)}>
                          Diagnose
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
};
