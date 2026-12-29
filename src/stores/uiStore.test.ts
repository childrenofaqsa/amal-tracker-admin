import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AmalDB } from '@/db/db';
import { makeCategory } from '@/test/factories';

let useUiStore: typeof import('./uiStore').useUiStore;
let hydrateUiStore: typeof import('./uiStore').hydrateUiStore;
const databases: AmalDB[] = [];

beforeEach(async () => {
  localStorage.clear();
  vi.resetModules();
  ({ useUiStore, hydrateUiStore } = await import('./uiStore'));
});

afterEach(() => {
  vi.restoreAllMocks();
});

afterEach(async () => {
  await Promise.all(
    databases.splice(0).map(async (database) => {
      database.close();
      await database.delete();
    }),
  );
});

describe('UI store persistence', () => {
  it('does not call state setters or schedule toast timers before hydration', () => {
    const storageWrites: unknown[] = [];
    useUiStore.persist.setOptions({
      storage: {
        getItem: () => null,
        setItem: (_name, value) => storageWrites.push(value),
        removeItem: () => {},
      },
    });
    useUiStore.setState({
      toasts: [{ id: 'existing', message: 'existing', tone: 'info' }],
    });
    storageWrites.length = 0;
    const beforeActions = useUiStore.getState();
    const scheduleTimer = vi.spyOn(globalThis, 'setTimeout');

    beforeActions.setCollapsed('category:daily', true);
    beforeActions.toast('blocked toast');
    beforeActions.dismissToast('existing');
    beforeActions.setSyncing(true);

    expect(useUiStore.getState()).toBe(beforeActions);
    expect(storageWrites).toEqual([]);
    expect(scheduleTimer).not.toHaveBeenCalled();
  });

  it.each([0, 1, 2])(
    'preserves legacy collapsed preferences and IndexedDB records (version %i)',
    async (version) => {
      const database = new AmalDB(`ui-migration-${Date.now()}-${Math.random()}`);
      databases.push(database);
      await database.open();
      const category = makeCategory({ id: `preserved-${version}` });
      await database.categories.put(category);

      localStorage.setItem(
        'amal-admin-ui',
        JSON.stringify({
          state: {
            collapsed: { 'category:old': true, 'category:open': false, invalid: 'stale' },
            setCollapsed: 'stale non-function value',
            toast: 'stale non-function value',
          },
          version,
        }),
      );

      await hydrateUiStore();

      expect(useUiStore.getState()['_hydrated']).toBe(true);
      const savedPreferences = { 'category:old': true, 'category:open': false };
      expect(useUiStore.getState().collapsed).toEqual(savedPreferences);
      expect(typeof useUiStore.getState().setCollapsed).toBe('function');
      expect(typeof useUiStore.getState().toast).toBe('function');
      expect(JSON.parse(localStorage.getItem('amal-admin-ui') ?? '{}')).toEqual({
        state: { collapsed: savedPreferences },
        version: 3,
      });
      expect(await database.categories.get(category.id)).toEqual(category);

      useUiStore.getState().setCollapsed('category:session-only', true);
      useUiStore.getState().toast('temporary toast');
      useUiStore.getState().setSyncing(true);
      const updatedPreferences = { ...savedPreferences, 'category:session-only': true };
      expect(useUiStore.getState().collapsed).toEqual(updatedPreferences);
      expect(JSON.parse(localStorage.getItem('amal-admin-ui') ?? '{}')).toEqual({
        state: { collapsed: updatedPreferences },
        version: 3,
      });

      vi.resetModules();
      const { hydrateUiStore: hydrateReloaded, useUiStore: reloadedStore } =
        await import('./uiStore');
      await hydrateReloaded();
      expect(reloadedStore.getState().collapsed).toEqual(updatedPreferences);
      expect(await database.categories.get(category.id)).toEqual(category);
    },
  );

  it('persists collapsed state but not transient UI state or actions', async () => {
    await hydrateUiStore();
    useUiStore.getState().setCollapsed('category:daily', true);
    useUiStore.getState().toast('temporary toast');
    useUiStore.getState().setSyncing(true);

    expect(JSON.parse(localStorage.getItem('amal-admin-ui') ?? '{}')).toEqual({
      state: { collapsed: { 'category:daily': true } },
      version: 3,
    });
  });

  it('keeps writes blocked and reports a storage read error when hydration fails', async () => {
    const savedState = JSON.stringify({
      state: { collapsed: { 'category:old': true } },
      version: 1,
    });
    localStorage.setItem('amal-admin-ui', savedState);
    const readStorage = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage unavailable');
    });
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {});

    await hydrateUiStore();

    expect(useUiStore.getState()['_hydrated']).toBe(false);
    expect(useUiStore.getState()['_hydrationError']).toBe('storage unavailable');
    useUiStore.getState().setCollapsed('category:new', true);
    readStorage.mockRestore();
    expect(localStorage.getItem('amal-admin-ui')).toBe(savedState);
    expect(logError).toHaveBeenCalledWith('Failed to hydrate UI preferences', expect.any(Error));
  });

  it('does not overwrite state from a newer app version', async () => {
    const savedState = JSON.stringify({ state: { futureData: 'preserve' }, version: 4 });
    localStorage.setItem('amal-admin-ui', savedState);
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {});

    await hydrateUiStore();

    expect(useUiStore.getState()['_hydrated']).toBe(false);
    expect(useUiStore.getState()['_hydrationError']).toContain('newer version');
    expect(localStorage.getItem('amal-admin-ui')).toBe(savedState);
    expect(logError).toHaveBeenCalled();
  });

  it('does not let an already open tab overwrite preferences saved by a newer app', async () => {
    await hydrateUiStore();
    const savedState = JSON.stringify({ state: { futureData: 'preserve' }, version: 4 });
    localStorage.setItem('amal-admin-ui', savedState);
    const logError = vi.spyOn(console, 'error').mockImplementation(() => {});

    useUiStore.getState().setCollapsed('category:daily', true);

    expect(localStorage.getItem('amal-admin-ui')).toBe(savedState);
    expect(logError).toHaveBeenCalledWith(
      'Failed to persist UI preferences',
      expect.objectContaining({ message: expect.stringContaining('newer version') }),
    );
  });

  it('restores collapsed state in a fresh store instance', async () => {
    await hydrateUiStore();
    useUiStore.getState().setCollapsed('category:daily', true);
    expect(useUiStore.getState().collapsed).toEqual({ 'category:daily': true });

    vi.resetModules();
    const { hydrateUiStore: hydrateReloaded, useUiStore: reloadedStore } =
      await import('./uiStore');
    expect(reloadedStore.getState()['_hydrated']).toBe(false);
    await hydrateReloaded();
    expect(reloadedStore.getState()['_hydrated']).toBe(true);
    expect(reloadedStore.getState().collapsed).toEqual({ 'category:daily': true });
    expect(reloadedStore.getState().toasts).toEqual([]);
    expect(reloadedStore.getState().syncing).toBe(false);
  });
});
