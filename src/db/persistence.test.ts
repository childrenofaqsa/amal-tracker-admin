import { Dexie } from 'dexie';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { makeCategory, makeItem } from '@/test/factories';
import { AmalDB, db, installDatabaseLifecycleHandlers } from './db';

const databaseNames: string[] = [];

afterEach(async () => {
  await Promise.all(databaseNames.splice(0).map((name) => Dexie.delete(name)));
});

function uniqueDatabaseName() {
  const name = `amal-admin-persistence-${Date.now()}-${Math.random()}`;
  databaseNames.push(name);
  return name;
}

describe('database persistence', () => {
  it('keeps all v1 stores when the current app opens and reloads the database', async () => {
    const name = 'amal-admin';
    databaseNames.push(name);
    const oldApp = new Dexie(name);
    oldApp.version(1).stores({
      categories: 'id, section, parentId, [section+parentId], syncState, updatedAt',
      items: 'id, section, categoryId, [section+categoryId], syncState, updatedAt',
      meta: 'key',
    });

    const category = makeCategory({
      id: 'existing-category',
      name: 'নামাজ',
      syncState: 'synced',
      updatedAt: 123,
    });
    const item = makeItem({ id: 'existing-item', categoryId: category.id });
    const deletedItem = makeItem({
      id: 'deleted-item',
      categoryId: category.id,
      deletedAt: 234,
      updatedAt: 234,
    });
    const meta = { key: 'lastSyncAt', value: 123 };
    try {
      await oldApp.open();
      await oldApp.table('categories').add(category);
      await oldApp.table('items').bulkAdd([item, deletedItem]);
      await oldApp.table('meta').add(meta);
    } finally {
      oldApp.close();
    }

    const expectPreservedOnOpen = async (app: AmalDB) => {
      try {
        await app.open();
        expect(await app.categories.get(category.id)).toEqual(category);
        expect(await app.items.get(item.id)).toEqual(item);
        expect(await app.items.get(deletedItem.id)).toEqual(deletedItem);
        expect(await app.meta.get(meta.key)).toEqual(meta);
      } finally {
        app.close();
      }
    };
    await expectPreservedOnOpen(db);
    await expectPreservedOnOpen(new AmalDB());
  });

  it('closes and reloads an older tab when a newer app version upgrades the database', async () => {
    const name = uniqueDatabaseName();
    const olderApp = new Dexie(name);
    olderApp.version(1).stores({ records: 'id' });
    const reload = vi.fn<() => void>();
    const alert = vi.fn<(message: string) => void>();
    installDatabaseLifecycleHandlers(olderApp, { reload, alert });
    await olderApp.open();
    await olderApp.table('records').put({ id: 'preserved', value: 'original' });

    const updatedApp = new Dexie(name);
    updatedApp.version(1).stores({ records: 'id' });
    updatedApp.version(2).stores({ records: 'id, value' });
    try {
      await updatedApp.open();
      expect(olderApp.isOpen()).toBe(false);
      expect(reload).toHaveBeenCalledOnce();
      expect(await updatedApp.table('records').get('preserved')).toEqual({
        id: 'preserved',
        value: 'original',
      });
      expect(alert).not.toHaveBeenCalled();
    } finally {
      olderApp.close();
      updatedApp.close();
    }
  });

  it('returns false from the versionchange handler', () => {
    const database = new Dexie(uniqueDatabaseName());
    installDatabaseLifecycleHandlers(database, {
      reload: vi.fn<() => void>(),
      alert: vi.fn<(message: string) => void>(),
    });

    expect(database.on('versionchange').fire({ oldVersion: 1, newVersion: 2 })).toBe(false);
  });

  it('alerts when another tab keeps an older database connection open', async () => {
    const name = uniqueDatabaseName();
    const request = indexedDB.open(name, 1);
    request.addEventListener('upgradeneeded', () => {
      request.result.createObjectStore('records', { keyPath: 'id' });
    });
    const blocker = await new Promise<IDBDatabase>((resolve, reject) => {
      request.addEventListener('success', () => resolve(request.result));
      request.addEventListener('error', () => reject(request.error));
    });

    const updatedApp = new Dexie(name);
    updatedApp.version(1).stores({ records: 'id' });
    updatedApp.version(2).stores({ records: 'id, value' });
    const alert = vi.fn<(message: string) => void>();
    installDatabaseLifecycleHandlers(updatedApp, { reload: vi.fn<() => void>(), alert });

    const blockedEvent = new Promise<void>((resolve) => {
      updatedApp.on('blocked', () => {
        blocker.close();
        resolve();
      });
    });
    try {
      const opening = updatedApp.open();
      await blockedEvent;
      await opening;
      expect(alert).toHaveBeenCalledOnce();
      expect(alert.mock.calls[0]?.[0]).toContain('ডেটাবেস আপডেট আটকে');
    } finally {
      blocker.close();
      updatedApp.close();
    }
  });
});
