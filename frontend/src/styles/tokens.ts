/**
 * PULSE Design System Tokens
 * High-Performance Industrial Reliability Workbench (ISA-101 / IEC 62682 aligned)
 *
 * Canonical TypeScript registry mirroring CSS variables in src/index.css.
 * Includes both active Control-Room Dark Slate tokens and validated
 * Light Cool-Gray Engineering tokens for theme-agnostic component authoring.
 */

export type ThemeMode = 'dark' | 'light';

export const THEME_TOKENS = {
  dark: {
    bgCanvas: '#0b0e14',
    bgSurface: '#111622',
    bgElevated: '#161d2b',
    bgHover: '#1c2537',
    bgInput: '#0a0d13',
    borderSubtle: '#212c40',
    borderStrong: '#2e3d58',
    borderFocus: '#38bdf8',
    textPrimary: '#f1f5f9',
    textSecondary: '#cbd5e1',
    textMuted: '#94a3b8',
    statusCritical: '#ef4444',
    statusWarning: '#f59e0b',
    statusNominal: '#10b981',
    accentTelemetry: '#38bdf8',
  },
  light: {
    bgCanvas: '#f1f4f8',
    bgSurface: '#ffffff',
    bgElevated: '#f8fafc',
    bgHover: '#e9eff6',
    bgInput: '#ffffff',
    borderSubtle: '#d8e0ea',
    borderStrong: '#b6c2d1',
    borderFocus: '#0284c7',
    textPrimary: '#0f172a',
    textSecondary: '#334155',
    textMuted: '#64748b',
    statusCritical: '#dc2626',
    statusWarning: '#d97706',
    statusNominal: '#059669',
    accentTelemetry: '#0284c7',
  },
} as const;

export const TYPOGRAPHY_SCALE = {
  fontSans: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  fontMono: '"IBM Plex Mono", ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace',
  scale: {
    display: { size: '20px', lineHeight: '28px', letterSpacing: '-0.02em' },
    kpi: { size: '18px', lineHeight: '24px', letterSpacing: '-0.01em' },
    section: { size: '14px', lineHeight: '20px', letterSpacing: '0em' },
    body: { size: '12px', lineHeight: '18px', letterSpacing: '0em' },
    telemetry: { size: '11px', lineHeight: '16px', letterSpacing: '0.01em' },
    micro: { size: '10px', lineHeight: '14px', letterSpacing: '0.04em' },
  },
} as const;

export const SPACING_SCALE = {
  1: '4px',
  2: '8px',
  3: '12px',
  4: '16px',
  5: '20px',
  6: '24px',
} as const;

export const RADIUS_SYSTEM = {
  xs: '2px',
  sm: '4px',
  md: '4px',
  lg: '4px',
} as const;
