import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { newId } from '@/lib/utils';

export type ToastTone = 'success' | 'error' | 'info';
export type Toast = { id: string; message: string; tone: ToastTone };

type UiState = {
  _hydrated: boolean;
  _hydrationError: string | null;
  collapsed: Record<string, boolean>;
  setCollapsed: (key: string | string[], collapsed: boolean) => void;
  toasts: Toast[];
  toast: (message: string, tone?: ToastTone) => void;
  dismissToast: (id: string) => void;
  syncing: boolean;
  setSyncing: (syncing: boolean) => void;
};

const TOAST_MS = 3500;
const UI_STORAGE_VERSION = 3;
const storageReady = { value: false };

function assertSupportedVersion(version: unknown) {
  if (typeof version === 'number' && version > UI_STORAGE_VERSION) {
    throw new Error('UI storage was created by a newer version of the app');
  }
}

function readCollapsed(persisted: unknown): UiState['collapsed'] {
  const collapsed =
    persisted && typeof persisted === 'object' && 'collapsed' in persisted
      ? persisted.collapsed
      : null;
  if (!collapsed || typeof collapsed !== 'object' || Array.isArray(collapsed)) return {};
  return Object.fromEntries(
    Object.entries(collapsed).filter(
      (entry): entry is [string, boolean] => typeof entry[1] === 'boolean',
    ),
  );
}

const storage = createJSONStorage(() => ({
  getItem: (name: string) => localStorage.getItem(name),
  setItem: (name: string, value: string) => {
    if (!storageReady.value) return;
    try {
      // Another tab may have upgraded the stored preferences since this tab hydrated.
      const raw = localStorage.getItem(name);
      if (raw !== null) {
        const saved: unknown = JSON.parse(raw);
        if (saved && typeof saved === 'object' && 'version' in saved) {
          assertSupportedVersion(saved.version);
        }
      }
      localStorage.setItem(name, value);
    } catch (error) {
      console.error('Failed to persist UI preferences', error);
    }
  },
  removeItem: (name: string) => {
    if (storageReady.value) localStorage.removeItem(name);
  },
}));

export const useUiStore = create<UiState>()(
  persist(
    (set, get) => ({
      _hydrated: false,
      _hydrationError: null,
      collapsed: {},
      setCollapsed: (key, collapsed) => {
        if (!get()['_hydrated']) return;
        set((state) => {
          const next = { ...state.collapsed };
          for (const id of Array.isArray(key) ? key : [key]) next[id] = collapsed;
          return { collapsed: next };
        });
      },
      toasts: [],
      toast: (message, tone = 'success') => {
        if (!get()['_hydrated']) return;
        const id = newId();
        set((state) => ({ toasts: [...state.toasts, { id, message, tone }] }));
        setTimeout(() => get().dismissToast(id), TOAST_MS);
      },
      dismissToast: (id) => {
        if (!get()['_hydrated']) return;
        set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
      },
      syncing: false,
      setSyncing: (syncing) => {
        if (!get()['_hydrated']) return;
        set({ syncing });
      },
    }),
    {
      name: 'amal-admin-ui',
      version: UI_STORAGE_VERSION,
      storage,
      partialize: (state) => ({ collapsed: state.collapsed }),
      migrate: (state, version) => {
        assertSupportedVersion(version);
        return { collapsed: readCollapsed(state) };
      },
      merge: (persisted, current) => ({ ...current, collapsed: readCollapsed(persisted) }),
      skipHydration: true,
      onRehydrateStorage: () => (_state, error) => {
        if (error) {
          console.error('Failed to hydrate UI preferences', error);
          useUiStore.setState({ _hydrationError: errorMessage(error) });
          return;
        }
        storageReady.value = true;
        useUiStore.setState({ _hydrated: true, _hydrationError: null });
      },
    },
  ),
);

export async function hydrateUiStore() {
  useUiStore.setState({ _hydrationError: null });
  try {
    await useUiStore.persist.rehydrate();
  } catch (error) {
    console.error('Failed to hydrate UI preferences', error);
    useUiStore.setState({ _hydrationError: errorMessage(error) });
  }
  const state = useUiStore.getState();
  if (!state['_hydrated'] && !state['_hydrationError']) {
    const message = 'UI preference storage is unavailable';
    console.error(message);
    useUiStore.setState({ _hydrationError: message });
  }
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

/** Open/closed state for a collapsible card across visits. */
export function useCollapsed(key: string, defaultOpen = true) {
  const stored = useUiStore((s) => s.collapsed[key]);
  const setCollapsed = useUiStore((s) => s.setCollapsed);
  const open = stored === undefined ? defaultOpen : !stored;
  return [open, (next: boolean) => setCollapsed(key, !next)] as const;
}

export const toast = (message: string, tone?: ToastTone) =>
  useUiStore.getState().toast(message, tone);
