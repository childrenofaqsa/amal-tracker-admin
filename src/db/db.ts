import { Dexie, type EntityTable } from 'dexie';
import type { Category, Item, MetaEntry, SyncMeta } from '@/domain/types';

export class AmalDB extends Dexie {
  categories!: EntityTable<Category, 'id'>;
  items!: EntityTable<Item, 'id'>;
  meta!: EntityTable<MetaEntry, 'key'>;

  constructor(name = 'amal-admin') {
    super(name);
    this.version(1).stores({
      categories: 'id, section, parentId, [section+parentId], syncState, updatedAt',
      items: 'id, section, categoryId, [section+categoryId], syncState, updatedAt',
      meta: 'key',
    });
  }
}

type DatabaseLifecycleHandlers = {
  reload: () => void;
  alert: (message: string) => void;
};

export function installDatabaseLifecycleHandlers(
  database: Dexie,
  handlers: DatabaseLifecycleHandlers = {
    reload: () => window.location.reload(),
    alert: (message) => window.alert(message),
  },
) {
  database.on('versionchange', () => {
    database.close();
    handlers.reload();
    return false;
  });
  database.on('blocked', () => {
    handlers.alert('অন্য একটি ট্যাব ডেটাবেস আপডেট আটকে রেখেছে। অন্য ট্যাবটি বন্ধ করে আবার চেষ্টা করুন।');
  });
}

export const db = new AmalDB();
installDatabaseLifecycleHandlers(db);

export function isLive(record: Pick<SyncMeta, 'deletedAt'>): boolean {
  return record.deletedAt === null;
}

export function touch(now = Date.now()): Pick<SyncMeta, 'updatedAt' | 'syncState'> {
  return { updatedAt: now, syncState: 'pending' };
}

export function newMeta(now = Date.now()): SyncMeta {
  return { createdAt: now, updatedAt: now, deletedAt: null, syncState: 'pending' };
}

export function nextOrder(siblings: { order: number }[]): number {
  return siblings.reduce((max, s) => Math.max(max, s.order), -1) + 1;
}

type OrderChange = {
  key: string;
  changes: { order: number } & Pick<SyncMeta, 'updatedAt' | 'syncState'>;
};

/**
 * Swaps `id` with its neighbour and renumbers the list.
 * Returns bulkUpdate entries for only the records whose order changed.
 */
export function reorderWithin(
  sortedSiblings: { id: string; order: number }[],
  id: string,
  direction: -1 | 1,
  now = Date.now(),
): OrderChange[] {
  const ids = sortedSiblings.map((s) => s.id);
  const from = ids.indexOf(id);
  const to = from + direction;
  if (from === -1 || to < 0 || to >= ids.length) return [];
  [ids[from], ids[to]] = [ids[to]!, ids[from]!];
  const before = new Map(sortedSiblings.map((s) => [s.id, s.order]));
  return ids
    .map((key, order) => ({ key, changes: { order, ...touch(now) } }))
    .filter((change) => before.get(change.key) !== change.changes.order);
}
