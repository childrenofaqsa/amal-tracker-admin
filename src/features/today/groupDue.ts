import { buildTree, categoryPathLabel, flattenTree, indexById } from '@/domain/categoryTree';
import { isDueOn } from '@/domain/recurrence';
import type { Category, Item, Section } from '@/domain/types';

export type DueGroup = { key: string; label: string | null; items: Item[] };

/**
 * Items of `section` due on `date`, grouped by category path in tree order.
 * Uncategorized items (or items whose category is gone) come last with a null label.
 */
export function groupDueItems(
  section: Section,
  categories: Category[],
  items: Item[],
  date: Date,
): DueGroup[] {
  const sectionCategories = categories.filter((c) => c.section === section);
  const byId = indexById(sectionCategories);
  const due = items.filter((i) => i.section === section && isDueOn(i.recurrence, date));

  const groups: DueGroup[] = [];
  for (const { category } of flattenTree(buildTree(sectionCategories))) {
    const inCategory = due.filter((i) => i.categoryId === category.id);
    if (inCategory.length > 0) {
      groups.push({
        key: category.id,
        label: categoryPathLabel(byId, category.id),
        items: inCategory,
      });
    }
  }
  const uncategorized = due.filter((i) => !byId.has(i.categoryId));
  if (uncategorized.length > 0) groups.push({ key: 'root', label: null, items: uncategorized });
  return groups;
}
