import { act, render, screen, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { db } from '@/db/db';
import { useUiStore } from '@/stores/uiStore';
import { StartupGate } from './StartupGate';

beforeEach(() => {
  localStorage.clear();
  useUiStore.setState({ _hydrated: false, _hydrationError: null, collapsed: {} });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('StartupGate', () => {
  it('does not render app screens until both database and state hydration are ready', async () => {
    let resolveDatabase!: () => void;
    let resolveHydration!: () => void;
    const openDatabase = vi.fn<() => Promise<void>>(
      () =>
        new Promise<void>((resolve) => {
          resolveDatabase = resolve;
        }),
    );
    const hydrate = vi.fn<() => Promise<void>>(
      () =>
        new Promise<void>((resolve) => {
          resolveHydration = () => {
            useUiStore.setState({ _hydrated: true });
            resolve();
          };
        }),
    );

    render(
      <StartupGate openDatabase={openDatabase} hydrate={hydrate}>
        <div>Data screen</div>
      </StartupGate>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('লোড হচ্ছে');
    expect(screen.queryByText('Data screen')).not.toBeInTheDocument();
    await waitFor(() => {
      expect(openDatabase).toHaveBeenCalledOnce();
      expect(hydrate).toHaveBeenCalledOnce();
    });

    await act(async () => resolveDatabase());
    expect(screen.queryByText('Data screen')).not.toBeInTheDocument();
    await act(async () => resolveHydration());
    expect(screen.getByText('Data screen')).toBeInTheDocument();
  });

  it('logs and displays database-open failures without rendering data screens', async () => {
    const error = new Error('IndexedDB unavailable');
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <StartupGate openDatabase={() => Promise.reject(error)} hydrate={() => new Promise(() => {})}>
        <div>Data screen</div>
      </StartupGate>,
    );

    expect(await screen.findByText('ডেটাবেস খোলা যায়নি')).toBeInTheDocument();
    expect(screen.getByText('IndexedDB unavailable')).toBeInTheDocument();
    expect(screen.queryByText('Data screen')).not.toBeInTheDocument();
    expect(logError).toHaveBeenCalledWith('Failed to open local database', error);
  });

  it('displays hydration failures without rendering data screens', async () => {
    const error = new Error('UI storage unavailable');
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <StartupGate openDatabase={() => Promise.resolve()} hydrate={() => Promise.reject(error)}>
        <div>Data screen</div>
      </StartupGate>,
    );

    expect(await screen.findByText('স্থানীয় পছন্দ লোড করা যায়নি')).toBeInTheDocument();
    expect(screen.getByText('UI storage unavailable')).toBeInTheDocument();
    expect(screen.queryByText('Data screen')).not.toBeInTheDocument();
    expect(logError).toHaveBeenCalledWith('Failed to hydrate UI preferences', error);
  });

  it('opens the database and hydrates preferences before mounting the app in strict mode', async () => {
    render(
      <StrictMode>
        <StartupGate>
          <div>Ready</div>
        </StartupGate>
      </StrictMode>,
    );

    expect(await screen.findByText('Ready')).toBeInTheDocument();
    expect(db.isOpen()).toBe(true);
    db.close();
  });
});
