import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowDown, ArrowUp, FolderPlus, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { AppHeader, LoadingPage, PageBody } from '@/components/AppHeader';
import { buttonVariants, Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/dialog';
import { deleteCategory, reorderCategory } from '@/db/categoriesRepo';
import { useCategories, useItems } from '@/db/hooks';
import { buildTree, childrenOf, countItemsDeep, flattenTree } from '@/domain/categoryTree';
import { SECTION_META } from '@/domain/sections';
import { ROOT, type Category } from '@/domain/types';
import { CategoryDialog, type CategoryDialogMode } from '@/features/categories/CategoryDialog';
import { toBnDigits } from '@/lib/bn';
import { CategoryIcon, categoryColor } from '@/lib/categoryStyle';
import { cn } from '@/lib/utils';
import { toast } from '@/stores/uiStore';

type ManagerSearch = { cat?: string; action?: 'reorder' | 'remove' };

export const Route = createFileRoute('/$section/categories')({
  validateSearch: (search: Record<string, unknown>): ManagerSearch => ({
    ...(typeof search.cat === 'string' && search.cat ? { cat: search.cat } : {}),
    ...(search.action === 'reorder' || search.action === 'remove' ? { action: search.action } : {}),
  }),
  component: CategoryManagerPage,
});

async function reorder(id: string, direction: -1 | 1) {
  try {
    await reorderCategory(id, direction);
  } catch (error) {
    toast(error instanceof Error ? error.message : 'ক্যাটাগরি সাজানো যায়নি', 'error');
  }
}

function CategoryManagerPage() {
  const { section } = Route.useParams();
  const { cat, action } = Route.useSearch();
  const categories = useCategories(section);
  const items = useItems(section);
  const [dialog, setDialog] = useState<CategoryDialogMode | null>(null);
  const [deleting, setDeleting] = useState<Category | null>(null);
  const meta = SECTION_META[section];
  const title =
    action === 'reorder' ? 'ক্যাটাগরি সাজান' : action === 'remove' ? 'ক্যাটাগরি মুছুন' : 'ক্যাটাগরি ব্যবস্থাপনা';
  const parent = categories?.find((c) => c.id === cat);

  const header = (
    <AppHeader
      subtitle={`${action && parent ? parent.name : meta.label}: ${title}`}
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

  const flat = action
    ? childrenOf(categories, cat ?? ROOT).map((category) => ({ category, depth: 0 }))
    : flattenTree(buildTree(categories));
  const counts = countItemsDeep(categories, items);

  return (
    <>
      {header}
      <PageBody>
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm text-stone-600">
            {action === 'remove'
              ? `ভেতরে ${meta.label} বা উপ-ক্যাটাগরি থাকলে মুছে ফেলা যাবে না।`
              : action === 'reorder'
                ? 'তীর চিহ্ন দিয়ে এই ফোল্ডারের ক্যাটাগরিগুলোর ক্রম বদলান।'
                : `মোট ${toBnDigits(categories.length)}টি ক্যাটাগরি। ফোল্ডার খুলতে নাম চাপুন।`}
          </p>
          {!action && (
            <Link
              to="/$section/categories/new"
              params={{ section }}
              search={{ parent: ROOT, manager: '1', ...(cat ? { cat } : {}) }}
              state={{ categoryCreateOrigin: true }}
              className={`${buttonVariants()} min-h-11`}
            >
              <Plus /> ক্যাটাগরি
            </Link>
          )}
        </div>

        {flat.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-stone-300 bg-white/60 p-8 text-center text-sm text-stone-500">
            এখনো কোনো ক্যাটাগরি নেই।
          </div>
        ) : (
          <ul className="divide-y divide-stone-100 overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-sm">
            {flat.map(({ category, depth }, position) => {
              const hasChildren = categories.some((c) => c.parentId === category.id);
              const total = counts.get(category.id) ?? 0;
              const deletable = !hasChildren && total === 0;
              return (
                <li
                  key={category.id}
                  className="flex items-center gap-2 py-2 pr-2"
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
                      {action ? (
                        <span className="block font-medium wrap-anywhere">{category.name}</span>
                      ) : (
                        <Link
                          to="/$section"
                          params={{ section }}
                          search={{ cat: category.id }}
                          className="block font-medium wrap-anywhere text-brand-800 hover:underline"
                        >
                          {category.name}
                        </Link>
                      )}
                      <span className="block text-xs text-stone-600">
                        {toBnDigits(total)}টি {meta.label}
                      </span>
                    </span>
                  </div>
                  <div className="flex shrink-0">
                    {action === 'reorder' && (
                      <>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`${category.name} উপরে সরান`}
                          disabled={position <= 0}
                          onClick={() => reorder(category.id, -1)}
                        >
                          <ArrowUp />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`${category.name} নিচে সরান`}
                          disabled={position === flat.length - 1}
                          onClick={() => reorder(category.id, 1)}
                        >
                          <ArrowDown />
                        </Button>
                      </>
                    )}
                    {!action && (
                      <>
                        <Link
                          to="/$section/categories/new"
                          params={{ section }}
                          search={{ parent: category.id, manager: '1', ...(cat ? { cat } : {}) }}
                          state={{ categoryCreateOrigin: true }}
                          className={buttonVariants({ variant: 'ghost', size: 'icon' })}
                          aria-label={`${category.name}-এ উপ-ক্যাটাগরি যুক্ত করুন`}
                        >
                          <FolderPlus />
                        </Link>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`${category.name} সম্পাদনা`}
                          onClick={() => setDialog({ kind: 'edit', category })}
                        >
                          <Pencil />
                        </Button>
                      </>
                    )}
                    {action === 'remove' && (
                      <Button
                        variant="dangerGhost"
                        size="icon"
                        aria-label={`${category.name} মুছে ফেলুন`}
                        title={deletable ? undefined : `আগে ভেতরের ${meta.label} ও উপ-ক্যাটাগরি সরান`}
                        disabled={!deletable}
                        onClick={() => setDeleting(category)}
                      >
                        <Trash2 />
                      </Button>
                    )}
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
