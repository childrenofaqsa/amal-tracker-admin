import { ChevronDown, ListFilter } from 'lucide-react';
import { Collapsible } from 'radix-ui';
import { useState } from 'react';
import { CountBadge } from '@/components/CollapsibleCard';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import {
  buildTree,
  categoryPathLabel,
  countItemsDeep,
  flattenTree,
  indexById,
  type CategoryNode,
} from '@/domain/categoryTree';
import { SECTION_META } from '@/domain/sections';
import { ROOT, type Category, type Item, type Section } from '@/domain/types';
import { ReadingItem } from '@/features/items/ReadingItem';
import { toBnDigits } from '@/lib/bn';
import { CategoryIcon, categoryColor } from '@/lib/categoryStyle';
import { cn } from '@/lib/utils';
import { useCollapsed, useUiStore } from '@/stores/uiStore';

type ReadingViewProps = { section: Section; categories: Category[]; items: Item[] };

function selectedBranches(nodes: CategoryNode[], selected: Set<string>): CategoryNode[] {
  return nodes.flatMap((node) =>
    selected.has(node.id) ? [node] : selectedBranches(node.children, selected),
  );
}

export function ReadingView({ section, categories, items }: ReadingViewProps) {
  const [filterOpen, setFilterOpen] = useState(false);
  const [selection, setSelection] = useState<string[]>([]);
  const setCollapsed = useUiStore((state) => state.setCollapsed);
  const byId = indexById(categories);
  const tree = buildTree(categories);
  const counts = countItemsDeep(categories, items);
  const groups = new Map<string, Item[]>();
  for (const item of items) {
    const id = byId.has(item.categoryId) ? item.categoryId : ROOT;
    const group = groups.get(id);
    if (group) group.push(item);
    else groups.set(id, [item]);
  }

  const options = flattenTree(tree).map(({ category }) => ({
    id: category.id,
    label: categoryPathLabel(byId, category.id),
  }));
  const uncategorized = `ক্যাটাগরিহীন ${SECTION_META[section].label}`;
  if (groups.has(ROOT)) options.push({ id: ROOT, label: uncategorized });
  const selected = new Set(
    selection.filter((id) => (id === ROOT ? groups.has(ROOT) : byId.has(id))),
  );
  const all = selected.size === 0;
  const branches = all ? tree : selectedBranches(tree, selected);
  const showRoot = groups.has(ROOT) && (all || selected.has(ROOT));

  function toggleAll(collapsed: boolean) {
    const ids = flattenTree(branches).map(({ category }) => category.id);
    if (showRoot) ids.push(ROOT);
    const keys: string[] = [];
    for (const id of ids) {
      keys.push(`read:${section}:${id}`);
      for (const item of groups.get(id) ?? []) keys.push(`read:item:${item.id}`);
    }
    setCollapsed(keys, collapsed);
  }

  if (!options.length) {
    return (
      <p className="rounded-2xl bg-white p-6 text-center text-stone-600">
        এখনো কোনো {SECTION_META[section].label} নেই।
      </p>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-1">
        <Button variant="outline" className="min-h-11 px-3" onClick={() => setFilterOpen(true)}>
          <ListFilter /> {all ? 'সব ক্যাটাগরি' : `ফিল্টার (${toBnDigits(selected.size)})`}
        </Button>
        <div className="flex">
          <Button variant="ghost" className="min-h-11 px-2" onClick={() => toggleAll(false)}>
            সব খুলুন
          </Button>
          <Button variant="ghost" className="min-h-11 px-2" onClick={() => toggleAll(true)}>
            সব বন্ধ করুন
          </Button>
        </div>
      </div>
      <Dialog
        open={filterOpen}
        onOpenChange={setFilterOpen}
        title="ক্যাটাগরি বাছাই করুন"
        description="এক বা একাধিক ক্যাটাগরি বাছুন। ভেতরের উপ-ক্যাটাগরিও দেখা যাবে।"
      >
        <div className="divide-y divide-stone-100 rounded-2xl bg-white px-3">
          <Button
            variant={all ? 'primary' : 'outline'}
            className="my-2 w-full"
            aria-pressed={all}
            onClick={() => setSelection([])}
          >
            সব ক্যাটাগরি দেখুন
          </Button>
          {options.map(({ id, label }) => (
            <label key={id} className="flex min-h-12 items-center gap-3 py-2 wrap-anywhere">
              <input
                type="checkbox"
                className="size-5 shrink-0 accent-brand-800"
                checked={selected.has(id)}
                onChange={(event) =>
                  setSelection(
                    event.target.checked
                      ? [...selected, id]
                      : [...selected].filter((key) => key !== id),
                  )
                }
              />
              {label}
            </label>
          ))}
        </div>
        <div className="sticky bottom-0 bg-cream pt-3">
          <Button className="w-full" onClick={() => setFilterOpen(false)}>
            দেখুন
          </Button>
        </div>
      </Dialog>
      {branches.map((node) => (
        <ReadingGroup
          key={node.id}
          section={section}
          node={node}
          name={all ? node.name : categoryPathLabel(byId, node.id)}
          groups={groups}
          counts={counts}
        />
      ))}
      {showRoot && (
        <ReadingGroup section={section} name={uncategorized} groups={groups} counts={counts} />
      )}
    </>
  );
}

type ReadingGroupProps = {
  section: Section;
  node?: CategoryNode;
  name: string;
  groups: Map<string, Item[]>;
  counts: Map<string, number>;
  depth?: number;
};

function ReadingGroup({ section, node, name, groups, counts, depth = 0 }: ReadingGroupProps) {
  const id = node?.id ?? ROOT;
  const [open, setOpen] = useCollapsed(`read:${section}:${id}`);
  const color = categoryColor(node?.color);
  const direct = groups.get(id) ?? [];
  const children = node?.children ?? [];

  return (
    <Collapsible.Root open={open} onOpenChange={setOpen} className="space-y-2">
      <Collapsible.Trigger
        className={cn(
          'flex w-full items-center gap-2 rounded-2xl border p-3 text-left shadow-xs',
          depth === 0 ? 'bg-brand-900 text-white' : color.tile,
        )}
      >
        <span
          className={cn(
            'grid shrink-0 place-items-center rounded-xl',
            color.circle,
            depth === 0 ? 'size-10' : 'size-8',
          )}
        >
          <CategoryIcon name={node?.icon} className="size-5" />
        </span>
        <span className="min-w-0 flex-1 wrap-anywhere">
          <span className={cn('block font-bold', depth === 0 && 'text-lg')}>{name}</span>
          {node?.description && (
            <span className="block text-sm opacity-85">{node.description}</span>
          )}
        </span>
        <CountBadge count={toBnDigits(counts.get(id) ?? direct.length)} className={color.badge} />
        <ChevronDown
          className={cn('size-5 shrink-0 transition-transform', open && 'rotate-180')}
          aria-hidden
        />
      </Collapsible.Trigger>
      <Collapsible.Content
        className={cn('space-y-2', depth < 3 && 'ml-2 border-l-2 border-brand-200 pl-2')}
      >
        {direct.map((item) => (
          <ReadingItem key={item.id} item={item} />
        ))}
        {children.map((child) => (
          <ReadingGroup
            key={child.id}
            section={section}
            node={child}
            name={child.name}
            groups={groups}
            counts={counts}
            depth={depth + 1}
          />
        ))}
        {!direct.length && !children.length && (
          <p className="p-3 text-sm text-stone-500">এই ক্যাটাগরি খালি।</p>
        )}
      </Collapsible.Content>
    </Collapsible.Root>
  );
}
