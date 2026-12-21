import { createFileRoute } from '@tanstack/react-router';
import { AppHeader, LoadingPage, PageBody } from '@/components/AppHeader';
import { useCategories } from '@/db/hooks';
import { SECTION_META } from '@/domain/sections';
import { ROOT } from '@/domain/types';
import { ItemForm } from '@/features/items/ItemForm';
import { useDoneNavigation } from '@/features/items/useDoneNavigation';

type NewItemSearch = { cat?: string };

export const Route = createFileRoute('/$section/new')({
  validateSearch: (search: Record<string, unknown>): NewItemSearch =>
    typeof search.cat === 'string' && search.cat ? { cat: search.cat } : {},
  component: NewItemPage,
});

function NewItemPage() {
  const { section } = Route.useParams();
  const { cat } = Route.useSearch();
  const categories = useCategories(section);
  const done = useDoneNavigation(section, cat ?? ROOT);
  const label = SECTION_META[section].label;

  return (
    <>
      <AppHeader
        subtitle={`নতুন ${label} যুক্ত করুন`}
        back={{ to: '/$section', params: { section }, search: cat ? { cat } : {} }}
      />
      {!categories && <LoadingPage />}
      <PageBody>
        {categories && (
          <ItemForm
            section={section}
            categories={categories}
            initialCategoryId={cat && categories.some((c) => c.id === cat) ? cat : ROOT}
            guardUnsavedChanges
            onDone={done}
          />
        )}
      </PageBody>
    </>
  );
}
