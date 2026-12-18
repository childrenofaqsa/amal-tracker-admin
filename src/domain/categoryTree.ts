import { ROOT, type Category } from './types';

export type CategoryNode = Category & { children: CategoryNode[] };
export type FlatCategory = { category: Category; depth: number };

export function byOrder<T extends { order: number; name: string }>(a: T, b: T): number {
  return a.order - b.order || a.name.localeCompare(b.name, 'bn');
}

export function indexById(categories: Category[]): Map<string, Category> {
  return new Map(categories.map((c) => [c.id, c]));
}

/** Categories whose parent is missing are promoted to the top level so they stay reachable. */
export function buildTree(categories: Category[]): CategoryNode[] {
  const nodes = new Map<string, CategoryNode>(
    categories.map((c) => [c.id, { ...c, children: [] }]),
  );
  const roots: CategoryNode[] = [];

  for (const node of nodes.values()) {
    const parent = node.parentId === ROOT ? undefined : nodes.get(node.parentId);
    if (parent && parent.id !== node.id) parent.children.push(node);
    else roots.push(node);
  }

  return sortDeep(roots);
}

function sortDeep(list: CategoryNode[]): CategoryNode[] {
  const sorted = list.toSorted(byOrder);
  for (const node of sorted) node.children = sortDeep(node.children);
  return sorted;
}

export function childrenOf(categories: Category[], parentId: string): Category[] {
  return categories.filter((c) => c.parentId === parentId).toSorted(byOrder);
}

/** Path from the top level down to `id` (inclusive). Stops on cycles or missing parents. */
export function getAncestors(byId: Map<string, Category>, id: string): Category[] {
  const path: Category[] = [];
  const seen = new Set<string>();
  let current = byId.get(id);
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    path.unshift(current);
    current = current.parentId === ROOT ? undefined : byId.get(current.parentId);
  }
  return path;
}

export function categoryPathLabel(byId: Map<string, Category>, id: string): string {
  return getAncestors(byId, id)
    .map((c) => c.name)
    .join(' / ');
}

export function getDescendantIds(categories: Category[], id: string): Set<string> {
  const result = new Set<string>();
  const queue = [id];
  while (queue.length > 0) {
    const current = queue.shift();
    for (const c of categories) {
      if (c.parentId === current && !result.has(c.id) && c.id !== id) {
        result.add(c.id);
        queue.push(c.id);
      }
    }
  }
  return result;
}

export function canMoveCategory(categories: Category[], id: string, newParentId: string): boolean {
  if (newParentId === ROOT) return true;
  if (newParentId === id) return false;
  if (!categories.some((c) => c.id === newParentId)) return false;
  return !getDescendantIds(categories, id).has(newParentId);
}

export function flattenTree(nodes: CategoryNode[], depth = 0): FlatCategory[] {
  return nodes.flatMap((node) => [
    { category: node, depth },
    ...flattenTree(node.children, depth + 1),
  ]);
}

/** Item counts per category including everything nested below it. */
export function countItemsDeep(
  categories: Category[],
  items: { categoryId: string }[],
): Map<string, number> {
  const direct = new Map<string, number>();
  for (const item of items) direct.set(item.categoryId, (direct.get(item.categoryId) ?? 0) + 1);

  const totals = new Map<string, number>();
  const visit = (node: CategoryNode): number => {
    const total = node.children.reduce(
      (sum, child) => sum + visit(child),
      direct.get(node.id) ?? 0,
    );
    totals.set(node.id, total);
    return total;
  };
  for (const root of buildTree(categories)) visit(root);
  return totals;
}
