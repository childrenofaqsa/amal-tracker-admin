import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { ChevronLeft, FolderPlus, FolderTree, Plus } from 'lucide-react';
import { AppHeader, LoadingPage, PageBody } from '@/components/AppHeader';
import { buttonVariants } from '@/components/ui/button';
import { Select } from '@/components/ui/input';
import { useCategories, useItems } from '@/db/hooks';
import {
  buildTree,
  categoryPathLabel,
  childrenOf,
  countItemsDeep,
  flattenTree,
  getAncestors,
  indexById,
} from '@/domain/categoryTree';
import { SECTION_META } from '@/domain/sections';
import { ROOT, type Section } from '@/domain/types';
import { CategoryCard } from '@/features/categories/CategoryCard';
import { ItemCard } from '@/features/items/ItemCard';
import { toBnDigits } from '@/lib/bn';

type SectionSearch = { cat?: string };

export const Route = createFileRoute('/$section/')({
  validateSearch: (search: Record<string, unknown>): SectionSearch =>
    typeof search.cat === 'string' && search.cat ? { cat: search.cat } : {},
  component: SectionPage,
});

function SectionPage() {
  const { section } = Route.useParams();
  const { cat } = Route.useSearch();
  const navigate = useNavigate();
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
          </>
        )}

        {categories.length > 0 && (
          <div>
            <label
              htmlFor="category-jump"
              className="mb-1 block text-sm font-medium text-stone-700"
            >
              ক্যাটাগরিতে যান
            </label>
            <Select
              id="category-jump"
              value={current?.id ?? ROOT}
              onChange={(event) => {
                const id = event.target.value;
                void navigate({
                  to: '/$section',
                  params: { section },
                  search: id === ROOT ? {} : { cat: id },
                });
              }}
            >
              <option value={ROOT}>মূল ক্যাটাগরি</option>
              {flattenTree(buildTree(categories)).map(({ category }) => (
                <option key={category.id} value={category.id}>
                  {categoryPathLabel(byId, category.id)}
                </option>
              ))}
            </Select>
          </div>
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
            state={{ itemFormOrigin: true }}
            className={buttonVariants()}
          >
            <Plus /> নতুন {meta.label}
          </Link>
          <Link
            to="/$section/categories/new"
            params={{ section }}
            search={{ parent: currentId, cat: current?.id ?? ROOT }}
            state={{ categoryCreateOrigin: true }}
            className={`${buttonVariants({ variant: 'outline' })} min-h-11`}
          >
            <FolderPlus /> {current ? 'উপ-ক্যাটাগরি' : 'ক্যাটাগরি'}
          </Link>
          <Link
            to="/$section/categories"
            params={{ section }}
            search={current ? { cat: current.id } : {}}
            className={buttonVariants({ variant: 'ghost' })}
          >
            <FolderTree /> ক্যাটাগরি ব্যবস্থাপনা
          </Link>
        </div>
        <p className="text-sm text-stone-600">নতুন আইটেম ও ক্যাটাগরি আলাদা পাতায় তৈরি হবে।</p>

        {childCategories.length > 0 && (
          <section aria-label="ক্যাটাগরি" className="space-y-3">
            {childCategories.map((category) => (
              <CategoryCard
                key={category.id}
                section={section}
                category={category}
                categories={categories}
                counts={counts}
                originCategoryId={current?.id}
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
