import { createFileRoute, Link, useLocation, useNavigate, useRouter } from '@tanstack/react-router';
import { AppHeader, LoadingPage, PageBody } from '@/components/AppHeader';
import { buttonVariants } from '@/components/ui/button';
import { useCategories } from '@/db/hooks';
import { SECTION_META } from '@/domain/sections';
import { ROOT } from '@/domain/types';
import { CategoryForm } from '@/features/categories/CategoryDialog';

declare module '@tanstack/history' {
  interface HistoryState {
    categoryCreateOrigin?: boolean;
  }
}

type NewCategorySearch = {
  parent?: string;
  cat?: string;
  manager?: '1';
};

export const Route = createFileRoute('/$section/categories_/new')({
  validateSearch: (search: Record<string, unknown>): NewCategorySearch => ({
    ...(typeof search.parent === 'string' && search.parent ? { parent: search.parent } : {}),
    ...(typeof search.cat === 'string' && search.cat ? { cat: search.cat } : {}),
    ...(search.manager === '1' ? { manager: '1' } : {}),
  }),
  component: NewCategoryPage,
});

function NewCategoryPage() {
  const { section } = Route.useParams();
  const { parent, cat, manager } = Route.useSearch();
  const navigate = useNavigate();
  const router = useRouter();
  const categoryCreateOrigin = useLocation({
    select: (location) => location.state.categoryCreateOrigin,
  });
  const categories = useCategories(section);
  const parentId = parent ?? ROOT;
  const parentCategory =
    parentId === ROOT ? undefined : categories?.find((category) => category.id === parentId);
  const backTo =
    manager === '1'
      ? {
          to: '/$section/categories' as const,
          params: { section },
          search: cat && cat !== ROOT ? { cat } : {},
        }
      : {
          to: '/$section' as const,
          params: { section },
          search: cat
            ? cat === ROOT
              ? {}
              : { cat }
            : parentCategory
              ? { cat: parentCategory.id }
              : {},
        };
  const subtitle = parentCategory
    ? `${parentCategory.name}: নতুন উপ-ক্যাটাগরি`
    : `${SECTION_META[section].label}: নতুন ক্যাটাগরি`;

  return (
    <>
      <AppHeader subtitle={subtitle} back={backTo} />
      {!categories ? (
        <LoadingPage />
      ) : parentId !== ROOT && !parentCategory ? (
        <PageBody>
          <p role="alert" className="rounded-2xl bg-amber-50 p-4 text-sm text-amber-800">
            মূল ক্যাটাগরিটি পাওয়া যায়নি। অন্য একটি ক্যাটাগরি বেছে নিন।
          </p>
          <Link
            to="/$section"
            params={{ section }}
            className={buttonVariants({ variant: 'outline' })}
          >
            মূল ক্যাটাগরিতে যান
          </Link>
        </PageBody>
      ) : (
        <PageBody>
          <h2 className="text-sm font-semibold text-stone-700">
            {parentCategory ? `${parentCategory.name}-এর অধীনে` : 'সর্বোচ্চ স্তরের ক্যাটাগরি'}
          </h2>
          <CategoryForm
            section={section}
            categories={categories}
            mode={{ kind: 'create', parentId }}
            protectUnsavedChanges
            onDone={() => {
              const originRouteId = manager === '1' ? '/$section/categories' : '/$section/';
              void navigate({ ...backTo, replace: true }).then(() => {
                const reachedOrigin = router.state.matches.some(
                  (match) => match.routeId === originRouteId && match.params.section === section,
                );
                if (categoryCreateOrigin && reachedOrigin) {
                  router.history.back();
                }
              });
            }}
          />
        </PageBody>
      )}
    </>
  );
}
