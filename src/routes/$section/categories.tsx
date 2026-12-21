import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowDown, ArrowUp, FolderPlus, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { AppHeader, LoadingPage, PageBody } from '@/components/AppHeader';
import { buttonVariants, Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/dialog';
import { deleteCategory, reorderCategory } from '@/db/categoriesRepo';
import { useCategories, useItems } from '@/db/hooks';
import { buildTree, countItemsDeep, flattenTree } from '@/domain/categoryTree';
import { SECTION_META } from '@/domain/sections';
import { ROOT, type Category } from '@/domain/types';
import { CategoryDialog, type CategoryDialogMode } from '@/features/categories/CategoryDialog';
import { toBnDigits } from '@/lib/bn';
import { CategoryIcon, categoryColor } from '@/lib/categoryStyle';
import { cn } from '@/lib/utils';
import { toast } from '@/stores/uiStore';

export const Route = createFileRoute('/$section/categories')({
  validateSearch: (search: Record<string, unknown>): { cat?: string } =>
    typeof search.cat === 'string' && search.cat ? { cat: search.cat } : {},
  component: CategoryManagerPage,
});

function CategoryManagerPage() {
  const { section } = Route.useParams();
  const { cat } = Route.useSearch();
  const categories = useCategories(section);
  const items = useItems(section);
  const [dialog, setDialog] = useState<CategoryDialogMode | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const meta = SECTION_META[section];

  const header = (
    <AppHeader
      subtitle={`${meta.label}: ক্যাটাগরি ব্যবস্থাপনা`}
      back={{ to: '/$section', params: { section }, search: cat ? { cat } : {} }}
    />
  );
  if (!categories || !items)
    return (
      <>
        {header}
        <LoadingPage />
      </>
    );

  const flat = flattenTree(buildTree(categories));
  const counts = countItemsDeep(categories, items);
  const siblingsOf = (c: Category) => flat.filter((f) => f.category.parentId === c.parentId);

  return (
    <>
      {header}
      <PageBody>
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm text-stone-500">
            মোট {toBnDigits(categories.length)}টি ক্যাটাগরি। ভেতরে আমল বা উপ-ক্যাটাগরি থাকলে মুছে ফেলা যাবে না।
          </p>
          <Link
            to="/$section/categories/new"
            params={{ section }}
            search={{ parent: ROOT, manager: '1', ...(cat ? { cat } : {}) }}
            state={{ categoryCreateOrigin: true }}
            className={`${buttonVariants()} min-h-11`}
          >
            <Plus /> ক্যাটাগরি
          </Link>
        </div>

        {flat.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-stone-300 bg-white/60 p-8 text-center text-sm text-stone-500">
            এখনো কোনো ক্যাটাগরি নেই।
          </div>
        ) : (
          <ul className="divide-y divide-stone-100 overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm">
            {flat.map(({ category, depth }) => {
              const siblings = siblingsOf(category);
              const position = siblings.findIndex((s) => s.category.id === category.id);
              const hasChildren = categories.some((c) => c.parentId === category.id);
              const total = counts.get(category.id) ?? 0;
              const deletable = !hasChildren && total === 0;
              return (
                <li
                  key={category.id}
                  className="flex flex-col gap-2 py-2 pr-2 sm:flex-row sm:items-center"
                  style={{ paddingLeft: `${0.75 + Math.min(depth, 3) * 1.25}rem` }}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <span
                      className={cn(
                        'grid size-9 shrink-0 place-items-center rounded-full',
                        categoryColor(category.color).circle,
                      )}
                    >
                      <CategoryIcon name={category.icon} className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{category.name}</span>
                      <span className="block text-xs text-stone-600">
                        {toBnDigits(total)}টি {meta.label}
                      </span>
                    </span>
                  </div>
                  <div className="flex flex-wrap justify-end gap-2">
                    <Button
                      variant="ghost"
                      size="md"
                      className="min-h-11"
                      aria-label={`${category.name} উপরে সরান`}
                      disabled={position <= 0}
                      onClick={() => reorderCategory(category.id, -1)}
                    >
                      <ArrowUp />
                      উপরে
                    </Button>
                    <Button
                      variant="ghost"
                      size="md"
                      className="min-h-11"
                      aria-label={`${category.name} নিচে সরান`}
                      disabled={position === siblings.length - 1}
                      onClick={() => reorderCategory(category.id, 1)}
                    >
                      <ArrowDown />
                      নিচে
                    </Button>
                    <Link
                      to="/$section/categories/new"
                      params={{ section }}
                      search={{ parent: category.id, manager: '1', ...(cat ? { cat } : {}) }}
                      state={{ categoryCreateOrigin: true }}
                      className={`${buttonVariants({ variant: 'ghost', size: 'md' })} min-h-11`}
                      aria-label={`${category.name}-এ উপ-ক্যাটাগরি যুক্ত করুন`}
                    >
                      <FolderPlus />
                      উপ-ক্যাটাগরি
                    </Link>
                    <Button
                      variant="ghost"
                      size="md"
                      className="min-h-11"
                      aria-label={`${category.name} সম্পাদনা`}
                      onClick={() => setDialog({ kind: 'edit', category })}
                    >
                      <Pencil />
                      সম্পাদনা
                    </Button>
                    <Button
                      variant="dangerGhost"
                      size="md"
                      className="min-h-11"
                      aria-label={`${category.name} মুছে ফেলুন`}
                      title={deletable ? undefined : 'আগে ভেতরের আমল ও উপ-ক্যাটাগরি সরান'}
                      disabled={!deletable}
                      onClick={() => setDeleting(category)}
                    >
                      <Trash2 />
                      মুছুন
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </PageBody>

      <CategoryDialog
        section={section}
        categories={categories}
        mode={dialog}
        onClose={() => setDialog(null)}
      />
      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`"${deleting?.name ?? ''}" মুছে ফেলবেন?`}
        onConfirm={async () => {
          if (!deleting) return;
          try {
            await deleteCategory(deleting.id);
            toast('ক্যাটাগরি মুছে ফেলা হয়েছে');
          } catch (e) {
            toast(e instanceof Error ? e.message : 'মুছে ফেলা যায়নি', 'error');
          }
        }}
      />
    </>
  );
}
