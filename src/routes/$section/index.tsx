import { createFileRoute, Link } from '@tanstack/react-router';
import { ChevronLeft, FolderPlus, FolderTree, Plus, Star } from 'lucide-react';
import { useState } from 'react';
import { AppHeader, PageBody } from '@/components/AppHeader';
import { buttonVariants, Button } from '@/components/ui/button';
import { useCategories, useItems } from '@/db/hooks';
import { childrenOf, countItemsDeep, getAncestors, indexById } from '@/domain/categoryTree';
import { SECTION_META } from '@/domain/sections';
import { ROOT, type Section } from '@/domain/types';
import { CategoryCard } from '@/features/categories/CategoryCard';
import { CategoryDialog, type CategoryDialogMode } from '@/features/categories/CategoryDialog';
import { ItemCard } from '@/features/items/ItemCard';
import { toBnDigits } from '@/lib/bn';
import { cn } from '@/lib/utils';

type SectionSearch = { cat?: string };

export const Route = createFileRoute('/$section/')({
  validateSearch: (search: Record<string, unknown>): SectionSearch =>
    typeof search.cat === 'string' && search.cat ? { cat: search.cat } : {},
  component: SectionPage,
});

function SectionPage() {
  const { section } = Route.useParams();
  const { cat } = Route.useSearch();
  const categories = useCategories(section);
  const items = useItems(section);
  const [dialog, setDialog] = useState<CategoryDialogMode | null>(null);
  const meta = SECTION_META[section];

  if (!categories || !items) {
    return <AppHeader subtitle={meta.tagline} />;
  }

  const byId = indexById(categories);
  const current = cat ? byId.get(cat) : undefined;
  const currentId = current?.id ?? ROOT;
  const trail = current ? getAncestors(byId, current.id) : [];
  const childCategories = childrenOf(categories, currentId);
  const counts = countItemsDeep(categories, items);
  const directItems = items.filter((item) =>
    current
      ? item.categoryId === current.id
      : item.categoryId === ROOT || !byId.has(item.categoryId),
  );
  const parentCat = current && current.parentId !== ROOT ? current.parentId : undefined;

  return (
    <>
      <AppHeader
        subtitle={current ? current.name : meta.tagline}
        back={
          current
            ? { to: '/$section', params: { section }, search: parentCat ? { cat: parentCat } : {} }
            : undefined
        }
      />
      <PageBody>
        {current ? (
          <Breadcrumbs section={section} trail={trail} />
        ) : (
          <>
            <VerseBanner text={meta.verse.text} source={meta.verse.source} />
            <CategoryChips section={section} categories={childCategories} />
          </>
        )}

        {cat && !current && (
          <p className="rounded-2xl bg-amber-50 p-3 text-sm text-amber-800">
            ক্যাটাগরিটি পাওয়া যায়নি, সকল {meta.label} দেখানো হচ্ছে।
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          <Link
            to="/$section/new"
            params={{ section }}
            search={current ? { cat: current.id } : {}}
            className={buttonVariants()}
          >
            <Plus /> নতুন {meta.label}
          </Link>
          <Button
            variant="outline"
            onClick={() => setDialog({ kind: 'create', parentId: currentId })}
          >
            <FolderPlus /> {current ? 'উপ-ক্যাটাগরি' : 'ক্যাটাগরি'}
          </Button>
          <Link
            to="/$section/categories"
            params={{ section }}
            className={buttonVariants({ variant: 'ghost' })}
          >
            <FolderTree /> ক্যাটাগরি ব্যবস্থাপনা
          </Link>
        </div>

        {childCategories.length > 0 && (
          <section aria-label="ক্যাটাগরি" className="space-y-3">
            {childCategories.map((category) => (
              <CategoryCard
                key={category.id}
                section={section}
                category={category}
                categories={categories}
                counts={counts}
                onAddChild={(parentId) => setDialog({ kind: 'create', parentId })}
              />
            ))}
          </section>
        )}

        {directItems.length > 0 && (
          <section aria-labelledby="items-heading" className="space-y-2">
            <h2 id="items-heading" className="px-1 text-sm font-semibold text-stone-500">
              {current ? `${current.name}-এর ${meta.label}` : `ক্যাটাগরিহীন ${meta.label}`} (
              {toBnDigits(directItems.length)})
            </h2>
            {directItems.map((item, index) => (
              <ItemCard
                key={item.id}
                item={item}
                manage={{ isFirst: index === 0, isLast: index === directItems.length - 1 }}
              />
            ))}
          </section>
        )}

        {childCategories.length === 0 && directItems.length === 0 && (
          <div className="rounded-3xl border border-dashed border-stone-300 bg-white/60 p-8 text-center">
            <p className="font-semibold text-stone-700">এখানে এখনো কিছু নেই</p>
            <p className="mt-1 text-sm text-stone-500">নতুন {meta.label} বা ক্যাটাগরি যুক্ত করে শুরু করুন।</p>
          </div>
        )}
      </PageBody>

      <CategoryDialog
        section={section}
        categories={categories}
        mode={dialog}
        onClose={() => setDialog(null)}
      />
    </>
  );
}

function VerseBanner({ text, source }: { text: string; source: string }) {
  return (
    <figure className="rounded-3xl border border-brand-100 bg-linear-to-br from-brand-50 to-amber-50/60 px-5 py-4 text-center shadow-xs">
      <blockquote className="leading-relaxed font-medium text-brand-900">“{text}”</blockquote>
      <figcaption className="mt-1 text-xs text-stone-500">— {source} —</figcaption>
    </figure>
  );
}

function CategoryChips({
  section,
  categories,
}: {
  section: Section;
  categories: { id: string; name: string }[];
}) {
  if (categories.length === 0) return null;
  const chip =
    'inline-flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition-colors';
  return (
    <nav aria-label="ক্যাটাগরি ফিল্টার" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
      <span className={cn(chip, 'border-brand-800 bg-brand-800 text-white')}>
        <Star className="size-4 fill-amber-300 text-amber-300" aria-hidden />
        সকল {SECTION_META[section].label}
      </span>
      {categories.map((c) => (
        <Link
          key={c.id}
          to="/$section"
          params={{ section }}
          search={{ cat: c.id }}
          className={cn(chip, 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50')}
        >
          {c.name}
        </Link>
      ))}
    </nav>
  );
}

function Breadcrumbs({
  section,
  trail,
}: {
  section: Section;
  trail: { id: string; name: string }[];
}) {
  return (
    <nav aria-label="অবস্থান" className="flex flex-wrap items-center gap-1 text-sm">
      <Link to="/$section" params={{ section }} className="text-brand-700 hover:underline">
        সকল {SECTION_META[section].label}
      </Link>
      {trail.map((c, i) => (
        <span key={c.id} className="flex items-center gap-1">
          <ChevronLeft className="size-4 rotate-180 text-stone-400" aria-hidden />
          {i === trail.length - 1 ? (
            <span aria-current="page" className="font-semibold text-stone-700">
              {c.name}
            </span>
          ) : (
            <Link
              to="/$section"
              params={{ section }}
              search={{ cat: c.id }}
              className="text-brand-700 hover:underline"
            >
              {c.name}
            </Link>
          )}
        </span>
      ))}
    </nav>
  );
}
