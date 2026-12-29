import { z } from 'zod';
import { isLive, newMeta } from '@/db/db';
import {
  ROOT,
  categorySchema,
  itemSchema,
  linkSchema,
  referenceSchema,
  type Item,
  type Link,
  type Reference,
} from '@/domain/types';
import { fromBnDigits, toBnDigits } from '@/lib/bn';
import type { SyncBatch } from './syncProvider';

const headers = {
  Categories: ['id', 'section', 'parentId', 'name', 'description', 'icon', 'color', 'order'],
  Items: [
    'id',
    'section',
    'categoryId',
    'name',
    'flag',
    'count',
    'repeat',
    'days',
    'startDate',
    'order',
  ],
  References: ['id', 'itemId', 'kind', 'label', 'text', 'order'],
  Links: ['id', 'itemId', 'referenceId', 'title', 'url', 'order'],
};

export const tabs = Object.keys(headers);
export type Workbook = string[][][];

export function activeRecords(batch: SyncBatch): SyncBatch {
  return { categories: batch.categories.filter(isLive), items: batch.items.filter(isLive) };
}

export function toWorkbook(batch: SyncBatch): Workbook {
  const categories = [headers.Categories];
  const items = [headers.Items];
  const references = [headers.References];
  const links = [headers.Links];
  for (const c of batch.categories) {
    categories.push([
      c.id,
      c.section,
      c.parentId,
      c.name,
      c.description ?? '',
      c.icon ?? '',
      c.color ?? '',
      String(c.order),
    ]);
  }
  for (const item of batch.items) {
    const r = item.recurrence;
    const days = r.type === 'weekly' ? r.weekdays : r.type === 'monthly' ? r.days : [];
    items.push([
      item.id,
      item.section,
      item.categoryId,
      item.name,
      item.flag,
      String(item.count ?? ''),
      r.type,
      days.join(','),
      r.startDate ?? '',
      String(item.order),
    ]);
    const addLinks = (list: Link[], referenceId: string) => {
      list.forEach((link, i) =>
        links.push([link.id, item.id, referenceId, link.title ?? '', link.url, String(i)]),
      );
    };
    addLinks(item.links, '');
    for (const kind of ['quranRefs', 'hadithRefs'] as const) {
      item[kind].forEach((ref, i) => {
        references.push([ref.id, item.id, kind, ref.label, ref.text, String(i)]);
        addLinks(ref.links, ref.id);
      });
    }
  }
  return [categories, items, references, links];
}

function rows(tab: keyof typeof headers, data: string[][] | undefined) {
  const names = headers[tab];
  if (!data || JSON.stringify(data[0]) !== JSON.stringify(names)) {
    throw new Error(`${tab}: কলামের শিরোনাম সঠিক নয়`);
  }
  const seen = new Set<string>();
  return data
    .slice(1)
    .flatMap((cells, index) => {
      if (!cells.some(Boolean)) return [];
      const at = `${tab} · সারি ${toBnDigits(index + 2)}`;
      const id = cells[0]?.trim();
      if (!id || id === ROOT || seen.has(id) || !/^[\w-]+$/.test(id)) {
        throw new Error(`${at}: আইডি খালি, অবৈধ বা একই আইডি একাধিকবার আছে`);
      }
      seen.add(id);
      const order = fromBnDigits(cells[names.length - 1]?.trim() ?? '');
      if (
        cells.length > names.length ||
        !/^\d+$/.test(order) ||
        !Number.isSafeInteger(Number(order))
      ) {
        throw new Error(`${at}: কলাম বা ক্রম (order) সঠিক নয়`);
      }
      return [{ at, id, cells, order: Number(order) }];
    })
    .toSorted((a, b) => a.order - b.order);
}

function checked<T>(schema: z.ZodType<T>, value: unknown, at: string): T {
  const result = schema.safeParse(value);
  if (!result.success) {
    const issue = result.error.issues[0];
    throw new Error(`${at}: ${issue?.path.join('.')} সঠিক নয়`);
  }
  return result.data;
}

export function fromWorkbook([
  categoryRows,
  itemRows,
  referenceRows,
  linkRows,
]: Workbook): SyncBatch {
  const categories = rows('Categories', categoryRows).map(({ at, id, cells, order }) => {
    const [, section, parentId, name, description, icon, color] = cells;
    return checked(
      categorySchema,
      {
        ...newMeta(),
        id,
        section,
        parentId,
        name,
        order,
        description: description || undefined,
        icon: icon || undefined,
        color: color || undefined,
      },
      at,
    );
  });
  const items = new Map<string, Item>();
  for (const { at, id, cells, order } of rows('Items', itemRows)) {
    const [, section, categoryId, name, flag, rawCount, type, rawDays, startDate] = cells;
    const count = fromBnDigits(rawCount?.trim() ?? '');
    if (section === 'azkar' ? !/^[1-9]\d{0,5}$/.test(count) : count !== '') {
      throw new Error(`${at}: সংখ্যা (count) সঠিক নয়`);
    }
    const days = rawDays
      ? fromBnDigits(rawDays)
          .split(',')
          .map((day) => (/^\d+$/.test(day.trim()) ? Number(day) : NaN))
      : [];
    if ((type === 'daily' && days.length) || new Set(days).size !== days.length) {
      throw new Error(`${at}: দিন (days) সঠিক নয়`);
    }
    items.set(
      id,
      checked(
        itemSchema,
        {
          ...newMeta(),
          id,
          section,
          categoryId,
          name,
          flag,
          order,
          count: count ? Number(count) : undefined,
          recurrence: { type, startDate: startDate || undefined, weekdays: days, days },
          quranRefs: [],
          hadithRefs: [],
          links: [],
        },
        at,
      ),
    );
  }
  const refs = new Map<string, { item: Item; ref: Reference }>();
  for (const { at, id, cells } of rows('References', referenceRows)) {
    const [, itemId, kind, label, text] = cells;
    const item = items.get(itemId ?? '');
    if (!item || (kind !== 'quranRefs' && kind !== 'hadithRefs')) {
      throw new Error(`${at}: itemId বা kind সঠিক নয়`);
    }
    const ref = checked(referenceSchema, { id, label, text, links: [] }, at);
    item[kind].push(ref);
    refs.set(id, { item, ref });
  }
  for (const { at, id, cells } of rows('Links', linkRows)) {
    const [, itemId, refId, title, url] = cells;
    const item = items.get(itemId ?? '');
    const parent = refId ? refs.get(refId) : undefined;
    if (!item || (refId && parent?.item !== item)) {
      throw new Error(`${at}: itemId বা referenceId সঠিক নয়`);
    }
    (parent?.ref ?? item).links.push(
      checked(linkSchema, { id, title: title || undefined, url }, at),
    );
  }
  return { categories, items: [...items.values()] };
}
