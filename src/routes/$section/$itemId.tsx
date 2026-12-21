import { createFileRoute, Link } from '@tanstack/react-router';
import { AppHeader, LoadingPage, PageBody } from '@/components/AppHeader';
import { buttonVariants } from '@/components/ui/button';
import { useCategories, useItem } from '@/db/hooks';
import { SECTION_META } from '@/domain/sections';
import { ROOT } from '@/domain/types';
import { ItemForm } from '@/features/items/ItemForm';
import { useDoneNavigation } from '@/features/items/useDoneNavigation';

export const Route = createFileRoute('/$section/$itemId')({
  component: EditItemPage,
});

function EditItemPage() {
  const { section, itemId } = Route.useParams();
  const item = useItem(itemId);
  const categories = useCategories(section);
  const done = useDoneNavigation(section);
  const label = SECTION_META[section].label;
  const found = item && item.section === section ? item : null;
  const backCat = found && found.categoryId !== ROOT ? found.categoryId : undefined;

  return (
    <>
      <AppHeader
        subtitle={`${label} সম্পাদনা`}
        back={{ to: '/$section', params: { section }, search: backCat ? { cat: backCat } : {} }}
      />
      {(item === undefined || !categories) && <LoadingPage />}
      <PageBody>
        {item !== undefined && categories && !found && (
          <div className="rounded-2xl bg-white p-6 text-center shadow-sm">
            <p className="font-semibold">এই {label}টি পাওয়া যায়নি</p>
            <Link
              to="/$section"
              params={{ section }}
              className={buttonVariants({ className: 'mt-4' })}
            >
              তালিকায় ফিরে যান
            </Link>
          </div>
        )}
        {found && categories && (
          <ItemForm
            key={found.id}
            section={section}
            categories={categories}
            item={found}
            initialCategoryId={found.categoryId}
            guardUnsavedChanges
            onDone={done}
          />
        )}
      </PageBody>
    </>
  );
}
