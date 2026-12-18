import { describe, expect, it } from 'vitest';
import { makeCategory, makeItem } from '@/test/factories';
import {
  buildTree,
  canMoveCategory,
  categoryPathLabel,
  countItemsDeep,
  flattenTree,
  getAncestors,
  getDescendantIds,
  indexById,
} from './categoryTree';

const categories = [
  makeCategory({ id: 'prayer', name: 'নামাজ', order: 1 }),
  makeCategory({ id: 'self', name: 'আত্মশুদ্ধি', order: 0 }),
  makeCategory({ id: 'sunnah', name: 'সুন্নত', parentId: 'prayer', order: 0 }),
  makeCategory({ id: 'tahajjud', name: 'তাহাজ্জুদ', parentId: 'sunnah', order: 0 }),
  makeCategory({ id: 'orphan', name: 'অনাথ', parentId: 'missing', order: 5 }),
];

describe('categoryTree', () => {
  it('builds a sorted tree and promotes orphans to the top level', () => {
    const tree = buildTree(categories);
    expect(tree.map((n) => n.id)).toEqual(['self', 'prayer', 'orphan']);
    expect(tree[1]?.children[0]?.children[0]?.id).toBe('tahajjud');
  });

  it('flattens with depth', () => {
    const flat = flattenTree(buildTree(categories));
    expect(flat.map((f) => [f.category.id, f.depth])).toEqual([
      ['self', 0],
      ['prayer', 0],
      ['sunnah', 1],
      ['tahajjud', 2],
      ['orphan', 0],
    ]);
  });

  it('returns ancestors and a path label', () => {
    const byId = indexById(categories);
    expect(getAncestors(byId, 'tahajjud').map((c) => c.id)).toEqual([
      'prayer',
      'sunnah',
      'tahajjud',
    ]);
    expect(categoryPathLabel(byId, 'tahajjud')).toBe('নামাজ / সুন্নত / তাহাজ্জুদ');
  });

  it('survives cycles in corrupted data', () => {
    const cyclic = [
      makeCategory({ id: 'a', parentId: 'b' }),
      makeCategory({ id: 'b', parentId: 'a' }),
    ];
    expect(getAncestors(indexById(cyclic), 'a').map((c) => c.id)).toEqual(['b', 'a']);
    expect(getDescendantIds(cyclic, 'a')).toEqual(new Set(['b']));
  });

  it('collects descendants', () => {
    expect(getDescendantIds(categories, 'prayer')).toEqual(new Set(['sunnah', 'tahajjud']));
  });

  it('prevents moving a category into itself or its descendants', () => {
    expect(canMoveCategory(categories, 'prayer', 'prayer')).toBe(false);
    expect(canMoveCategory(categories, 'prayer', 'tahajjud')).toBe(false);
    expect(canMoveCategory(categories, 'tahajjud', 'self')).toBe(true);
    expect(canMoveCategory(categories, 'sunnah', 'root')).toBe(true);
    expect(canMoveCategory(categories, 'sunnah', 'does-not-exist')).toBe(false);
  });

  it('counts items including nested categories', () => {
    const items = [
      makeItem({ id: 'i1', categoryId: 'tahajjud' }),
      makeItem({ id: 'i2', categoryId: 'sunnah' }),
      makeItem({ id: 'i3', categoryId: 'prayer' }),
      makeItem({ id: 'i4', categoryId: 'self' }),
    ];
    const counts = countItemsDeep(categories, items);
    expect(counts.get('prayer')).toBe(3);
    expect(counts.get('sunnah')).toBe(2);
    expect(counts.get('self')).toBe(1);
    expect(counts.get('orphan')).toBe(0);
  });
});
