import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { RiskBadge, Badge } from '../components/ui/Badge';
import { Progress } from '../components/ui/Progress';
import { Tooltip } from '../components/ui/Tooltip';
import { Disclosure } from '../components/ui/Disclosure';
import { SpindleSchematicSvg } from '../components/machines/SpindleSchematicSvg';
import { pulseApi } from '../services/api/pulseApi';
import { useApp } from '../context/AppContext';
import { PredictionRequest, PredictionResponse } from '../types/api';
import { formatTemperature } from '../utils/formatters';
import {
  Cpu,
  Info,
  CheckCircle2,
  AlertTriangle,
  Play,
  RotateCcw,
  ClipboardCheck,
} from 'lucide-react';
import { cn } from '../utils/cn';

interface HybridParamProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (val: number) => void;
  formattedDisplay: string;
  leftCaption: string;
  centerCaption: string;
  rightCaption: string;
  centerAlert?: boolean;
  valueAlert?: boolean;
}

const HybridTelemetryControl: React.FC<HybridParamProps> = ({
  id,
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
  formattedDisplay,
  leftCaption,
  centerCaption,
  rightCaption,
  centerAlert,
  valueAlert,
}) => {
  const handleNumericChange = (raw: string) => {
    const parsed = parseFloat(raw);
    if (!Number.isNaN(parsed)) {
      onChange(Math.min(max, Math.max(min, parsed)));
    }
  };

  return (
    <div className="space-y-2 p-3 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <label htmlFor={`${id}-range`} className="font-medium text-[var(--text-primary)]">
          {label}
        </label>
        <div className="flex items-center gap-2">
          <span
            className={cn(
              'font-mono font-semibold tabular-nums',
              valueAlert ? 'text-[var(--status-critical)]' : 'text-[var(--accent-telemetry-fg)]'
            )}
          >
            {formattedDisplay}
          </span>
          <div className="flex items-center border border-[var(--border-strong)] rounded bg-[var(--bg-input)]">
            <input
              id={`${id}-number`}
              name={`${id}Number`}
              aria-label={`${label} exact numeric input (${unit})`}
              type="number"
              min={min}
              max={max}
              step={step}
              value={value}
              onChange={(e) => handleNumericChange(e.target.value)}
              className="w-20 px-2 py-0.5 text-xs font-mono text-[var(--text-primary)] bg-transparent focus:outline-none tabular-nums"
            />
            <span className="pr-2 text-[10px] font-mono text-[var(--text-muted)]">{unit}</span>
          </div>
        </div>
      </div>

      <input
        id={`${id}-range`}
        name={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={`${value} ${unit}`}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full cursor-pointer"
      />

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[10px] font-mono text-[var(--text-muted)] tabular-nums">
        <span>{leftCaption}</span>
        <span className={cn('text-center', centerAlert && 'text-[var(--status-critical)] font-bold')}>
          {centerCaption}
        </span>
        <span>{rightCaption}</span>
      </div>
    </div>
  );
};

export const PredictPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { dispatchWorkOrder } = useApp();

  const [machineId, setMachineId] = useState<string>(searchParams.get('id') || 'MCH-SIM-01');
  const [machineType, setMachineType] = useState<'L' | 'M' | 'H'>(
    (searchParams.get('type') as 'L' | 'M' | 'H') || 'M'
  );
  const [airTemp, setAirTemp] = useState<number>(parseFloat(searchParams.get('air') || '298.5'));
  const [processTemp, setProcessTemp] = useState<number>(parseFloat(searchParams.get('proc') || '308.8'));
  const [rotationalSpeed, setRotationalSpeed] = useState<number>(
    parseFloat(searchParams.get('speed') || '1510')
  );
  const [torque, setTorque] = useState<number>(parseFloat(searchParams.get('torque') || '42.0'));
  const [toolWear, setToolWear] = useState<number>(parseFloat(searchParams.get('wear') || '115'));

  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<PredictionResponse | null>(null);
  const [isSimulatedResponse, setIsSimulatedResponse] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [dispatchedWorkOrder, setDispatchedWorkOrder] = useState<string | null>(null);
  const [showPhysicsDetails, setShowPhysicsDetails] = useState(false);

  const tempDiff = parseFloat((processTemp - airTemp).toFixed(1));
  const powerW = Math.round(((rotationalSpeed * 2 * Math.PI) / 60) * torque);
  const overstrainProduct = Math.round(toolWear * torque);
  const osfLimit = machineType === 'L' ? 11000 : machineType === 'M' ? 12000 : 13000;

  const runPrediction = async () => {
    setIsLoading(true);
    setErrorMsg(null);
    setDispatchedWorkOrder(null);
    try {
      const payload: PredictionRequest = {
        machine_id: machineId,
        machine_type: machineType,
        air_temperature: airTemp,
        process_temperature: processTemp,
        rotational_speed: rotationalSpeed,
        torque: torque,
        tool_wear: toolWear,
      };
      const res = await pulseApi.predict(payload);
      setResult(res.data);
      setIsSimulatedResponse(res.isSimulated);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Prediction execution failed.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    runPrediction();
  }, []);

  const applyPreset = (preset: 'nominal' | 'twf' | 'hdf' | 'pwf' | 'osf') => {
    setDispatchedWorkOrder(null);
    if (preset === 'nominal') {
      setMachineType('M');
      setAirTemp(298.2);
      setProcessTemp(308.6);
      setRotationalSpeed(1530);
      setTorque(39.5);
      setToolWear(65);
    } else if (preset === 'twf') {
      setMachineType('L');
      setAirTemp(299.1);
      setProcessTemp(309.4);
      setRotationalSpeed(1480);
      setTorque(46.0);
      setToolWear(218);
    } else if (preset === 'hdf') {
      setMachineType('L');
      setAirTemp(302.5);
      setProcessTemp(310.2);
      setRotationalSpeed(1320);
      setTorque(54.0);
      setToolWear(140);
    } else if (preset === 'pwf') {
      setMachineType('H');
      setAirTemp(298.0);
      setProcessTemp(308.2);
      setRotationalSpeed(1210);
      setTorque(74.5);
      setToolWear(90);
    } else if (preset === 'osf') {
      setMachineType('L');
      setAirTemp(299.0);
      setProcessTemp(309.5);
      setRotationalSpeed(1400);
      setTorque(68.0);
      setToolWear(190);
    }
  };

  const handleDispatchTicket = () => {
    if (!result) return;
    const { workOrderId } = dispatchWorkOrder({
      machineId: result.machine_id,
      riskScore: result.failure_probability,
      failureMode: result.primary_failure_mode,
      message: `Diagnostic Sandbox inference (${(result.failure_probability * 100).toFixed(1)}%): ${result.primary_failure_mode} (ΔT=${tempDiff}K, Power=${powerW}W, Wear=${toolWear}min).`,
      suggestedAction: result.recommendation,
    });
    setDispatchedWorkOrder(workOrderId);
  };

  return (
    <div className="space-y-5">
      {/* Fault Injection Workbench Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-4 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)]">
        <div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)] flex items-center gap-2">
            <Cpu className="w-4 h-4 text-[var(--accent-telemetry)]" />
            Interactive Machine Diagnostic Sandbox
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Inject operating presets or dial exact sensor setpoints against calibrated failure boundaries.
          </p>
        </div>

        {/* Segmented Fault Injection Controls */}
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Failure scenario presets">
          <span className="text-[10px] font-mono uppercase text-[var(--text-muted)] mr-1">Fault Inject:</span>
          <Button variant="secondary" size="sm" onClick={() => applyPreset('nominal')}>
            Nominal
          </Button>
          <Button variant="outline" size="sm" onClick={() => applyPreset('twf')}>
            Tool Wear (TWF)
          </Button>
          <Button variant="outline" size="sm" onClick={() => applyPreset('hdf')}>
            Heat Deficit (HDF)
          </Button>
          <Button variant="outline" size="sm" onClick={() => applyPreset('pwf')}>
            Power Anomaly (PWF)
          </Button>
          <Button variant="outline" size="sm" onClick={() => applyPreset('osf')}>
            Overstrain (OSF)
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Telemetry Parameter Bench (7 cols) */}
        <div className="lg:col-span-7">
          <Card>
            <CardHeader className="flex-wrap">
              <div>
                <CardTitle>Spindle Telemetry Parameters</CardTitle>
                <CardDescription>
                  Use range sliders or enter exact engineering setpoints directly
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                aria-pressed={showPhysicsDetails}
                onClick={() => setShowPhysicsDetails((prev) => !prev)}
              >
                {showPhysicsDetails ? 'Hide Physics Limits' : 'Physics Limits'}
              </Button>
            </CardHeader>

            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  id="predict-machine-id"
                  name="machineId"
                  label="Machine Identifier"
                  value={machineId}
                  onChange={(e) => setMachineId(e.target.value)}
                  placeholder="e.g. MCH-4021"
                />

                <div>
                  <label
                    htmlFor="predict-machine-type"
                    className="block text-xs font-mono text-[var(--text-secondary)] mb-1.5 font-medium flex items-center justify-between"
                  >
                    <span>Machine Variant Type</span>
                    <Tooltip content="L=Low Quality (OSF > 11,000), M=Medium (> 12,000), H=High (> 13,000)">
                      <Info className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                    </Tooltip>
                  </label>
                  <select
                    id="predict-machine-type"
                    name="machineType"
                    value={machineType}
                    onChange={(e) => setMachineType(e.target.value as 'L' | 'M' | 'H')}
                    className="w-full bg-[var(--bg-input)] border border-[var(--border-subtle)] rounded px-3 py-2 text-sm text-[var(--text-primary)] font-mono focus:border-[var(--border-focus)]"
                  >
                    <option value="L">L-Series (Low Variant · 50% fleet)</option>
                    <option value="M">M-Series (Medium Variant · 30% fleet)</option>
                    <option value="H">H-Series (High Variant · 20% fleet)</option>
                  </select>
                </div>
              </div>

              {/* Air Temperature (Bug fixed: Kelvin + °C) */}
              <HybridTelemetryControl
                id="air-temp"
                label="Air Temperature (Ambient)"
                value={airTemp}
                min={295.0}
                max={305.0}
                step={0.1}
                unit="K"
                onChange={setAirTemp}
                formattedDisplay={formatTemperature(airTemp, true)}
                leftCaption="295.0 K"
                centerCaption={showPhysicsDetails ? 'Ambient Envelope: 295–305 K' : ''}
                rightCaption="305.0 K"
              />

              {/* Process Temperature */}
              <HybridTelemetryControl
                id="process-temp"
                label="Process Temperature (Workpiece)"
                value={processTemp}
                min={305.0}
                max={315.0}
                step={0.1}
                unit="K"
                onChange={setProcessTemp}
                formattedDisplay={formatTemperature(processTemp, true)}
                leftCaption="305.0 K"
                centerCaption={
                  showPhysicsDetails
                    ? `ΔT: ${tempDiff} K ${tempDiff < 8.6 ? '(HDF Trip < 8.6K)' : '(Safe ≥ 8.6K)'}`
                    : ''
                }
                rightCaption="315.0 K"
                centerAlert={showPhysicsDetails && tempDiff < 8.6}
                valueAlert={tempDiff < 8.6}
              />

              {/* Rotational Speed */}
              <HybridTelemetryControl
                id="rotational-speed"
                label="Rotational Speed (Spindle)"
                value={rotationalSpeed}
                min={1150}
                max={2900}
                step={10}
                unit="rpm"
                onChange={(val) => setRotationalSpeed(Math.round(val))}
                formattedDisplay={`${rotationalSpeed} rpm`}
                leftCaption="1,150 rpm"
                centerCaption={
                  showPhysicsDetails ? `Power: ${powerW.toLocaleString()} W (3.5k–9.0k W)` : ''
                }
                rightCaption="2,900 rpm"
                centerAlert={showPhysicsDetails && (powerW < 3500 || powerW > 9000)}
                valueAlert={rotationalSpeed < 1380 && tempDiff < 8.6}
              />

              {/* Load Torque */}
              <HybridTelemetryControl
                id="load-torque"
                label="Load Torque"
                value={torque}
                min={3.0}
                max={80.0}
                step={0.5}
                unit="Nm"
                onChange={setTorque}
                formattedDisplay={`${torque.toFixed(1)} Nm`}
                leftCaption="3.0 Nm"
                centerCaption={
                  showPhysicsDetails
                    ? `Stress: ${overstrainProduct.toLocaleString()} / ${osfLimit.toLocaleString()}`
                    : ''
                }
                rightCaption="80.0 Nm"
                centerAlert={showPhysicsDetails && overstrainProduct > osfLimit}
                valueAlert={torque > 65}
              />

              {/* Cumulative Tool Wear */}
              <HybridTelemetryControl
                id="tool-wear"
                label="Cumulative Tool Wear"
                value={toolWear}
                min={0}
                max={260}
                step={1}
                unit="min"
                onChange={(val) => setToolWear(Math.round(val))}
                formattedDisplay={`${toolWear} min${toolWear >= 200 ? ' (CRITICAL)' : ''}`}
                leftCaption="0 min"
                centerCaption={showPhysicsDetails ? 'Warning: 160 min · Limit: 200 min' : ''}
                rightCaption="260 min"
                centerAlert={showPhysicsDetails && toolWear >= 200}
                valueAlert={toolWear >= 200}
              />
            </CardContent>

            <CardFooter>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<RotateCcw className="w-4 h-4" />}
                onClick={() => applyPreset('nominal')}
              >
                Reset Default
              </Button>
              <Button
                variant="primary"
                size="md"
                isLoading={isLoading}
                leftIcon={<Play className="w-4 h-4" />}
                onClick={runPrediction}
              >
                Execute Prediction Inference
              </Button>
            </CardFooter>
          </Card>
        </div>

        {/* Right: Flattened Inference Decision & Action Panel (5 cols) */}
        <div className="lg:col-span-5 space-y-5">
          <Card
            glow={
              result?.risk_level === 'CRITICAL'
                ? 'red'
                : result?.risk_level === 'HIGH'
                ? 'amber'
                : 'none'
            }
          >
            <CardHeader>
              <div>
                <CardTitle>Inference Prediction Output</CardTitle>
                <CardDescription>
                  {isSimulatedResponse
                    ? 'Simulated AI4I 2020 Physics Pipeline'
                    : 'Live FastAPI Gradient Boosting Endpoint'}
                </CardDescription>
              </div>
              {result && <RiskBadge level={result.risk_level} />}
            </CardHeader>

            <CardContent className="p-0 divide-y divide-[var(--border-subtle)]">
              {errorMsg && (
                <div className="p-4 bg-[var(--status-critical-bg)] text-xs text-[var(--status-critical-fg)]">
                  {errorMsg}
                </div>
              )}

              {result && (
                <>
                  {/* Decision Status Section */}
                  <div className="p-4 space-y-3">
                    <div
                      className={cn(
                        'p-3.5 rounded border flex items-center gap-3',
                        result.prediction === 1
                          ? 'bg-[var(--status-critical-bg)] border-[var(--status-critical-border)] text-[var(--status-critical-fg)]'
                          : 'bg-[var(--status-nominal-bg)] border-[var(--status-nominal-border)] text-[var(--status-nominal-fg)]'
                      )}
                    >
                      {result.prediction === 1 ? (
                        <AlertTriangle className="w-5 h-5 flex-shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                      )}
                      <div>
                        <span className="font-mono text-xs font-bold uppercase tracking-wider block">
                          {result.prediction === 1 ? 'PREDICTED MACHINE FAILURE' : 'PREDICTED NOMINAL'}
                        </span>
                        <span className="text-xs font-medium mt-0.5 block">{result.primary_failure_mode}</span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs font-mono">
                        <span className="text-[var(--text-muted)]">Failure Probability</span>
                        <span className="font-bold text-[var(--text-primary)] text-sm tabular-nums">
                          {(result.failure_probability * 100).toFixed(1)}%
                        </span>
                      </div>
                      <Progress
                        value={result.failure_probability * 100}
                        threshold={result.threshold_used * 100}
                        variant="risk"
                        size="lg"
                      />
                      <div className="flex justify-between text-[10px] font-mono text-[var(--text-muted)]">
                        <span>Low (0–20%)</span>
                        <span className="text-[var(--status-critical-fg)] font-semibold">
                          Cutoff τ: {(result.threshold_used * 100).toFixed(0)}%
                        </span>
                        <span>Critical (70–100%)</span>
                      </div>
                    </div>
                  </div>

                  {/* Operational Recommendation & Persisted Work Order */}
                  <div className="p-4 space-y-3">
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)] font-semibold block">
                        Recommended Operator Action
                      </span>
                      <p className="text-xs text-[var(--text-primary)] leading-relaxed mt-1">
                        {result.recommendation}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
                      {dispatchedWorkOrder ? (
                        <>
                          <Badge variant="emerald" size="sm">
                            {dispatchedWorkOrder} Queued in Alerts
                          </Badge>
                          <Link to="/alerts">
                            <Button variant="outline" size="sm">
                              Open Alerts Hub
                            </Button>
                          </Link>
                        </>
                      ) : (
                        <>
                          <span className="text-[11px] font-mono text-[var(--text-muted)]">
                            Creates persisted alert ticket
                          </span>
                          <Button
                            variant="secondary"
                            size="sm"
                            leftIcon={<ClipboardCheck className="w-3.5 h-3.5" />}
                            onClick={handleDispatchTicket}
                          >
                            Dispatch Maintenance Ticket
                          </Button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Subtle Progressive Disclosure: Schematic + SHAP Driver Attribution */}
                  <div className="p-4">
                    <Disclosure
                      title="Technical Breakdown: Subsystem Schematic & Driver Weights"
                      summary="SHAP Δ & Cell Map"
                    >
                      <div className="p-3.5 space-y-4">
                        <SpindleSchematicSvg
                          machineId={machineId}
                          speed={rotationalSpeed}
                          torque={torque}
                          airTemp={airTemp}
                          processTemp={processTemp}
                          toolWear={toolWear}
                        />

                        {result.feature_contributions && result.feature_contributions.length > 0 && (
                          <div className="space-y-2">
                            <span className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)] font-semibold block">
                              Local Feature Attributions (SHAP Marginal Delta)
                            </span>
                            <div className="divide-y divide-[var(--border-subtle)] border border-[var(--border-subtle)] rounded">
                              {result.feature_contributions.map((fc, i) => {
                                const isPositive = fc.contribution > 0;
                                const pct = Math.min(100, Math.abs(fc.contribution) * 240);
                                return (
                                  <div key={i} className="p-2.5 text-xs space-y-1 bg-[var(--bg-surface)]">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="font-medium text-[var(--text-primary)] truncate">
                                        {fc.feature}
                                      </span>
                                      <span
                                        className={cn(
                                          'font-mono font-bold tabular-nums',
                                          isPositive ? 'text-[var(--status-critical)]' : 'text-[var(--status-nominal)]'
                                        )}
                                      >
                                        {isPositive
                                          ? `+${(fc.contribution * 100).toFixed(1)}%`
                                          : `${(fc.contribution * 100).toFixed(1)}%`}
                                      </span>
                                    </div>
                                    <div className="w-full h-1.5 bg-[var(--bg-subtle)] rounded-[2px] overflow-hidden">
                                      <div
                                        className={cn(
                                          'h-full',
                                          isPositive ? 'bg-[var(--status-critical)]' : 'bg-[var(--status-nominal)]'
                                        )}
                                        style={{ width: `${pct}%` }}
                                      />
                                    </div>
                                    <div className="text-[10px] font-mono text-[var(--text-muted)] truncate">
                                      {fc.description}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    </Disclosure>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
