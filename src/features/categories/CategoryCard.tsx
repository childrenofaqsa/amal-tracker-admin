import { Link } from '@tanstack/react-router';
import { ChevronDown, Plus } from 'lucide-react';
import { Collapsible } from 'radix-ui';
import { childrenOf } from '@/domain/categoryTree';
import { ROOT, type Category, type Section } from '@/domain/types';
import { toBnDigits } from '@/lib/bn';
import { CategoryIcon, categoryColor } from '@/lib/categoryStyle';
import { cn } from '@/lib/utils';
import { useCollapsed } from '@/stores/uiStore';

type CategoryCardProps = {
  section: Section;
  category: Category;
  categories: Category[];
  counts: Map<string, number>;
  originCategoryId?: string;
};

export function CategoryCard({
  section,
  category,
  categories,
  counts,
  originCategoryId,
}: CategoryCardProps) {
  const [open, setOpen] = useCollapsed(`category:${category.id}`, false);
  const color = categoryColor(category.color);
  const children = childrenOf(categories, category.id);

  return (
    <Collapsible.Root
      open={open}
      onOpenChange={setOpen}
      className="overflow-hidden rounded-3xl border border-stone-200/80 bg-white shadow-sm"
    >
      <div className="flex items-center gap-3 p-3">
        <Link
          to="/$section"
          params={{ section }}
          search={{ cat: category.id }}
          className="flex min-w-0 flex-1 items-center gap-3"
        >
          <span
            className={cn('grid size-14 shrink-0 place-items-center rounded-full', color.circle)}
          >
            <CategoryIcon name={category.icon} className="size-7" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-lg font-bold text-stone-800">{category.name}</span>
            {category.description && (
              <span className="block truncate text-xs text-stone-500">{category.description}</span>
            )}
          </span>
        </Link>
        <span
          className={cn(
            'grid h-7 min-w-7 place-items-center rounded-full px-2 text-sm font-semibold',
            color.badge,
          )}
          title="মোট সংখ্যা"
        >
          {toBnDigits(counts.get(category.id) ?? 0)}
        </span>
        <Collapsible.Trigger
          aria-label={`${category.name} ${open ? 'বন্ধ করুন' : 'খুলুন'}`}
          className="grid size-11 shrink-0 place-items-center rounded-full text-stone-500 hover:bg-stone-100"
        >
          <ChevronDown className={cn('size-5 transition-transform', open && 'rotate-180')} />
        </Collapsible.Trigger>
      </div>
      <Collapsible.Content className={cn('border-t p-3', color.tile)}>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {children.map((child) => (
            <Link
              key={child.id}
              to="/$section"
              params={{ section }}
              search={{ cat: child.id }}
              className="flex flex-col items-center gap-1 rounded-2xl border border-white bg-white/80 p-3 text-center shadow-xs transition-colors hover:bg-white"
            >
              <CategoryIcon
                name={child.icon}
                className={cn('size-7', categoryColor(child.color).text)}
              />
              <span className="line-clamp-2 text-sm font-medium text-stone-700">{child.name}</span>
              <span className="text-xs text-stone-600">
                {toBnDigits(counts.get(child.id) ?? 0)}টি
              </span>
            </Link>
          ))}
          <Link
            to="/$section/categories/new"
            params={{ section }}
            search={{ parent: category.id, cat: originCategoryId ?? ROOT }}
            state={{ categoryCreateOrigin: true }}
            className="flex min-h-11 flex-col items-center justify-center gap-1 rounded-2xl border border-dashed border-stone-300 p-3 text-sm text-stone-500 hover:bg-white/60"
          >
            <Plus className="size-6" aria-hidden />
            উপ-ক্যাটাগরি
          </Link>
        </div>
      </Collapsible.Content>
    </Collapsible.Root>
  );
}
