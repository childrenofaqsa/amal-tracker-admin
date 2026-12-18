import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useUiStore } from './uiStore';

beforeEach(() => {
  localStorage.clear();
  useUiStore.setState({ collapsed: {}, toasts: [], syncing: false });
});

describe('UI store persistence', () => {
  it('persists only collapsed-card state and restores it when the store is reloaded', async () => {
    useUiStore.getState().setCollapsed('category:daily', true);
    useUiStore.getState().toast('temporary toast');
    useUiStore.getState().setSyncing(true);

    const saved: unknown = JSON.parse(localStorage.getItem('amal-admin-ui') ?? '{}');
    expect(saved).toEqual({ state: { collapsed: { 'category:daily': true } }, version: 1 });

    vi.resetModules();
    const { useUiStore: reloadedStore } = await import('./uiStore');
    expect(reloadedStore.persist.hasHydrated()).toBe(true);
    expect(reloadedStore.getState().collapsed).toEqual({ 'category:daily': true });
    expect(reloadedStore.getState().toasts).toEqual([]);
    expect(reloadedStore.getState().syncing).toBe(false);
  });
});
