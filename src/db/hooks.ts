import { useLiveQuery } from 'dexie-react-hooks';
import type { Section } from '@/domain/types';
import { listAllCategories, listCategories } from './categoriesRepo';
import { countPending, getItem, listAllItems, listItems } from './itemsRepo';

export function useCategories(section: Section) {
  return useLiveQuery(() => listCategories(section), [section]);
}

export function useAllCategories() {
  return useLiveQuery(() => listAllCategories(), []);
}

export function useItems(section: Section) {
  return useLiveQuery(() => listItems(section), [section]);
}

export function useAllItems() {
  return useLiveQuery(() => listAllItems(), []);
}

/** `null` once loaded and not found, `undefined` while loading. */
export function useItem(id: string) {
  return useLiveQuery(async () => (await getItem(id)) ?? null, [id]);
}

export function usePendingCount() {
  return useLiveQuery(() => countPending(), [], 0);
}
