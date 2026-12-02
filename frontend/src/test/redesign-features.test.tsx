import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { AppProvider } from '../context/AppContext';
import { Header } from '../components/layout/Header';
import { AnalyticsPage } from '../pages/AnalyticsPage';
import { PredictPage } from '../pages/PredictPage';
import { FleetMonitorPage } from '../pages/FleetMonitorPage';
import { MaintenanceAlertsPage } from '../pages/MaintenanceAlertsPage';
import { pulseApi } from '../services/api/pulseApi';

describe('PULSE Redesign Verification Tests', () => {
  beforeEach(() => {
    localStorage.clear();
    pulseApi.setDemoMode(true);
  });

  it('switches between Plant Light and Control Dark themes via Header toggle', () => {
    render(
      <AppProvider>
        <MemoryRouter initialEntries={['/']}>
          <Header onMobileMenuOpen={() => {}} />
        </MemoryRouter>
      </AppProvider>
    );

    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    const toggleBtn = screen.getByRole('button', { name: /switch to dark theme/i });
    fireEvent.click(toggleBtn);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem('pulse_theme')).toBe('dark');

    const backBtn = screen.getByRole('button', { name: /switch to light theme/i });
    fireEvent.click(backBtn);
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });

  it('displays Air Temperature in both Kelvin and Celsius on /predict', () => {
    render(
      <AppProvider>
        <MemoryRouter initialEntries={['/predict']}>
          <PredictPage />
        </MemoryRouter>
      </AppProvider>
    );

    // 298.5 K equals 25.4 °C (fixes old "298.5 K (298.5 K)" bug)
    expect(screen.getByText(/298\.5 K \(25\.4 °C\)/i)).toBeInTheDocument();
  });

  it('renders lowercase Greek μ and σ inside Analytics table headers', () => {
    render(
      <AppProvider>
        <MemoryRouter initialEntries={['/analytics']}>
          <AnalyticsPage />
        </MemoryRouter>
      </AppProvider>
    );

    expect(screen.getByText('μ')).toBeInTheDocument();
    expect(screen.getByText('σ')).toBeInTheDocument();
  });

  it('dispatches persistent work orders from /predict and shows them in MaintenanceAlertsPage', async () => {
    render(
      <AppProvider>
        <MemoryRouter initialEntries={['/predict']}>
          <PredictPage />
          <MaintenanceAlertsPage />
        </MemoryRouter>
      </AppProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /dispatch maintenance ticket/i })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: /dispatch maintenance ticket/i }));
    await waitFor(() => {
      expect(screen.getByText(/WO-\d{4} Queued in Alerts/i)).toBeInTheDocument();
    });
  });

  it('supports interactive column sorting and contradictory filter recovery on /fleet', () => {
    render(
      <AppProvider>
        <MemoryRouter initialEntries={['/fleet']}>
          <FleetMonitorPage />
        </MemoryRouter>
      </AppProvider>
    );

    const sortByIdBtn = screen.getByRole('button', { name: /machine id & name/i });
    fireEvent.click(sortByIdBtn);
    expect(screen.getByText('MCH-H-3005')).toBeInTheDocument();

    // Contradictory filter (CRITICAL status + LOW risk) renders helpful empty state with reset button
    fireEvent.click(screen.getByRole('button', { name: 'Status filter CRITICAL' }));
    fireEvent.click(screen.getByRole('button', { name: 'Risk filter LOW' }));
    expect(screen.getByText(/no fleet units match the combined filter criteria/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /clear all filters/i }));
    expect(screen.getByText('MCH-L-1044')).toBeInTheDocument();
  });

  it('keeps technical breakdown collapsed until explicitly expanded on /predict', async () => {
    render(
      <AppProvider>
        <MemoryRouter initialEntries={['/predict']}>
          <PredictPage />
        </MemoryRouter>
      </AppProvider>
    );

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /technical breakdown/i })).toBeInTheDocument();
    });

    const toggle = screen.getByRole('button', { name: /technical breakdown/i });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText(/local feature attributions/i)).not.toBeInTheDocument();

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(/local feature attributions/i)).toBeInTheDocument();
  });
});
