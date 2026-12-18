import { ROOT, type Category, type Item } from '@/domain/types';

const meta = { createdAt: 1, updatedAt: 1, deletedAt: null, syncState: 'pending' as const };

export function makeCategory(overrides: Partial<Category> & Pick<Category, 'id'>): Category {
  return { section: 'amal', parentId: ROOT, name: overrides.id, order: 0, ...meta, ...overrides };
}

export function makeItem(overrides: Partial<Item> & Pick<Item, 'id'>): Item {
  return {
    section: 'amal',
    categoryId: ROOT,
    name: overrides.id,
    flag: 'flag',
    quranRefs: [],
    hadithRefs: [],
    links: [],
    recurrence: { type: 'daily' },
    order: 0,
    ...meta,
    ...overrides,
  };
}
