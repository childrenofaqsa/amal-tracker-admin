import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { newId } from '@/lib/utils';

export type ToastTone = 'success' | 'error' | 'info';
export type Toast = { id: string; message: string; tone: ToastTone };

type UiState = {
  collapsed: Record<string, boolean>;
  setCollapsed: (key: string, collapsed: boolean) => void;
  toasts: Toast[];
  toast: (message: string, tone?: ToastTone) => void;
  dismissToast: (id: string) => void;
  syncing: boolean;
  setSyncing: (syncing: boolean) => void;
};

const TOAST_MS = 3500;

export const useUiStore = create<UiState>()(
  persist(
    (set, get) => ({
      collapsed: {},
      setCollapsed: (key, collapsed) =>
        set((state) => ({ collapsed: { ...state.collapsed, [key]: collapsed } })),
      toasts: [],
      toast: (message, tone = 'success') => {
        const id = newId();
        set((state) => ({ toasts: [...state.toasts, { id, message, tone }] }));
        setTimeout(() => get().dismissToast(id), TOAST_MS);
      },
      dismissToast: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
      syncing: false,
      setSyncing: (syncing) => set({ syncing }),
    }),
    {
      name: 'amal-admin-ui',
      version: 1,
      partialize: (state) => ({ collapsed: state.collapsed }),
    },
  ),
);

/** Open/closed state for a collapsible card, remembered across reloads. */
export function useCollapsed(key: string, defaultOpen = true) {
  const stored = useUiStore((s) => s.collapsed[key]);
  const setCollapsed = useUiStore((s) => s.setCollapsed);
  const open = stored === undefined ? defaultOpen : !stored;
  return [open, (next: boolean) => setCollapsed(key, !next)] as const;
}

export const toast = (message: string, tone?: ToastTone) =>
  useUiStore.getState().toast(message, tone);
