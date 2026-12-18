import { byOrder, canMoveCategory } from '@/domain/categoryTree';
import type { Category, CategoryInput, Section } from '@/domain/types';
import { newId } from '@/lib/utils';
import { db, isLive, newMeta, nextOrder, reorderWithin, touch } from './db';

export class CategoryNotEmptyError extends Error {
  constructor() {
    super('ক্যাটাগরিতে আমল বা উপ-ক্যাটাগরি থাকলে মুছে ফেলা যাবে না');
    this.name = 'CategoryNotEmptyError';
  }
}

export class InvalidCategoryMoveError extends Error {
  constructor() {
    super('ক্যাটাগরিকে নিজের বা নিজের উপ-ক্যাটাগরির ভেতরে সরানো যাবে না');
    this.name = 'InvalidCategoryMoveError';
  }
}

export async function listCategories(section: Section): Promise<Category[]> {
  const all = await db.categories.where('section').equals(section).filter(isLive).toArray();
  return all.toSorted(byOrder);
}

export async function listAllCategories(): Promise<Category[]> {
  const all = await db.categories.filter(isLive).toArray();
  return all.toSorted(byOrder);
}

async function liveChildren(section: Section, parentId: string): Promise<Category[]> {
  const list = await db.categories
    .where('[section+parentId]')
    .equals([section, parentId])
    .filter(isLive)
    .toArray();
  return list.toSorted(byOrder);
}

export async function createCategory(input: CategoryInput): Promise<Category> {
  return db.transaction('rw', db.categories, async () => {
    const siblings = await liveChildren(input.section, input.parentId);
    const category: Category = {
      ...input,
      name: input.name.trim(),
      id: newId(),
      order: nextOrder(siblings),
      ...newMeta(),
    };
    await db.categories.add(category);
    return category;
  });
}

export async function updateCategory(
  id: string,
  patch: Partial<Pick<Category, 'name' | 'description' | 'icon' | 'color'>>,
): Promise<void> {
  await db.categories.update(id, {
    ...patch,
    ...(patch.name === undefined ? {} : { name: patch.name.trim() }),
    ...touch(),
  });
}

export async function moveCategory(id: string, newParentId: string): Promise<void> {
  await db.transaction('rw', db.categories, async () => {
    const category = await db.categories.get(id);
    if (!category) return;
    if (category.parentId === newParentId) return;
    const all = await listCategories(category.section);
    if (!canMoveCategory(all, id, newParentId)) throw new InvalidCategoryMoveError();
    const siblings = await liveChildren(category.section, newParentId);
    await db.categories.update(id, {
      parentId: newParentId,
      order: nextOrder(siblings),
      ...touch(),
    });
  });
}

export async function reorderCategory(id: string, direction: -1 | 1): Promise<void> {
  await db.transaction('rw', db.categories, async () => {
    const category = await db.categories.get(id);
    if (!category) return;
    const siblings = await liveChildren(category.section, category.parentId);
    await db.categories.bulkUpdate(reorderWithin(siblings, id, direction));
  });
}

export async function deleteCategory(id: string): Promise<void> {
  await db.transaction('rw', db.categories, db.items, async () => {
    const category = await db.categories.get(id);
    if (!category) return;
    const [children, items] = await Promise.all([
      db.categories.where('parentId').equals(id).filter(isLive).count(),
      db.items.where('categoryId').equals(id).filter(isLive).count(),
    ]);
    if (children > 0 || items > 0) throw new CategoryNotEmptyError();
    const now = Date.now();
    await db.categories.update(id, { deletedAt: now, ...touch(now) });
  });
}
