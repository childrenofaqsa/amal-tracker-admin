import { describe, expect, it } from 'vitest';
import { makeCategory, makeItem } from '@/test/factories';
import { groupDueItems } from './groupDue';

const friday = new Date(2026, 10, 6);

describe('groupDueItems', () => {
  it('groups due items by category path in tree order, uncategorized last', () => {
    const categories = [
      makeCategory({ id: 'b', name: 'খ', order: 1 }),
      makeCategory({ id: 'a', name: 'ক', order: 0 }),
      makeCategory({ id: 'a1', name: 'ক১', parentId: 'a' }),
      makeCategory({ id: 'z', name: 'অন্য', section: 'azkar' }),
    ];
    const items = [
      makeItem({ id: 'daily-b', categoryId: 'b' }),
      makeItem({
        id: 'friday-a1',
        categoryId: 'a1',
        recurrence: { type: 'weekly', weekdays: [5] },
      }),
      makeItem({ id: 'monday-a', categoryId: 'a', recurrence: { type: 'weekly', weekdays: [1] } }),
      makeItem({ id: 'loose', categoryId: 'root' }),
      makeItem({ id: 'other-section', section: 'azkar', categoryId: 'z' }),
    ];

    const groups = groupDueItems('amal', categories, items, friday);
    expect(groups.map((g) => [g.label, g.items.map((i) => i.id)])).toEqual([
      ['ক / ক১', ['friday-a1']],
      ['খ', ['daily-b']],
      [null, ['loose']],
    ]);
  });
});
