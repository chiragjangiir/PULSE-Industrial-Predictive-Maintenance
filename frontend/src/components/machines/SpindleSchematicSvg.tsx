import React from 'react';

export interface SpindleSchematicSvgProps {
  machineId: string;
  speed: number;
  torque: number;
  airTemp: number;
  processTemp: number;
  toolWear: number;
}

/**
 * Engineering schematic diagram representing CNC milling spindle subsystems
 * and real-time physical envelope checks (HDF, PWF, TWF, OSF).
 */
export const SpindleSchematicSvg: React.FC<SpindleSchematicSvgProps> = ({
  machineId,
  speed,
  torque,
  airTemp,
  processTemp,
  toolWear,
}) => {
  const tempDelta = processTemp - airTemp;
  const powerW = ((speed * 2 * Math.PI) / 60) * torque;

  const isHdfAlert = tempDelta < 8.6 && speed < 1380;
  const isPwfAlert = powerW > 0 && (powerW < 3500 || powerW > 9000);
  const isTwfAlert = toolWear >= 200;
  const isTorqueHigh = torque > 65;

  const nominalStroke = 'var(--border-strong)';
  const alertStroke = 'var(--status-critical)';
  const warnStroke = 'var(--status-warning)';
  const activeStroke = 'var(--accent-telemetry)';

  const driveColor = isPwfAlert ? alertStroke : activeStroke;
  const coolingColor = isHdfAlert ? alertStroke : tempDelta < 9.2 ? warnStroke : nominalStroke;
  const toolColor = isTwfAlert ? alertStroke : toolWear >= 160 ? warnStroke : nominalStroke;
  const loadColor = isTorqueHigh ? alertStroke : torque > 55 ? warnStroke : nominalStroke;

  return (
    <div className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
      <div className="flex items-center justify-between text-[10px] font-mono text-[var(--text-muted)] mb-2">
        <span className="uppercase tracking-wider font-semibold text-[var(--text-secondary)]">
          CNC Cell Subsystem Schematic · {machineId}
        </span>
        <span>Live Envelope Mapping</span>
      </div>
      <svg
        viewBox="0 0 620 118"
        className="w-full h-24 sm:h-28"
        role="img"
        aria-label={`CNC milling spindle subsystem schematic for ${machineId}`}
      >
        {/* Connecting bus lines */}
        <line x1="150" y1="58" x2="202" y2="58" stroke={driveColor} strokeWidth="2" />
        <line x1="382" y1="58" x2="430" y2="58" stroke={toolColor} strokeWidth="2" />

        {/* Block 1: Spindle Motor Drive */}
        <rect
          x="10"
          y="20"
          width="140"
          height="76"
          rx="4"
          fill="var(--bg-surface)"
          stroke={driveColor}
          strokeWidth="1.5"
        />
        <text x="22" y="39" fill="var(--text-muted)" fontSize="9.5" fontFamily="monospace">
          SPINDLE DRIVE
        </text>
        <text x="22" y="59" fill="var(--text-primary)" fontSize="13" fontWeight="700" fontFamily="monospace">
          {speed} rpm
        </text>
        <text x="22" y="78" fill={isPwfAlert ? 'var(--status-critical-fg)' : 'var(--text-secondary)'} fontSize="10" fontFamily="monospace">
          Power: {Math.round(powerW).toLocaleString()} W
        </text>

        {/* Block 2: Cooling & Thermal Loop */}
        <rect
          x="202"
          y="20"
          width="180"
          height="76"
          rx="4"
          fill="var(--bg-surface)"
          stroke={coolingColor}
          strokeWidth="1.5"
        />
        <text x="214" y="39" fill="var(--text-muted)" fontSize="9.5" fontFamily="monospace">
          THERMAL DISSIPATION
        </text>
        <text
          x="214"
          y="59"
          fill={isHdfAlert ? 'var(--status-critical-fg)' : 'var(--text-primary)'}
          fontSize="13"
          fontWeight="700"
          fontFamily="monospace"
        >
          ΔT {tempDelta.toFixed(1)} K
        </text>
        <text x="214" y="78" fill="var(--text-secondary)" fontSize="9.5" fontFamily="monospace">
          {airTemp.toFixed(1)} K air / {processTemp.toFixed(1)} K proc
        </text>

        {/* Block 3: Cutting Head & Torque Load */}
        <rect
          x="430"
          y="20"
          width="180"
          height="76"
          rx="4"
          fill="var(--bg-surface)"
          stroke={isTwfAlert || isTorqueHigh ? alertStroke : loadColor}
          strokeWidth="1.5"
        />
        <text x="442" y="39" fill="var(--text-muted)" fontSize="9.5" fontFamily="monospace">
          CHUCK & TOOL INSERT
        </text>
        <text
          x="442"
          y="59"
          fill={isTwfAlert ? 'var(--status-critical-fg)' : 'var(--text-primary)'}
          fontSize="13"
          fontWeight="700"
          fontFamily="monospace"
        >
          Wear: {toolWear}m
        </text>
        <text x="442" y="78" fill={isTorqueHigh ? 'var(--status-critical-fg)' : 'var(--text-secondary)'} fontSize="10" fontFamily="monospace">
          Torque: {torque.toFixed(1)} Nm
        </text>
      </svg>
    </div>
  );
};
