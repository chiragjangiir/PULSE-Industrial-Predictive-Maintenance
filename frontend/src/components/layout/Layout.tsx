import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { MachineDetailDrawer } from '../machines/MachineDetailDrawer';
import { useApp } from '../../context/AppContext';
import { cn } from '../../utils/cn';
import { CheckCircle2, AlertTriangle, AlertOctagon, Info, X } from 'lucide-react';

export const Layout: React.FC = () => {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const { toasts, removeToast } = useApp();

  return (
    <div className="flex h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-hidden font-sans">
      {/* Sidebar Navigation */}
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        onToggle={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
        isMobileOpen={isMobileOpen}
        onMobileClose={() => setIsMobileOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header */}
        <Header onMobileMenuOpen={() => setIsMobileOpen(true)} />

        {/* Scrollable Viewport */}
        <main className="flex-1 overflow-y-auto bg-[var(--bg-canvas)] p-4 sm:p-5 lg:p-6">
          <div className="max-w-7xl mx-auto space-y-5">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Slide-in Machine Inspection Drawer */}
      <MachineDetailDrawer />

      {/* Global Toast Notification Container */}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100%-2rem)] sm:w-full pointer-events-none"
      >
        {toasts.map((toast) => {
          const icons = {
            success: <CheckCircle2 className="w-4 h-4 text-[var(--status-nominal)] flex-shrink-0" />,
            warning: <AlertTriangle className="w-4 h-4 text-[var(--status-warning)] flex-shrink-0" />,
            error: <AlertOctagon className="w-4 h-4 text-[var(--status-critical)] flex-shrink-0" />,
            info: <Info className="w-4 h-4 text-[var(--accent-telemetry)] flex-shrink-0" />,
          };

          const borders = {
            success: 'border-[var(--status-nominal-border)] bg-[var(--bg-surface)]',
            warning: 'border-[var(--status-warning-border)] bg-[var(--bg-surface)]',
            error: 'border-[var(--status-critical-border)] bg-[var(--bg-surface)]',
            info: 'border-[var(--accent-telemetry-border)] bg-[var(--bg-surface)]',
          };

          return (
            <div
              key={toast.id}
              className={cn(
                'pointer-events-auto p-3 rounded border flex items-start gap-2.5 text-xs text-[var(--text-primary)]',
                borders[toast.type]
              )}
            >
              <div className="mt-0.5">{icons[toast.type]}</div>
              <div className="flex-1 leading-relaxed">{toast.message}</div>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => removeToast(toast.id)}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-0.5 transition-colors rounded"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
