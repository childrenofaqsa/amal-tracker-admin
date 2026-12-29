import { z } from 'zod';
import { db, isLive, newMeta, touch } from '@/db/db';
import { indexById } from '@/domain/categoryTree';
import {
  ROOT,
  categorySchema,
  itemSchema,
  syncMetaSchema,
  type Category,
  type Item,
  type Link,
  type Reference,
} from '@/domain/types';
import { exportBackup } from './backup';
import { activeRecords, fromWorkbook, type Workbook } from './sheetFormat';
import type { SyncBatch } from './syncProvider';

export type Choice = 'existing' | 'incoming';
export type Decisions = Record<string, Choice>;
type Difference = {
  field: string;
  original: unknown;
  existing: unknown;
  incoming: unknown;
  conflict: boolean;
};
type Entry = Category | Item;
type Change = {
  key: string;
  name: string;
  added: boolean;
  differences: Difference[];
  conflict: boolean;
  existing?: Entry;
  incoming: Entry;
};
export type Review = { local: SyncBatch; changes: Change[] };

function same(a: unknown, b: unknown) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function mergeEntry(current: Entry, incoming: Entry, base: Entry | undefined, choice: Choice) {
  const differences: Difference[] = [];

  function field<T>(name: string, existing: T, value: T, original: T | undefined): T {
    if (same(existing, value) || (base && same(value, original))) return existing;
    const conflict = !base || !same(existing, original);
    differences.push({ field: name, existing, incoming: value, original, conflict });
    return conflict && choice === 'existing' ? existing : value;
  }

  // An omitted row is not a deletion. Match nested rows by ID, never by sheet position.
  function children<T extends Link | Reference>(
    label: string,
    local: T[],
    remote: T[],
    original: T[] | undefined,
    combine: (name: string, a: T, b: T, before?: T) => T,
  ): T[] {
    const result = new Map(local.map((row) => [row.id, row]));
    const originals = new Map(original?.map((row) => [row.id, row]));
    for (const row of remote) {
      const a = result.get(row.id);
      const before = originals.get(row.id);
      const name = `${label} (${row.id})`;
      const merged = a ? combine(name, a, row, before) : field(name, a, row, before);
      if (merged) result.set(row.id, merged);
    }
    return [...result.values()];
  }

  function links(name: string, a: Link[], b: Link[], before?: Link[]) {
    return children(name, a, b, before, (key, left, right, old) => ({
      id: left.id,
      title: field(`${key} · শিরোনাম`, left.title, right.title, old?.title),
      url: field(`${key} · URL`, left.url, right.url, old?.url),
    }));
  }

  function references(name: string, a: Reference[], b: Reference[], before?: Reference[]) {
    return children(name, a, b, before, (key, left, right, old) => ({
      id: left.id,
      label: field(`${key} · শিরোনাম`, left.label, right.label, old?.label),
      text: field(`${key} · বিবরণ`, left.text, right.text, old?.text),
      links: links(`${key} · লিংক`, left.links, right.links, old?.links),
    }));
  }

  const common = {
    name: field('নাম', current.name, incoming.name, base?.name),
    section: field('বিভাগ', current.section, incoming.section, base?.section),
    order: field('ক্রম', current.order, incoming.order, base?.order),
  };
  if ('parentId' in current && 'parentId' in incoming) {
    const old = base && 'parentId' in base ? base : undefined;
    const entry: Category = {
      ...current,
      ...common,
      parentId: field('মূল ক্যাটাগরি', current.parentId, incoming.parentId, old?.parentId),
      description: field('বিবরণ', current.description, incoming.description, old?.description),
      icon: field('আইকন', current.icon, incoming.icon, old?.icon),
      color: field('রং', current.color, incoming.color, old?.color),
    };
    return { entry, differences };
  }
  if (!('categoryId' in current && 'categoryId' in incoming))
    throw new Error('রেকর্ডের ধরন সঠিক নয়');
  const old = base && 'categoryId' in base ? base : undefined;
  const entry: Item = {
    ...current,
    ...common,
    categoryId: field('ক্যাটাগরি', current.categoryId, incoming.categoryId, old?.categoryId),
    flag: field('বাণী', current.flag, incoming.flag, old?.flag),
    count: field('সংখ্যা', current.count, incoming.count, old?.count),
    recurrence: field('পুনরাবৃত্তি', current.recurrence, incoming.recurrence, old?.recurrence),
    quranRefs: references('কুরআন', current.quranRefs, incoming.quranRefs, old?.quranRefs),
    hadithRefs: references('হাদিস', current.hadithRefs, incoming.hadithRefs, old?.hadithRefs),
    links: links('লিংক', current.links, incoming.links, old?.links),
  };
  return { entry, differences };
}

function content(entry: Entry) {
  return Object.fromEntries(
    Object.entries(entry).filter(([key]) => key !== 'id' && !(key in syncMetaSchema.shape)),
  );
}

export function reviewSheets(local: SyncBatch, incoming: SyncBatch, original?: SyncBatch): Review {
  const changes: Change[] = [];
  for (const table of ['categories', 'items'] as const) {
    const existing = new Map<string, Entry>(local[table].map((row) => [row.id, row]));
    const baseline = new Map<string, Entry>(original?.[table].map((row) => [row.id, row]));
    for (const row of incoming[table]) {
      const key = `${table}:${row.id}`;
      const current = existing.get(row.id);
      const base = baseline.get(row.id);
      const name = row.name;
      if (!current || !isLive(current)) {
        const conflict = !!current || !!base;
        if (base && same(content(base), content(row))) continue;
        const differences = [
          {
            field: conflict ? 'মুছে ফেলা হয়েছে' : 'নতুন',
            original: base && content(base),
            existing: undefined,
            incoming: content(row),
            conflict,
          },
        ];
        changes.push({ key, name, added: !conflict, conflict, differences, incoming: row });
        continue;
      }
      // Normalize object key order (especially recurrence) before comparing JSON values.
      const normalized =
        'parentId' in current ? categorySchema.parse(current) : itemSchema.parse(current);
      const { entry, differences } = mergeEntry(normalized, row, base, 'incoming');
      if (!differences.length) continue;
      const conflict = differences.some((diff) => diff.conflict);
      const keep = conflict ? mergeEntry(normalized, row, base, 'existing').entry : entry;
      changes.push({
        key,
        name,
        added: false,
        conflict,
        differences,
        incoming: entry,
        existing: differences.every((diff) => diff.conflict) ? undefined : keep,
      });
    }
  }
  return { local, changes };
}

function validateRelationships(batch: SyncBatch) {
  const { categories, items } = activeRecords(batch);
  const byId = indexById(categories);
  for (const row of [...categories, ...items]) {
    let id = 'parentId' in row ? row.parentId : row.categoryId;
    const seen = new Set<string>();
    while (id !== ROOT) {
      const parent = byId.get(id);
      if (!parent || parent.section !== row.section || seen.has(id)) {
        throw new Error(`${row.name}: ক্যাটাগরি পাওয়া যায়নি, বিভাগ আলাদা বা চক্র তৈরি হয়েছে (${id})`);
      }
      seen.add(id);
      id = parent.parentId;
    }
  }
  const childIds = new Set<string>();
  for (const item of items) {
    if ((item.section === 'azkar') !== (item.count !== undefined)) {
      throw new Error(`${item.name}: বিভাগের সাথে সংখ্যা মিলছে না`);
    }
    const refs = [...item.quranRefs, ...item.hadithRefs];
    for (const child of [...refs, ...item.links, ...refs.flatMap((ref) => ref.links)]) {
      if (childIds.has(child.id))
        throw new Error(`${item.name}: একই আইডি একাধিকবার আছে (${child.id})`);
      childIds.add(child.id);
    }
  }
}

export function resolveSheets(review: Review, decisions: Decisions): SyncBatch {
  const categories = indexById(review.local.categories);
  const items = new Map(review.local.items.map((item) => [item.id, item]));
  const writes: SyncBatch = { categories: [], items: [] };
  for (const change of review.changes) {
    const choice = change.conflict ? decisions[change.key] : 'incoming';
    if (!choice) throw new Error('প্রতিটি অমিলের জন্য সিদ্ধান্ত নিন');
    const entry = change[choice];
    if (!entry) continue;
    const current = ('parentId' in entry ? categories : items).get(entry.id);
    const meta = current
      ? {
          createdAt: current.createdAt,
          deletedAt: null,
          ...touch(Math.max(Date.now(), current.updatedAt + 1)),
        }
      : newMeta();
    if ('parentId' in entry) {
      const category = categorySchema.parse({ ...entry, ...meta });
      categories.set(category.id, category);
      writes.categories.push(category);
    } else {
      const item = itemSchema.parse({ ...entry, ...meta });
      items.set(item.id, item);
      writes.items.push(item);
    }
  }
  validateRelationships({ categories: [...categories.values()], items: [...items.values()] });
  return writes;
}

const baselineKey = (id: string) => `sheets:${id}`;

export async function rememberExport(id: string, workbook: Workbook) {
  await db.meta.put({ key: baselineKey(id), value: workbook });
}

export async function prepareReview(id: string, workbook: Workbook) {
  const incoming = fromWorkbook(workbook);
  const saved = await db.meta.get(baselineKey(id));
  const original = saved && fromWorkbook(z.array(z.array(z.array(z.string()))).parse(saved.value));
  const { categories, items } = await exportBackup();
  return reviewSheets({ categories, items }, incoming, original);
}

export async function applyReview(review: Review, decisions: Decisions) {
  const writes = resolveSheets(review, decisions);
  return db.transaction('rw', db.categories, db.items, async () => {
    const { categories, items } = await exportBackup();
    if (!same(review.local, { categories, items })) {
      throw new Error('পর্যালোচনার সময় অ্যাপের তথ্য বদলেছে। আবার শিট পড়ুন।');
    }
    await db.categories.bulkPut(writes.categories);
    await db.items.bulkPut(writes.items);
    return writes.categories.length + writes.items.length;
  });
}
