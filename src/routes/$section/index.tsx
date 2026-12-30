import { createFileRoute, Link } from '@tanstack/react-router';
import { BookOpen, ChevronLeft, FolderOpen, Plus } from 'lucide-react';
import { AppHeader, LoadingPage, PageBody } from '@/components/AppHeader';
import { buttonVariants } from '@/components/ui/button';
import { useCategories, useItems } from '@/db/hooks';
import { childrenOf, countItemsDeep, getAncestors, indexById } from '@/domain/categoryTree';
import { SECTION_META } from '@/domain/sections';
import { ROOT, type Category, type Item, type Section } from '@/domain/types';
import { CategoryCard } from '@/features/categories/CategoryCard';
import { CategoryMenu } from '@/features/categories/CategoryMenu';
import { ReadingView } from '@/features/categories/ReadingView';
import { ItemCard } from '@/features/items/ItemCard';
import { toBnDigits } from '@/lib/bn';

type SectionSearch = { cat?: string; mode?: 'read' };

export const Route = createFileRoute('/$section/')({
  validateSearch: (search: Record<string, unknown>): SectionSearch => ({
    ...(typeof search.cat === 'string' && search.cat ? { cat: search.cat } : {}),
    ...(search.mode === 'read' ? { mode: 'read' } : {}),
  }),
  component: SectionPage,
});

function SectionPage() {
  const { section } = Route.useParams();
  const { cat, mode } = Route.useSearch();
  const reading = mode === 'read';
  const categories = useCategories(section);
  const items = useItems(section);
  const meta = SECTION_META[section];

  if (!categories || !items) {
    return (
      <>
        <AppHeader subtitle={meta.tagline} />
        <LoadingPage />
      </>
    );
  }

  const byId = indexById(categories);
  const current = cat ? byId.get(cat) : undefined;
  const parentCat = current && current.parentId !== ROOT ? current.parentId : undefined;

  return (
    <>
      <AppHeader
        subtitle={reading ? `${meta.label}: পড়ার মোড` : (current?.name ?? meta.tagline)}
        back={
          current && !reading
            ? { to: '/$section', params: { section }, search: parentCat ? { cat: parentCat } : {} }
            : undefined
        }
      />
      <PageBody>
        <nav
          aria-label="দেখার ধরন"
          className="relative mt-2 flex rounded-full border border-stone-200 bg-white p-1 shadow-xs"
        >
          <Link
            to="/$section"
            params={{ section }}
            search={current ? { cat: current.id } : {}}
            replace
            activeOptions={{ exact: true }}
            className={buttonVariants({
              variant: reading ? 'ghost' : 'primary',
              className: 'flex-1',
            })}
          >
            <FolderOpen /> ফোল্ডার
          </Link>
          <Link
            to="/$section"
            params={{ section }}
            search={{ cat: current?.id, mode: 'read' }}
            replace
            activeOptions={{ exact: true }}
            className={buttonVariants({
              variant: reading ? 'primary' : 'ghost',
              className: 'flex-1',
            })}
          >
            <BookOpen /> পড়ার মোড
          </Link>
        </nav>
        {cat && !current && !reading && (
          <p className="rounded-2xl bg-amber-50 p-3 text-sm text-amber-800">
            ক্যাটাগরিটি পাওয়া যায়নি, মূল ফোল্ডার দেখানো হচ্ছে।
          </p>
        )}
        {reading ? (
          <ReadingView key={section} section={section} categories={categories} items={items} />
        ) : (
          <FolderView
            section={section}
            categories={categories}
            items={items}
            current={current}
            byId={byId}
          />
        )}
      </PageBody>
    </>
  );
}

function FolderView({
  section,
  categories,
  items,
  current,
  byId,
}: {
  section: Section;
  categories: Category[];
  items: Item[];
  current?: Category;
  byId: Map<string, Category>;
}) {
  const meta = SECTION_META[section];
  const currentId = current?.id ?? ROOT;
  const childCategories = childrenOf(categories, currentId);
  const counts = countItemsDeep(categories, items);
  const directItems = items.filter((item) =>
    current
      ? item.categoryId === current.id
      : item.categoryId === ROOT || !byId.has(item.categoryId),
  );

  return (
    <>
      {current ? (
        <Breadcrumbs section={section} trail={getAncestors(byId, current.id)} />
      ) : (
        <VerseBanner text={meta.verse.text} source={meta.verse.source} />
      )}
      <div className="flex items-center justify-between gap-2">
        <Link
          to="/$section/new"
          params={{ section }}
          search={current ? { cat: current.id } : {}}
          state={{ itemFormOrigin: true }}
          className={buttonVariants({ className: 'min-h-11' })}
        >
          <Plus /> নতুন {meta.label}
        </Link>
        <CategoryMenu section={section} parentId={currentId} />
      </div>

      {childCategories.length > 0 && (
        <section aria-label="ক্যাটাগরি" className="space-y-3">
          {childCategories.map((category) => (
            <CategoryCard
              key={category.id}
              section={section}
              category={category}
              count={counts.get(category.id) ?? 0}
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
        মূল ক্যাটাগরি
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
