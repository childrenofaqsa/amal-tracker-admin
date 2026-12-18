import { db } from '@/db/db';
import { categorySchema, itemSchema, type SyncMeta } from '@/domain/types';
import { activeSyncProvider, type SyncBatch, type SyncProvider } from './syncProvider';

const LAST_SYNCED_AT = 'lastSyncedAt';

export type SyncResult =
  | { status: 'unavailable'; pending: number }
  | { status: 'synced'; pushed: number; pulled: number };

export async function collectPending(): Promise<SyncBatch> {
  const [categories, items] = await Promise.all([
    db.categories.where('syncState').equals('pending').toArray(),
    db.items.where('syncState').equals('pending').toArray(),
  ]);
  return { categories, items };
}

export async function getLastSyncedAt(): Promise<number> {
  const entry = await db.meta.get(LAST_SYNCED_AT);
  return typeof entry?.value === 'number' ? entry.value : 0;
}

type Versioned = { id: string; updatedAt: number };

/** Ids of pushed records that were not edited again while the push was in flight. */
function unchangedIds(pushed: Versioned[], current: (Versioned | undefined)[]): string[] {
  return pushed.filter((p, i) => current[i]?.updatedAt === p.updatedAt).map((p) => p.id);
}

async function markSynced(batch: SyncBatch): Promise<void> {
  await db.transaction('rw', db.categories, db.items, async () => {
    const [currentCategories, currentItems] = await Promise.all([
      db.categories.bulkGet(batch.categories.map((c) => c.id)),
      db.items.bulkGet(batch.items.map((i) => i.id)),
    ]);
    const synced = { syncState: 'synced' } as const;
    await Promise.all([
      db.categories.bulkUpdate(
        unchangedIds(batch.categories, currentCategories).map((key) => ({ key, changes: synced })),
      ),
      db.items.bulkUpdate(
        unchangedIds(batch.items, currentItems).map((key) => ({ key, changes: synced })),
      ),
    ]);
  });
}

/** Incoming records that are newer than their local copy (or new). */
function newerThanLocal<T extends Versioned>(incoming: T[], local: (Versioned | undefined)[]): T[] {
  return incoming.filter((record, i) => {
    const existing = local[i];
    return !existing || existing.updatedAt < record.updatedAt;
  });
}

/**
 * Last-write-wins merge by `updatedAt`; records failing schema validation are skipped.
 * Returns how many records were written.
 */
export async function mergeRecords(
  batch: { categories: unknown[]; items: unknown[] },
  syncState: SyncMeta['syncState'],
): Promise<number> {
  const categories = batch.categories.flatMap((r) => categorySchema.safeParse(r).data ?? []);
  const items = batch.items.flatMap((r) => itemSchema.safeParse(r).data ?? []);

  return db.transaction('rw', db.categories, db.items, async () => {
    const [localCategories, localItems] = await Promise.all([
      db.categories.bulkGet(categories.map((c) => c.id)),
      db.items.bulkGet(items.map((i) => i.id)),
    ]);
    const newCategories = newerThanLocal(categories, localCategories);
    const newItems = newerThanLocal(items, localItems);
    for (const record of [...newCategories, ...newItems]) record.syncState = syncState;
    await Promise.all([db.categories.bulkPut(newCategories), db.items.bulkPut(newItems)]);
    return newCategories.length + newItems.length;
  });
}

export async function runSync(provider: SyncProvider = activeSyncProvider): Promise<SyncResult> {
  const pending = await collectPending();
  const pendingCount = pending.categories.length + pending.items.length;
  if (!provider.isAvailable()) return { status: 'unavailable', pending: pendingCount };

  const startedAt = Date.now();
  const since = await getLastSyncedAt();
  if (pendingCount > 0) {
    await provider.push(pending);
    await markSynced(pending);
  }
  const remote = await provider.pull(since);
  const pulled = await mergeRecords(remote, 'synced');
  await db.meta.put({ key: LAST_SYNCED_AT, value: startedAt });
  return { status: 'synced', pushed: pendingCount, pulled };
}
