import React from 'react';
import { NavLink } from 'react-router-dom';
import { cn } from '../../utils/cn';
import { Tooltip } from '../ui/Tooltip';
import {
  LayoutDashboard,
  Cpu,
  Layers,
  BarChart3,
  FlaskConical,
  Sparkles,
  AlertTriangle,
  FileSpreadsheet,
  Info,
  ChevronLeft,
  ChevronRight,
  Server,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface SidebarProps {
  isCollapsed: boolean;
  onToggle: () => void;
  isMobileOpen: boolean;
  onMobileClose: () => void;
}

interface NavItem {
  name: string;
  path: string;
  icon: React.ReactNode;
  badge?: string | number;
}

interface NavGroup {
  group: string;
  items: NavItem[];
}

export const Sidebar: React.FC<SidebarProps> = ({
  isCollapsed,
  onToggle,
  isMobileOpen,
  onMobileClose,
}) => {
  const { isDemoMode, isBackendHealthy, alerts } = useApp();
  const activeAlertsCount = alerts.filter((a) => a.status === 'ACTIVE').length;

  const navGroups: NavGroup[] = [
    {
      group: 'Operations',
      items: [
        { name: 'Command Center', path: '/', icon: <LayoutDashboard className="w-4 h-4" /> },
        { name: 'Fleet Monitor', path: '/fleet', icon: <Layers className="w-4 h-4" /> },
        { name: 'Predict & Diagnose', path: '/predict', icon: <Cpu className="w-4 h-4" /> },
        {
          name: 'Maintenance Alerts',
          path: '/alerts',
          icon: <AlertTriangle className="w-4 h-4" />,
          badge: activeAlertsCount > 0 ? activeAlertsCount : undefined,
        },
      ],
    },
    {
      group: 'Machine Intelligence',
      items: [
        { name: 'Analytics Studio', path: '/analytics', icon: <BarChart3 className="w-4 h-4" /> },
        { name: 'Model Lab & Eval', path: '/model-lab', icon: <FlaskConical className="w-4 h-4" /> },
        { name: 'Explainability & SHAP', path: '/explainability', icon: <Sparkles className="w-4 h-4" /> },
        { name: 'Batch Data Explorer', path: '/explorer', icon: <FileSpreadsheet className="w-4 h-4" /> },
      ],
    },
    {
      group: 'Documentation',
      items: [{ name: 'Project & References', path: '/about', icon: <Info className="w-4 h-4" /> }],
    },
  ];

  return (
    <>
      {/* Mobile Scrim */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-[var(--bg-scrim)] z-40 lg:hidden"
          onClick={onMobileClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container */}
      <aside
        aria-label="Primary application navigation"
        className={cn(
          'fixed lg:static top-0 bottom-0 left-0 z-50 flex flex-col bg-[var(--bg-surface)] border-r border-[var(--border-subtle)] transition-all duration-200 select-none',
          isCollapsed ? 'w-16' : 'w-60',
          isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
      >
        {/* Brand Header */}
        <div className="h-14 flex items-center justify-between px-3.5 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
          <div className="flex items-center gap-2.5 overflow-hidden">
            {/* Custom Industrial Waveform Emblem */}
            <div className="w-8 h-8 rounded bg-[#0F172A] border border-slate-700 flex items-center justify-center flex-shrink-0">
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" aria-hidden="true">
                <path
                  d="M2 13H6.5L9 6.5L12.5 18.5L15.8 10L17.6 13H22"
                  stroke="#38BDF8"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <circle cx="17.6" cy="13" r="1.6" fill="#F59E0B" />
              </svg>
            </div>
            {!isCollapsed && (
              <div className="flex flex-col min-w-0">
                <span className="font-mono text-sm font-bold tracking-wider text-[var(--text-primary)] leading-tight">
                  PULSE
                </span>
                <span className="text-[10px] text-[var(--text-muted)] font-mono tracking-wider uppercase truncate">
                  Reliability Workbench
                </span>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={!isCollapsed}
            aria-label={isCollapsed ? 'Expand sidebar navigation' : 'Collapse sidebar navigation'}
            className="hidden lg:flex p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] transition-colors"
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-5">
          {navGroups.map((group) => (
            <div key={group.group} className="space-y-1">
              {!isCollapsed && (
                <div className="px-2.5 text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)] mb-1.5 font-semibold">
                  {group.group}
                </div>
              )}
              {group.items.map((item) => {
                const linkEl = (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={onMobileClose}
                    aria-label={item.name}
                    className={({ isActive }) =>
                      cn(
                        'w-full flex items-center gap-2.5 px-2.5 py-2 text-xs font-medium rounded transition-colors relative',
                        isCollapsed && 'justify-center px-0',
                        isActive
                          ? 'bg-[var(--accent-telemetry-bg)] text-[var(--accent-telemetry-fg)] border-l-2 border-l-[var(--accent-telemetry)] font-semibold'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] border border-transparent'
                      )
                    }
                  >
                    <span className="flex-shrink-0">{item.icon}</span>
                    {!isCollapsed && <span className="truncate">{item.name}</span>}
                    {item.badge !== undefined && !isCollapsed && (
                      <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded-[2px] font-mono font-semibold bg-[var(--status-critical-bg)] text-[var(--status-critical-fg)] border border-[var(--status-critical-border)]">
                        {item.badge}
                      </span>
                    )}
                    {isCollapsed && item.badge !== undefined && (
                      <span
                        className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[var(--status-critical)]"
                        aria-label={`${item.badge} active alerts`}
                      />
                    )}
                  </NavLink>
                );

                return isCollapsed ? (
                  <Tooltip key={item.path} content={item.name} position="right" className="w-full">
                    {linkEl}
                  </Tooltip>
                ) : (
                  linkEl
                );
              })}
            </div>
          ))}
        </nav>

        {/* Backend Connectivity Status Footer */}
        <div className="p-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]">
          <div
            className={cn(
              'rounded p-2 border flex items-center gap-2 transition-colors',
              isCollapsed && 'justify-center',
              isDemoMode
                ? 'bg-[var(--status-warning-bg)] border-[var(--status-warning-border)] text-[var(--status-warning-fg)]'
                : isBackendHealthy
                ? 'bg-[var(--status-nominal-bg)] border-[var(--status-nominal-border)] text-[var(--status-nominal-fg)]'
                : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
            )}
          >
            <Server className="w-4 h-4 flex-shrink-0" />
            {!isCollapsed && (
              <div className="flex flex-col min-w-0">
                <span className="text-[10px] font-mono font-semibold uppercase tracking-wider truncate">
                  {isDemoMode
                    ? 'BENCHMARK REPLAY'
                    : isBackendHealthy
                    ? 'FASTAPI CONNECTED'
                    : 'BACKEND OFFLINE'}
                </span>
                <span className="text-[10px] text-[var(--text-muted)] font-mono truncate">
                  {isDemoMode
                    ? 'AI4I 2020 Domain Sim'
                    : isBackendHealthy
                    ? 'v1.2.0 Calibrated'
                    : 'Mock physics fallback'}
                </span>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};
