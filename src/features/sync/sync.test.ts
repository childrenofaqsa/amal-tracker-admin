import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createCategory } from '@/db/categoriesRepo';
import { db } from '@/db/db';
import { countPending, createItem } from '@/db/itemsRepo';
import { ROOT } from '@/domain/types';
import { makeCategory, makeItem } from '@/test/factories';
import { exportBackup, importBackup, InvalidBackupError, resetAllData } from './backup';
import { getLastSyncedAt, runSync } from './syncEngine';
import { NoopSyncProvider, type SyncBatch, type SyncProvider } from './syncProvider';

beforeEach(async () => {
  await db.delete();
  await db.open();
});

async function seed() {
  const category = await createCategory({ section: 'amal', parentId: ROOT, name: 'নামাজ' });
  const item = await createItem({
    section: 'amal',
    categoryId: category.id,
    name: 'ফজর',
    flag: 'বাণী',
    quranRefs: [],
    hadithRefs: [],
    links: [],
    recurrence: { type: 'daily' },
  });
  return { category, item };
}

describe('runSync', () => {
  it('reports unavailable with the noop provider and changes nothing', async () => {
    await seed();
    const result = await runSync(new NoopSyncProvider());
    expect(result).toEqual({ status: 'unavailable', pending: 2 });
    expect(await countPending()).toBe(2);
  });

  it('pushes pending records, marks them synced and merges newer remote records', async () => {
    const { item } = await seed();
    const remoteCategory = makeCategory({
      id: 'remote',
      name: 'দূরের',
      updatedAt: Date.now() + 1000,
    });
    const staleRemoteItem = makeItem({ id: item.id, name: 'পুরোনো', updatedAt: 1 });
    const pushed: SyncBatch[] = [];
    const provider: SyncProvider = {
      name: 'fake',
      isAvailable: () => true,
      push: vi.fn<SyncProvider['push']>(async (batch) => {
        pushed.push(batch);
      }),
      pull: vi.fn<SyncProvider['pull']>(async () => ({
        categories: [remoteCategory],
        items: [staleRemoteItem],
      })),
    };

    const result = await runSync(provider);

    expect(result).toEqual({ status: 'synced', pushed: 2, pulled: 1 });
    expect(pushed[0]?.items.map((i) => i.id)).toEqual([item.id]);
    expect(await countPending()).toBe(0);
    expect((await db.items.get(item.id))?.name).toBe('ফজর');
    expect((await db.categories.get('remote'))?.syncState).toBe('synced');
    expect(await getLastSyncedAt()).toBeGreaterThan(0);
  });
});

describe('backup', () => {
  it('round-trips with replace mode', async () => {
    await seed();
    const backup = JSON.stringify(await exportBackup());
    await resetAllData();
    expect(await db.items.count()).toBe(0);

    const result = await importBackup(backup, 'replace');
    expect(result).toEqual({ imported: 2, skipped: 0 });
    expect((await db.items.toArray())[0]?.name).toBe('ফজর');
  });

  it('merge keeps newer local records and skips invalid ones', async () => {
    const { item } = await seed();
    const backup = await exportBackup();
    await db.items.update(item.id, { name: 'নতুন', updatedAt: Date.now() + 5000 });
    const text = JSON.stringify({ ...backup, items: [...backup.items, { id: 'broken' }] });

    const result = await importBackup(text, 'merge');
    expect(result.imported).toBe(0);
    expect(result.skipped).toBe(3);
    expect((await db.items.get(item.id))?.name).toBe('নতুন');
  });

  it('rejects files that are not backups', async () => {
    await expect(importBackup('not json', 'merge')).rejects.toBeInstanceOf(InvalidBackupError);
    await expect(importBackup('{"app":"other"}', 'merge')).rejects.toBeInstanceOf(
      InvalidBackupError,
    );
  });
});
