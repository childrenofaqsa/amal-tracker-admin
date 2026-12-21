import { Select } from '@/components/ui/input';
import { buildTree, categoryPathLabel, flattenTree, indexById } from '@/domain/categoryTree';
import { ROOT, type Category } from '@/domain/types';

type CategoryPickerProps = {
  id?: string;
  categories: Category[];
  value: string;
  onChange: (categoryId: string) => void;
  rootLabel: string;
  /** Categories that cannot be chosen (e.g. a category and its descendants when moving it). */
  excludeIds?: Set<string>;
};

export function CategoryPicker({
  id,
  categories,
  value,
  onChange,
  rootLabel,
  excludeIds,
}: CategoryPickerProps) {
  const options = flattenTree(buildTree(categories));
  const byId = indexById(categories);

  return (
    <Select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value={ROOT}>{rootLabel}</option>
      {options.map(({ category }) => (
        <option key={category.id} value={category.id} disabled={excludeIds?.has(category.id)}>
          {categoryPathLabel(byId, category.id)}
        </option>
      ))}
    </Select>
  );
}
