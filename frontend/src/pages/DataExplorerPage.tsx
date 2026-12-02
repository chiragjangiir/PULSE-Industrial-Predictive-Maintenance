import React, { useState, useRef, useMemo } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge, RiskBadge } from '../components/ui/Badge';
import { pulseApi } from '../services/api/pulseApi';
import { PredictionRequest, BatchPredictionResponse } from '../types/api';
import { useApp } from '../context/AppContext';
import {
  FileSpreadsheet,
  Upload,
  Download,
  Play,
  Search,
  FileCheck,
  Layers,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { cn } from '../utils/cn';

interface ColumnMapping {
  machineId: string;
  machineType: string;
  airTemp: string;
  processTemp: string;
  speed: string;
  torque: string;
  toolWear: string;
}

export const DataExplorerPage: React.FC = () => {
  const { addToast } = useApp();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [rawRecords, setRawRecords] = useState<PredictionRequest[]>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [parseError, setParseError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [batchResult, setBatchResult] = useState<BatchPredictionResponse | null>(null);

  // Column mapping fallback for arbitrary PLC/SCADA CSV exports
  const [pendingCsvRows, setPendingCsvRows] = useState<{ headers: string[]; lines: string[]; sourceName: string } | null>(null);
  const [mapping, setMapping] = useState<ColumnMapping>({
    machineId: '',
    machineType: '',
    airTemp: '',
    processTemp: '',
    speed: '',
    torque: '',
    toolWear: '',
  });

  // Table filter & pagination state (windowed slicing for large batches)
  const [searchTerm, setSearchTerm] = useState('');
  const [riskFilter, setRiskFilter] = useState<string>('ALL');
  const [pageSize, setPageSize] = useState<number>(25);
  const [currentPage, setCurrentPage] = useState<number>(1);

  const buildRecordsWithIndices = (
    lines: string[],
    indices: { id: number; type: number; air: number; proc: number; speed: number; torque: number; wear: number },
    sourceName: string
  ) => {
    const parsedItems: PredictionRequest[] = [];
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map((c) => c.trim().replace(/["']/g, ''));
      if (cols.length < 6) continue;
      const typeVal = (cols[indices.type] || 'M').toUpperCase();
      const validQuality = typeVal === 'L' || typeVal === 'H' ? typeVal : 'M';
      parsedItems.push({
        machine_id:
          indices.id !== -1 && cols[indices.id] ? cols[indices.id] : `MCH-ROW-${String(i).padStart(4, '0')}`,
        machine_type: validQuality as 'L' | 'M' | 'H',
        air_temperature: parseFloat(cols[indices.air]) || 298.5,
        process_temperature: parseFloat(cols[indices.proc]) || 308.8,
        rotational_speed: parseFloat(cols[indices.speed]) || 1500,
        torque: parseFloat(cols[indices.torque]) || 40.0,
        tool_wear: parseFloat(cols[indices.wear]) || 50,
      });
    }
    setRawRecords(parsedItems);
    setFileName(sourceName);
    setPendingCsvRows(null);
    setCurrentPage(1);
    addToast(`Parsed ${parsedItems.length} telemetry records from ${sourceName}`, 'success');
  };

  const parseCsvText = (text: string, sourceName: string) => {
    setParseError(null);
    setBatchResult(null);

    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) {
      setParseError('The uploaded CSV file is empty or missing data rows.');
      return;
    }

    const rawHeaders = lines[0].split(',').map((h) => h.trim().replace(/["']/g, ''));
    const lowerHeaders = rawHeaders.map((h) => h.toLowerCase());

    const findIndex = (aliases: string[]) => lowerHeaders.findIndex((h) => aliases.some((a) => h.includes(a)));

    const typeIdx = findIndex(['machine_type', 'type']);
    const airIdx = findIndex(['air_temperature', 'air temp', 'air_temp', 'lufttemp']);
    const procIdx = findIndex(['process_temperature', 'process temp', 'process_temp']);
    const speedIdx = findIndex(['rotational_speed', 'speed', 'rpm']);
    const torqueIdx = findIndex(['torque', 'nm']);
    const wearIdx = findIndex(['tool_wear', 'wear', 'tool wear']);
    const idIdx = findIndex(['machine_id', 'product id', 'id', 'udi']);

    if (typeIdx === -1 || airIdx === -1 || procIdx === -1 || speedIdx === -1 || torqueIdx === -1 || wearIdx === -1) {
      setPendingCsvRows({ headers: rawHeaders, lines, sourceName });
      setMapping({
        machineId: rawHeaders[idIdx >= 0 ? idIdx : 0] || '',
        machineType: rawHeaders[typeIdx >= 0 ? typeIdx : 0] || '',
        airTemp: rawHeaders[airIdx >= 0 ? airIdx : Math.min(1, rawHeaders.length - 1)] || '',
        processTemp: rawHeaders[procIdx >= 0 ? procIdx : Math.min(2, rawHeaders.length - 1)] || '',
        speed: rawHeaders[speedIdx >= 0 ? speedIdx : Math.min(3, rawHeaders.length - 1)] || '',
        torque: rawHeaders[torqueIdx >= 0 ? torqueIdx : Math.min(4, rawHeaders.length - 1)] || '',
        toolWear: rawHeaders[wearIdx >= 0 ? wearIdx : Math.min(5, rawHeaders.length - 1)] || '',
      });
      setParseError('Non-standard CSV headers detected. Map the SCADA/PLC columns below to proceed.');
      return;
    }

    buildRecordsWithIndices(
      lines,
      { id: idIdx, type: typeIdx, air: airIdx, proc: procIdx, speed: speedIdx, torque: torqueIdx, wear: wearIdx },
      sourceName
    );
  };

  const applyManualColumnMapping = () => {
    if (!pendingCsvRows) return;
    const h = pendingCsvRows.headers;
    setParseError(null);
    buildRecordsWithIndices(
      pendingCsvRows.lines,
      {
        id: h.indexOf(mapping.machineId),
        type: Math.max(0, h.indexOf(mapping.machineType)),
        air: Math.max(0, h.indexOf(mapping.airTemp)),
        proc: Math.max(0, h.indexOf(mapping.processTemp)),
        speed: Math.max(0, h.indexOf(mapping.speed)),
        torque: Math.max(0, h.indexOf(mapping.torque)),
        wear: Math.max(0, h.indexOf(mapping.toolWear)),
      },
      pendingCsvRows.sourceName
    );
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setParseError('Please upload a valid .csv comma-separated file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      parseCsvText(event.target?.result as string, file.name);
    };
    reader.readAsText(file);
  };

  const loadBenchmarkBatch = () => {
    const samples: PredictionRequest[] = [
      { machine_id: 'MCH-AI4I-001', machine_type: 'M', air_temperature: 298.1, process_temperature: 308.6, rotational_speed: 1551, torque: 42.8, tool_wear: 0 },
      { machine_id: 'MCH-AI4I-002', machine_type: 'L', air_temperature: 298.2, process_temperature: 308.7, rotational_speed: 1408, torque: 46.3, tool_wear: 3 },
      { machine_id: 'MCH-AI4I-003', machine_type: 'L', air_temperature: 298.1, process_temperature: 308.5, rotational_speed: 1498, torque: 49.4, tool_wear: 5 },
      { machine_id: 'MCH-AI4I-004', machine_type: 'L', air_temperature: 298.2, process_temperature: 308.6, rotational_speed: 1433, torque: 39.5, tool_wear: 7 },
      { machine_id: 'MCH-AI4I-005', machine_type: 'L', air_temperature: 298.2, process_temperature: 308.7, rotational_speed: 1408, torque: 40.0, tool_wear: 9 },
      { machine_id: 'MCH-AI4I-006', machine_type: 'M', air_temperature: 298.1, process_temperature: 308.9, rotational_speed: 1425, torque: 41.9, tool_wear: 11 },
      { machine_id: 'MCH-AI4I-007', machine_type: 'L', air_temperature: 298.1, process_temperature: 308.6, rotational_speed: 1558, torque: 38.0, tool_wear: 14 },
      { machine_id: 'MCH-AI4I-008', machine_type: 'L', air_temperature: 298.1, process_temperature: 308.6, rotational_speed: 1527, torque: 40.2, tool_wear: 16 },
      { machine_id: 'MCH-AI4I-009', machine_type: 'M', air_temperature: 298.3, process_temperature: 308.7, rotational_speed: 1667, torque: 28.6, tool_wear: 18 },
      { machine_id: 'MCH-AI4I-010', machine_type: 'M', air_temperature: 298.5, process_temperature: 309.0, rotational_speed: 1741, torque: 28.0, tool_wear: 21 },
      { machine_id: 'MCH-AI4I-011', machine_type: 'L', air_temperature: 298.4, process_temperature: 309.1, rotational_speed: 1782, torque: 23.9, tool_wear: 24 },
      { machine_id: 'MCH-AI4I-012', machine_type: 'H', air_temperature: 298.6, process_temperature: 309.2, rotational_speed: 1504, torque: 38.3, tool_wear: 28 },
      { machine_id: 'MCH-AI4I-013', machine_type: 'L', air_temperature: 299.1, process_temperature: 309.4, rotational_speed: 1480, torque: 48.0, tool_wear: 216 },
      { machine_id: 'MCH-AI4I-014', machine_type: 'L', air_temperature: 302.4, process_temperature: 310.1, rotational_speed: 1310, torque: 56.0, tool_wear: 135 },
      { machine_id: 'MCH-AI4I-015', machine_type: 'H', air_temperature: 298.2, process_temperature: 308.5, rotational_speed: 1180, torque: 75.0, tool_wear: 88 },
      { machine_id: 'MCH-AI4I-016', machine_type: 'L', air_temperature: 299.0, process_temperature: 309.8, rotational_speed: 1420, torque: 68.5, tool_wear: 195 },
      { machine_id: 'MCH-AI4I-017', machine_type: 'M', air_temperature: 298.7, process_temperature: 308.9, rotational_speed: 1520, torque: 37.4, tool_wear: 44 },
      { machine_id: 'MCH-AI4I-018', machine_type: 'H', air_temperature: 297.8, process_temperature: 307.9, rotational_speed: 1590, torque: 35.8, tool_wear: 52 },
      { machine_id: 'MCH-AI4I-019', machine_type: 'L', air_temperature: 299.2, process_temperature: 309.9, rotational_speed: 1470, torque: 43.1, tool_wear: 60 },
      { machine_id: 'MCH-AI4I-020', machine_type: 'M', air_temperature: 298.3, process_temperature: 308.6, rotational_speed: 1530, torque: 40.2, tool_wear: 71 },
    ];
    setRawRecords(samples);
    setFileName('ai4i2020_validation_sample_20.csv');
    setParseError(null);
    setPendingCsvRows(null);
    setBatchResult(null);
    setCurrentPage(1);
    addToast('Loaded 20 AI4I benchmark validation records', 'info');
  };

  const downloadSampleTemplate = () => {
    const csvContent =
      'data:text/csv;charset=utf-8,' +
      'machine_id,machine_type,air_temperature,process_temperature,rotational_speed,torque,tool_wear\n' +
      'MCH-1001,L,298.1,308.6,1551,42.8,0\n' +
      'MCH-1002,M,298.2,308.7,1408,46.3,3\n' +
      'MCH-1003,H,298.1,308.5,1498,49.4,5\n' +
      'MCH-1004,L,299.1,309.4,1480,48.0,216\n' +
      'MCH-1005,L,302.4,310.1,1310,56.0,135\n';
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', 'PULSE_Batch_Template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const runBatchPrediction = async () => {
    if (rawRecords.length === 0) return;
    setIsLoading(true);
    try {
      const res = await pulseApi.predictBatch(rawRecords);
      setBatchResult(res.data);
      setCurrentPage(1);
      addToast(`Batch scoring finished: ${res.data.summary.predicted_failures} failure risks flagged.`, 'success');
    } catch (err: any) {
      addToast(err?.message || 'Batch prediction failed.', 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const exportPredictionsCsv = () => {
    if (!batchResult) return;
    const headers = [
      'machine_id',
      'machine_type',
      'predicted_failure',
      'failure_probability',
      'risk_level',
      'primary_failure_mode',
      'recommendation',
    ];
    const rows = batchResult.predictions.map((p) => [
      p.machine_id,
      p.machine_type,
      p.prediction,
      p.failure_probability,
      p.risk_level,
      `"${p.primary_failure_mode}"`,
      `"${p.recommendation.replace(/"/g, '""')}"`,
    ]);
    const csvContent =
      'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `PULSE_Enriched_Predictions_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast('Predictions exported to CSV', 'success');
  };

  const filteredPredictions = useMemo(() => {
    return (batchResult?.predictions || []).filter((p) => {
      const q = searchTerm.toLowerCase();
      const matchesSearch =
        p.machine_id.toLowerCase().includes(q) || p.primary_failure_mode.toLowerCase().includes(q);
      const matchesRisk = riskFilter === 'ALL' || p.risk_level === riskFilter;
      return matchesSearch && matchesRisk;
    });
  }, [batchResult, searchTerm, riskFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredPredictions.length / pageSize));
  const paginatedRows = filteredPredictions.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className="space-y-5">
      {/* Ingestion & Template Bar */}
      <Card>
        <CardHeader className="flex-wrap">
          <div>
            <CardTitle>
              <FileSpreadsheet className="w-4 h-4 text-[var(--accent-telemetry)]" />
              Batch CSV Inference &amp; Fleet Ingestion
            </CardTitle>
            <CardDescription>
              Upload SCADA/CSV telemetry spreadsheets or run the 20-record benchmark batch
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" leftIcon={<Download className="w-3.5 h-3.5" />} onClick={downloadSampleTemplate}>
              CSV Template
            </Button>
            <Button variant="secondary" size="sm" leftIcon={<Layers className="w-3.5 h-3.5" />} onClick={loadBenchmarkBatch}>
              Load Benchmark Batch
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Keyboard-accessible Dropzone */}
          <div
            role="button"
            tabIndex={0}
            aria-label="Upload CSV telemetry file"
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            className="border-2 border-dashed border-[var(--border-strong)] hover:border-[var(--accent-telemetry)] rounded p-6 text-center cursor-pointer bg-[var(--bg-elevated)] transition-colors group"
          >
            <input
              id="csv-file-upload"
              type="file"
              ref={fileInputRef}
              onChange={handleFileUpload}
              accept=".csv"
              className="hidden"
            />
            <Upload className="w-7 h-7 text-[var(--text-muted)] group-hover:text-[var(--accent-telemetry)] mx-auto mb-2 transition-colors" />
            <h4 className="text-xs font-semibold text-[var(--text-primary)]">
              {fileName ? `Loaded: ${fileName}` : 'Drop CSV file here or press Enter / click to browse'}
            </h4>
            <p className="text-[11px] text-[var(--text-muted)] mt-1">
              Supports up to 5,000 milling machine records with automatic &amp; manual SCADA column mapping
            </p>
          </div>

          {parseError && (
            <div className="p-3 rounded bg-[var(--status-warning-bg)] border border-[var(--status-warning-border)] text-xs text-[var(--status-warning-fg)]">
              {parseError}
            </div>
          )}

          {/* Interactive Column Mapping Fallback */}
          {pendingCsvRows && (
            <div className="p-4 rounded bg-[var(--bg-elevated)] border border-[var(--border-strong)] space-y-3">
              <div className="text-xs font-semibold text-[var(--text-primary)]">
                Map CSV Columns ({pendingCsvRows.sourceName})
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                {(
                  [
                    ['machineId', 'Machine ID'],
                    ['machineType', 'Variant Type'],
                    ['airTemp', 'Air Temp (K)'],
                    ['processTemp', 'Process Temp (K)'],
                    ['speed', 'Speed (rpm)'],
                    ['torque', 'Torque (Nm)'],
                    ['toolWear', 'Tool Wear (min)'],
                  ] as const
                ).map(([key, label]) => (
                  <div key={key}>
                    <label htmlFor={`map-${key}`} className="block text-[10px] text-[var(--text-muted)] mb-1">
                      {label}
                    </label>
                    <select
                      id={`map-${key}`}
                      value={mapping[key]}
                      onChange={(e) => setMapping((prev) => ({ ...prev, [key]: e.target.value }))}
                      className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded px-2 py-1 text-xs text-[var(--text-primary)]"
                    >
                      {pendingCsvRows.headers.map((col) => (
                        <option key={col} value={col}>
                          {col}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
              <Button variant="primary" size="sm" onClick={applyManualColumnMapping}>
                Apply Column Mapping
              </Button>
            </div>
          )}

          {rawRecords.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
              <div className="flex items-center gap-2 text-xs font-mono text-[var(--text-secondary)]">
                <FileCheck className="w-4 h-4 text-[var(--status-nominal)]" />
                <span>
                  Ready to score <strong>{rawRecords.length} records</strong> from {fileName}
                </span>
              </div>
              <Button
                variant="primary"
                size="sm"
                isLoading={isLoading}
                leftIcon={<Play className="w-4 h-4" />}
                onClick={runBatchPrediction}
              >
                Execute Batch Predictions
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Batch Summary Strip & Virtualized/Paginated Results */}
      {batchResult && (
        <>
          <section
            aria-label="Batch scoring summary"
            className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)] bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded text-xs font-mono tabular-nums"
          >
            <div className="px-4 py-3">
              <span className="text-[10px] text-[var(--text-muted)] uppercase block">Processed Records</span>
              <span className="text-base font-bold text-[var(--text-primary)]">
                {batchResult.total_records} rows ({batchResult.processing_time_ms} ms)
              </span>
            </div>
            <div className="px-4 py-3">
              <span className="text-[10px] text-[var(--text-muted)] uppercase block">Predicted Failures</span>
              <span className="text-base font-bold text-[var(--status-critical-fg)]">
                {batchResult.summary.predicted_failures} units ({(batchResult.summary.failure_rate * 100).toFixed(1)}%)
              </span>
            </div>
            <div className="px-4 py-3">
              <span className="text-[10px] text-[var(--text-muted)] uppercase block">Critical Tier (≥ 70%)</span>
              <span className="text-base font-bold text-[var(--status-critical-fg)]">
                {batchResult.summary.critical_count} units
              </span>
            </div>
            <div className="px-4 py-3">
              <span className="text-[10px] text-[var(--text-muted)] uppercase block">High Risk (42–70%)</span>
              <span className="text-base font-bold text-[var(--status-warning-fg)]">
                {batchResult.summary.high_risk_count} units
              </span>
            </div>
          </section>

          <Card>
            <CardHeader className="flex-wrap">
              <div>
                <CardTitle>Inference Prediction Results</CardTitle>
                <CardDescription>
                  Showing {paginatedRows.length} of {filteredPredictions.length} matched records (Page {currentPage} of {totalPages})
                </CardDescription>
              </div>
              <Button variant="outline" size="sm" leftIcon={<Download className="w-3.5 h-3.5" />} onClick={exportPredictionsCsv}>
                Export Enriched CSV
              </Button>
            </CardHeader>

            <CardContent className="p-4 space-y-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="batch-search"
                    aria-label="Filter batch predictions by machine ID or failure mode"
                    type="text"
                    placeholder="Filter by Machine ID or failure mode..."
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded pl-9 pr-3 py-1.5 text-xs font-mono text-[var(--text-primary)] placeholder-[var(--text-muted)]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="text-[11px] font-mono text-[var(--text-muted)] mr-1">Risk:</span>
                  {['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'].map((rf) => (
                    <button
                      key={rf}
                      type="button"
                      onClick={() => {
                        setRiskFilter(rf);
                        setCurrentPage(1);
                      }}
                      className={cn(
                        'px-2 py-0.5 rounded-[2px] text-[11px] font-mono border transition-colors',
                        riskFilter === rf
                          ? 'bg-[var(--accent-telemetry-bg)] text-[var(--accent-telemetry-fg)] border-[var(--accent-telemetry-border)] font-semibold'
                          : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-subtle)]'
                      )}
                    >
                      {rf}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto border border-[var(--border-subtle)] rounded">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-[var(--bg-elevated)] border-b border-[var(--border-subtle)] text-[var(--text-muted)] uppercase text-[10px] tracking-wider">
                    <tr>
                      <th scope="col" className="py-2.5 px-3">Machine ID</th>
                      <th scope="col" className="py-2.5 px-3">Series</th>
                      <th scope="col" className="py-2.5 px-3">Prediction</th>
                      <th scope="col" className="py-2.5 px-3">Probability</th>
                      <th scope="col" className="py-2.5 px-3">Risk Tier</th>
                      <th scope="col" className="py-2.5 px-3">Failure Mode</th>
                      <th scope="col" className="py-2.5 px-4">Operator Recommendation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)] text-[var(--text-secondary)]">
                    {paginatedRows.map((row) => (
                      <tr key={row.machine_id} className="hover:bg-[var(--bg-card-hover)] transition-colors">
                        <td className="py-2.5 px-3 font-bold text-[var(--text-primary)]">{row.machine_id}</td>
                        <td className="py-2.5 px-3">
                          <Badge variant="slate" size="sm">
                            Series {row.machine_type}
                          </Badge>
                        </td>
                        <td className="py-2.5 px-3">
                          <Badge variant={row.prediction === 1 ? 'rose' : 'emerald'} size="sm">
                            {row.prediction === 1 ? 'FAILURE (1)' : 'NOMINAL (0)'}
                          </Badge>
                        </td>
                        <td className="py-2.5 px-3 font-bold text-[var(--text-primary)] tabular-nums">
                          {(row.failure_probability * 100).toFixed(1)}%
                        </td>
                        <td className="py-2.5 px-3">
                          <RiskBadge level={row.risk_level} size="sm" />
                        </td>
                        <td className="py-2.5 px-3 text-[var(--text-primary)] font-sans">{row.primary_failure_mode}</td>
                        <td className="py-2.5 px-4 text-[var(--text-muted)] font-sans text-[11px] max-w-xs truncate">
                          {row.recommendation}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Windowed Pagination Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[var(--text-muted)] pt-1">
                <div className="flex items-center gap-2">
                  <label htmlFor="batch-page-size">Rows per window:</label>
                  <select
                    id="batch-page-size"
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setCurrentPage(1);
                    }}
                    className="bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded px-2 py-1 text-xs text-[var(--text-primary)]"
                  >
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                </div>
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    leftIcon={<ChevronLeft className="w-3.5 h-3.5" />}
                  >
                    Prev
                  </Button>
                  <span className="px-2 tabular-nums">
                    {currentPage} / {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={currentPage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};
