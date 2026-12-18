import { byOrder } from '@/domain/categoryTree';
import { SECTION_META } from '@/domain/sections';
import type { Item, ItemInput, Section } from '@/domain/types';
import { newId } from '@/lib/utils';
import { db, isLive, newMeta, nextOrder, reorderWithin, touch } from './db';

export async function listItems(section: Section): Promise<Item[]> {
  const all = await db.items.where('section').equals(section).filter(isLive).toArray();
  return all.toSorted(byOrder);
}

export async function listAllItems(): Promise<Item[]> {
  const all = await db.items.filter(isLive).toArray();
  return all.toSorted(byOrder);
}

export async function getItem(id: string): Promise<Item | undefined> {
  const item = await db.items.get(id);
  return item && isLive(item) ? item : undefined;
}

async function liveItemsIn(section: Section, categoryId: string): Promise<Item[]> {
  const list = await db.items
    .where('[section+categoryId]')
    .equals([section, categoryId])
    .filter(isLive)
    .toArray();
  return list.toSorted(byOrder);
}

function normalize(input: ItemInput): ItemInput {
  const { count, ...rest } = input;
  return {
    ...rest,
    name: input.name.trim(),
    flag: input.flag.trim(),
    ...(SECTION_META[input.section].hasCount && count !== undefined ? { count } : {}),
  };
}

export async function createItem(input: ItemInput): Promise<Item> {
  return db.transaction('rw', db.items, async () => {
    const siblings = await liveItemsIn(input.section, input.categoryId);
    const item: Item = {
      ...normalize(input),
      id: newId(),
      order: nextOrder(siblings),
      ...newMeta(),
    };
    await db.items.add(item);
    return item;
  });
}

export async function updateItem(id: string, input: ItemInput): Promise<void> {
  await db.transaction('rw', db.items, async () => {
    const existing = await db.items.get(id);
    if (!existing || !isLive(existing)) throw new Error('আমলটি পাওয়া যায়নি');
    const order =
      existing.categoryId === input.categoryId
        ? existing.order
        : nextOrder(await liveItemsIn(input.section, input.categoryId));
    const next: Item = {
      ...normalize(input),
      id,
      order,
      createdAt: existing.createdAt,
      deletedAt: null,
      ...touch(),
    };
    await db.items.put(next);
  });
}

export async function deleteItem(id: string): Promise<void> {
  const now = Date.now();
  await db.items.update(id, { deletedAt: now, ...touch(now) });
}

export async function reorderItem(id: string, direction: -1 | 1): Promise<void> {
  await db.transaction('rw', db.items, async () => {
    const item = await db.items.get(id);
    if (!item) return;
    const siblings = await liveItemsIn(item.section, item.categoryId);
    await db.items.bulkUpdate(reorderWithin(siblings, id, direction));
  });
}

export async function countPending(): Promise<number> {
  const [categories, items] = await Promise.all([
    db.categories.where('syncState').equals('pending').count(),
    db.items.where('syncState').equals('pending').count(),
  ]);
  return categories + items;
}
