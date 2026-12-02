import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { HealthResponse, AlertItem, FailureType } from '../types/api';
import { pulseApi } from '../services/api/pulseApi';
import { mockAlerts, FleetMachineRecord } from '../services/mock/mockData';
import { ThemeMode } from '../styles/tokens';

interface Toast {
  id: string;
  type: 'success' | 'warning' | 'error' | 'info';
  message: string;
}

export interface DispatchWorkOrderInput {
  machineId: string;
  riskScore: number;
  failureMode: FailureType;
  message: string;
  suggestedAction: string;
}

export interface ResolveAlertMetadata {
  workOrderId?: string;
  operatorNote?: string;
}

interface AppContextType {
  theme: ThemeMode;
  toggleTheme: () => void;
  isDemoMode: boolean;
  toggleDemoMode: () => void;
  isBackendHealthy: boolean;
  healthData: HealthResponse | null;
  refreshHealth: () => Promise<void>;
  alerts: AlertItem[];
  acknowledgeAlert: (id: string) => void;
  resolveAlert: (id: string, metadata?: ResolveAlertMetadata) => void;
  dispatchWorkOrder: (input: DispatchWorkOrderInput) => { alertId: string; workOrderId: string };
  selectedMachine: FleetMachineRecord | null;
  setSelectedMachine: (m: FleetMachineRecord | null) => void;
  toasts: Toast[];
  addToast: (message: string, type?: 'success' | 'warning' | 'error' | 'info') => void;
  removeToast: (id: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = localStorage.getItem('pulse_theme');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // ignore storage errors
  }
  return 'light';
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(pulseApi.isDemoMode());
  const [isBackendHealthy, setIsBackendHealthy] = useState<boolean>(false);
  const [healthData, setHealthData] = useState<HealthResponse | null>(null);
  const [alerts, setAlerts] = useState<AlertItem[]>(() => {
    try {
      const saved = localStorage.getItem('pulse_alerts');
      return saved ? JSON.parse(saved) : mockAlerts;
    } catch {
      return mockAlerts;
    }
  });
  const [selectedMachine, setSelectedMachine] = useState<FleetMachineRecord | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    root.classList.toggle('dark', theme === 'dark');
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0b0e14' : '#eef2f6');
    }
    try {
      localStorage.setItem('pulse_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const addToast = useCallback(
    (message: string, type: 'success' | 'warning' | 'error' | 'info' = 'info') => {
      const id = Math.random().toString(36).substring(2, 9);
      setToasts((prev) => [...prev, { id, type, message }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshHealth = useCallback(async () => {
    try {
      const res = await pulseApi.getHealth();
      setHealthData(res.data);
      setIsBackendHealthy(!res.isSimulated);
    } catch {
      setIsBackendHealthy(false);
    }
  }, []);

  useEffect(() => {
    refreshHealth();
    const interval = setInterval(refreshHealth, 30000);
    return () => clearInterval(interval);
  }, [isDemoMode, refreshHealth]);

  const toggleDemoMode = () => {
    const next = !isDemoMode;
    pulseApi.setDemoMode(next);
    setIsDemoMode(next);
    addToast(
      next
        ? 'Offline Benchmark Replay activated (AI4I 2020 domain physics)'
        : 'Live FastAPI endpoint mode enabled (falls back to mock if offline)',
      'info'
    );
    refreshHealth();
  };

  const persistAlerts = (updated: AlertItem[]) => {
    try {
      localStorage.setItem('pulse_alerts', JSON.stringify(updated));
    } catch {
      // ignore storage errors
    }
  };

  const acknowledgeAlert = (id: string) => {
    setAlerts((prev) => {
      const updated = prev.map((a) => (a.id === id ? { ...a, status: 'ACKNOWLEDGED' as const } : a));
      persistAlerts(updated);
      return updated;
    });
    addToast(`Alert ${id} acknowledged by operator`, 'warning');
  };

  const resolveAlert = (id: string, metadata?: ResolveAlertMetadata) => {
    setAlerts((prev) => {
      const updated = prev.map((a) =>
        a.id === id
          ? {
              ...a,
              status: 'RESOLVED' as const,
              work_order_id: metadata?.workOrderId || a.work_order_id,
              resolution_note: metadata?.operatorNote || a.resolution_note,
            }
          : a
      );
      persistAlerts(updated);
      return updated;
    });
    addToast(
      metadata?.workOrderId
        ? `Alert ${id} resolved under ${metadata.workOrderId}`
        : `Alert ${id} marked as resolved`,
      'success'
    );
  };

  const dispatchWorkOrder = (input: DispatchWorkOrderInput) => {
    const suffix = String(Math.floor(1000 + Math.random() * 8999));
    const workOrderId = `WO-${suffix}`;
    const alertId = `ALT-${suffix}`;
    const severity: AlertItem['severity'] =
      input.riskScore >= 0.7 ? 'CRITICAL' : input.riskScore >= 0.42 ? 'HIGH' : input.riskScore >= 0.2 ? 'MEDIUM' : 'INFO';

    const newItem: AlertItem = {
      id: alertId,
      machine_id: input.machineId,
      severity,
      predicted_risk: input.riskScore,
      failure_mode: input.failureMode,
      message: input.message,
      timestamp: new Date().toISOString(),
      status: 'ACKNOWLEDGED',
      suggested_action: input.suggestedAction,
      work_order_id: workOrderId,
      resolution_note: 'Work order dispatched from Reliability Workbench',
    };

    setAlerts((prev) => {
      const updated = [newItem, ...prev];
      persistAlerts(updated);
      return updated;
    });
    addToast(`Work order ${workOrderId} queued for ${input.machineId} in Maintenance Alerts`, 'success');
    return { alertId, workOrderId };
  };

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        isDemoMode,
        toggleDemoMode,
        isBackendHealthy,
        healthData,
        refreshHealth,
        alerts,
        acknowledgeAlert,
        resolveAlert,
        dispatchWorkOrder,
        selectedMachine,
        setSelectedMachine,
        toasts,
        addToast,
        removeToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within an AppProvider');
  return ctx;
};
