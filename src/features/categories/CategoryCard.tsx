import { Link } from '@tanstack/react-router';
import { ChevronRight } from 'lucide-react';
import { CountBadge } from '@/components/CollapsibleCard';
import type { Category, Section } from '@/domain/types';
import { toBnDigits } from '@/lib/bn';
import { CategoryIcon, categoryColor } from '@/lib/categoryStyle';
import { cn } from '@/lib/utils';

type CategoryCardProps = {
  section: Section;
  category: Category;
  count: number;
};

export function CategoryCard({ section, category, count }: CategoryCardProps) {
  const color = categoryColor(category.color);
  return (
    <Link
      to="/$section"
      params={{ section }}
      search={{ cat: category.id }}
      className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-white p-3 shadow-xs transition-colors hover:border-brand-200 hover:bg-brand-50"
    >
      <span className={cn('grid size-11 shrink-0 place-items-center rounded-xl', color.circle)}>
        <CategoryIcon name={category.icon} className="size-6" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold wrap-anywhere text-stone-800">{category.name}</span>
        {category.description && (
          <span className="block truncate text-sm text-stone-500">{category.description}</span>
        )}
      </span>
      <CountBadge count={toBnDigits(count)} className={color.badge} />
      <ChevronRight className="size-5 shrink-0 text-stone-500" aria-hidden />
    </Link>
  );
}
