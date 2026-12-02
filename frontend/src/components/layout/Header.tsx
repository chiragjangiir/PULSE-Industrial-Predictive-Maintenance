import React, { useState, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { cn } from '../../utils/cn';
import { Menu, Bell, RefreshCw, Sun, Moon, Database, Radio } from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface HeaderProps {
  onMobileMenuOpen: () => void;
}

export const Header: React.FC<HeaderProps> = ({ onMobileMenuOpen }) => {
  const location = useLocation();
  const { theme, toggleTheme, isDemoMode, toggleDemoMode, isBackendHealthy, refreshHealth, alerts } = useApp();
  const [timeStr, setTimeStr] = useState<string>(() => new Date().toISOString().slice(11, 19) + ' UTC');
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    const update = () => {
      setTimeStr(new Date().toISOString().slice(11, 19) + ' UTC');
    };
    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await refreshHealth();
    setTimeout(() => setIsRefreshing(false), 450);
  };

  const getPageInfo = () => {
    switch (location.pathname) {
      case '/':
        return { title: 'Fleet Command Center', category: 'Operations' };
      case '/fleet':
        return { title: 'Fleet Telemetry Monitor', category: 'Operations' };
      case '/predict':
        return { title: 'Diagnostic Sandbox', category: 'Operations' };
      case '/alerts':
        return { title: 'Maintenance & Alerts Hub', category: 'Operations' };
      case '/analytics':
        return { title: 'Analytics Studio', category: 'Machine Intelligence' };
      case '/model-lab':
        return { title: 'Model Lab & Calibration', category: 'Machine Intelligence' };
      case '/explainability':
        return { title: 'Explainability & TreeSHAP', category: 'Machine Intelligence' };
      case '/explorer':
        return { title: 'Batch Data Explorer', category: 'Machine Intelligence' };
      case '/about':
        return { title: 'Architecture & References', category: 'Documentation' };
      default:
        return { title: 'Reliability Workbench', category: 'Platform' };
    }
  };

  const pageInfo = getPageInfo();
  const unreadAlerts = alerts.filter((a) => a.status === 'ACTIVE').length;

  const sourceState = isDemoMode
    ? {
        label: 'Benchmark Replay',
        shortLabel: 'Replay',
        title: 'Offline AI4I 2020 deterministic simulation active. Click to attempt live FastAPI connection.',
        badgeClass:
          'bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)] border-[var(--status-warning-border)]',
        dotClass: 'bg-[var(--status-warning)]',
        icon: <Database className="w-3.5 h-3.5" />,
      }
    : isBackendHealthy
    ? {
        label: 'FastAPI Live',
        shortLabel: 'Live',
        title: 'Connected to FastAPI inference backend. Click to switch to offline benchmark replay.',
        badgeClass:
          'bg-[var(--status-nominal-bg)] text-[var(--status-nominal-fg)] border-[var(--status-nominal-border)]',
        dotClass: 'bg-[var(--status-nominal)]',
        icon: <Radio className="w-3.5 h-3.5" />,
      }
    : {
        label: 'API Offline · Replay',
        shortLabel: 'Fallback',
        title: 'FastAPI backend unreachable; falling back to verified offline physics simulation. Click to lock Replay mode.',
        badgeClass:
          'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-strong)]',
        dotClass: 'bg-[var(--status-warning)]',
        icon: <Database className="w-3.5 h-3.5" />,
      };

  return (
    <header className="h-14 bg-[var(--bg-surface)] border-b border-[var(--border-subtle)] px-3 sm:px-5 flex items-center justify-between gap-2 z-30 select-none">
      {/* Left: Mobile Toggle & Breadcrumbs */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onMobileMenuOpen}
          className="lg:hidden p-2 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] transition-colors"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex flex-col min-w-0">
          <div className="hidden sm:flex items-center gap-1.5 text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-wider">
            <span>PULSE</span>
            <span aria-hidden="true">/</span>
            <span className="truncate">{pageInfo.category}</span>
          </div>
          <h1 className="text-sm sm:text-base font-semibold text-[var(--text-primary)] tracking-tight leading-tight truncate">
            {pageInfo.title}
          </h1>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2 flex-shrink-0">
        {/* Accurate UTC Clock */}
        <div
          className="hidden xl:flex items-center gap-1.5 px-2.5 py-1 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[11px] font-mono text-[var(--text-secondary)]"
          title="Coordinated Universal Time"
        >
          <span
            className={cn('w-1.5 h-1.5 rounded-full', sourceState.dotClass)}
            aria-hidden="true"
          />
          <span className="tabular-nums tracking-wide">{timeStr}</span>
        </div>

        {/* Unified Telemetry Source Control */}
        <button
          type="button"
          onClick={toggleDemoMode}
          title={sourceState.title}
          aria-label={`Telemetry source: ${sourceState.label}. Click to toggle simulation mode.`}
          className={cn(
            'flex items-center gap-1.5 px-2.5 py-1.5 rounded border text-xs font-mono font-medium transition-colors',
            sourceState.badgeClass
          )}
        >
          {sourceState.icon}
          <span className="hidden sm:inline">{sourceState.label}</span>
          <span className="sm:hidden">{sourceState.shortLabel}</span>
        </button>

        {/* Theme Switcher */}
        <button
          type="button"
          onClick={toggleTheme}
          title={theme === 'light' ? 'Switch to Control-Room Dark mode' : 'Switch to Plant Light mode'}
          aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] text-xs font-mono transition-colors"
        >
          {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
          <span className="hidden md:inline">{theme === 'light' ? 'Dark' : 'Light'}</span>
        </button>

        {/* Manual Refresh Button */}
        <button
          type="button"
          onClick={handleRefresh}
          disabled={isRefreshing}
          className="p-2 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] border border-[var(--border-subtle)] transition-colors"
          title="Check backend telemetry connection"
          aria-label="Refresh telemetry connection status"
        >
          <RefreshCw className={cn('w-4 h-4', isRefreshing && 'animate-spin text-[var(--accent-telemetry)]')} />
        </button>

        {/* Alerts Bell */}
        <Link
          to="/alerts"
          className="relative p-2 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] border border-[var(--border-subtle)] transition-colors"
          title="Maintenance Alerts Hub"
          aria-label={`Maintenance Alerts: ${unreadAlerts} active`}
        >
          <Bell className="w-4 h-4" />
          {unreadAlerts > 0 && (
            <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-[2px] bg-[var(--status-critical)] text-[10px] font-mono font-bold text-white flex items-center justify-center">
              {unreadAlerts}
            </span>
          )}
        </Link>
      </div>
    </header>
  );
};
