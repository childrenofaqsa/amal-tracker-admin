import { beforeEach, describe, expect, it } from 'vitest';
import { ROOT, type ItemInput } from '@/domain/types';
import {
  CategoryNotEmptyError,
  createCategory,
  deleteCategory,
  InvalidCategoryMoveError,
  listCategories,
  moveCategory,
  reorderCategory,
  updateCategory,
} from './categoriesRepo';
import { db } from './db';
import {
  countPending,
  createItem,
  deleteItem,
  getItem,
  listItems,
  reorderItem,
  updateItem,
} from './itemsRepo';

const baseItem = (overrides: Partial<ItemInput> = {}): ItemInput => ({
  section: 'amal',
  categoryId: ROOT,
  name: 'ফজরের নামাজ',
  flag: 'আল্লাহর সন্তুষ্টি',
  quranRefs: [],
  hadithRefs: [],
  links: [],
  recurrence: { type: 'daily' },
  ...overrides,
});

beforeEach(async () => {
  await db.delete();
  await db.open();
});

describe('categoriesRepo', () => {
  it('creates categories with increasing order per parent', async () => {
    const a = await createCategory({ section: 'amal', parentId: ROOT, name: ' নামাজ ' });
    const b = await createCategory({ section: 'amal', parentId: ROOT, name: 'যাকাত' });
    const child = await createCategory({ section: 'amal', parentId: a.id, name: 'সুন্নত' });
    expect(a.name).toBe('নামাজ');
    expect([a.order, b.order, child.order]).toEqual([0, 1, 0]);
    expect(a.syncState).toBe('pending');
    expect(await listCategories('azkar')).toEqual([]);
  });

  it('updates, reorders and moves categories', async () => {
    const a = await createCategory({ section: 'amal', parentId: ROOT, name: 'A' });
    const b = await createCategory({ section: 'amal', parentId: ROOT, name: 'B' });
    await updateCategory(a.id, { name: 'A2', color: 'rose' });
    await reorderCategory(b.id, -1);
    let list = await listCategories('amal');
    expect(list.map((c) => c.name)).toEqual(['B', 'A2']);

    await moveCategory(b.id, a.id);
    list = await listCategories('amal');
    expect(list.find((c) => c.id === b.id)?.parentId).toBe(a.id);
    await expect(moveCategory(a.id, b.id)).rejects.toBeInstanceOf(InvalidCategoryMoveError);
  });

  it('refuses to delete non-empty categories and soft-deletes empty ones', async () => {
    const parent = await createCategory({ section: 'amal', parentId: ROOT, name: 'P' });
    const child = await createCategory({ section: 'amal', parentId: parent.id, name: 'C' });
    await expect(deleteCategory(parent.id)).rejects.toBeInstanceOf(CategoryNotEmptyError);

    const item = await createItem(baseItem({ categoryId: child.id }));
    await expect(deleteCategory(child.id)).rejects.toBeInstanceOf(CategoryNotEmptyError);

    await deleteItem(item.id);
    await deleteCategory(child.id);
    const stored = await db.categories.get(child.id);
    expect(stored?.deletedAt).not.toBeNull();
    expect((await listCategories('amal')).map((c) => c.id)).toEqual([parent.id]);
  });
});

describe('itemsRepo', () => {
  it('creates, updates and soft-deletes items', async () => {
    const item = await createItem(baseItem({ count: 3 }));
    expect(item.count).toBeUndefined();

    await updateItem(item.id, baseItem({ name: 'নতুন নাম' }));
    expect((await getItem(item.id))?.name).toBe('নতুন নাম');
    expect((await getItem(item.id))?.createdAt).toBe(item.createdAt);

    await deleteItem(item.id);
    expect(await getItem(item.id)).toBeUndefined();
    expect(await listItems('amal')).toEqual([]);
    expect((await db.items.get(item.id))?.deletedAt).not.toBeNull();
  });

  it('keeps the count only for azkar', async () => {
    const zikr = await createItem(baseItem({ section: 'azkar', count: 33 }));
    expect(zikr.count).toBe(33);
  });

  it('reorders items within a category', async () => {
    const first = await createItem(baseItem({ name: 'first' }));
    const second = await createItem(baseItem({ name: 'second' }));
    await reorderItem(second.id, -1);
    expect((await listItems('amal')).map((i) => i.id)).toEqual([second.id, first.id]);
  });

  it('counts pending records including deletions', async () => {
    const cat = await createCategory({ section: 'amal', parentId: ROOT, name: 'C' });
    const item = await createItem(baseItem({ categoryId: cat.id }));
    await db.items.update(item.id, { syncState: 'synced' });
    expect(await countPending()).toBe(1);
    await deleteItem(item.id);
    expect(await countPending()).toBe(2);
  });
});
