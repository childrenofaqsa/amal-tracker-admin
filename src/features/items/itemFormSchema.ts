import { z } from 'zod';
import {
  linkSchema,
  referenceSchema,
  type Item,
  type ItemInput,
  type Link,
  type Recurrence,
  type RecurrenceType,
  type Reference,
  type Section,
} from '@/domain/types';
import { fromBnDigits } from '@/lib/bn';

export type RecurrenceFormValues = {
  type: RecurrenceType;
  weekdays: number[];
  days: number[];
  startDate: string;
};

/** All recurrence fields are kept while editing so switching type does not lose selections. */
export type ItemFormValues = {
  name: string;
  flag: string;
  count: string;
  categoryId: string;
  quranRefs: Reference[];
  hadithRefs: Reference[];
  links: Link[];
  recurrence: RecurrenceFormValues;
};

const countPattern = /^[1-9]\d{0,5}$/;

export function itemFormSchema(hasCount: boolean) {
  return z.object({
    name: z.string().trim().min(1, 'নাম দিন'),
    flag: z.string().trim().min(1, 'সংক্ষিপ্ত বাণী দিন'),
    count: hasCount
      ? z.string().refine((v) => countPattern.test(fromBnDigits(v.trim())), 'সংখ্যা দিন')
      : z.string(),
    categoryId: z.string().min(1),
    quranRefs: z.array(referenceSchema),
    hadithRefs: z.array(referenceSchema),
    links: z.array(linkSchema),
    recurrence: z
      .object({
        type: z.enum(['daily', 'weekly', 'monthly']),
        weekdays: z.array(z.number()),
        days: z.array(z.number()),
        startDate: z.union([z.literal(''), z.iso.date({ error: 'সঠিক তারিখ দিন' })]),
      })
      .superRefine((r, ctx) => {
        if (r.type === 'weekly' && r.weekdays.length === 0) {
          ctx.addIssue({ code: 'custom', path: ['weekdays'], message: 'অন্তত একটি বার নির্বাচন করুন' });
        }
        if (r.type === 'monthly' && r.days.length === 0) {
          ctx.addIssue({ code: 'custom', path: ['days'], message: 'অন্তত একটি তারিখ নির্বাচন করুন' });
        }
      }),
  });
}

export function emptyItemValues(categoryId: string): ItemFormValues {
  return {
    name: '',
    flag: '',
    count: '',
    categoryId,
    quranRefs: [],
    hadithRefs: [],
    links: [],
    recurrence: { type: 'daily', weekdays: [], days: [], startDate: '' },
  };
}

export function itemToFormValues(item: Item): ItemFormValues {
  const r = item.recurrence;
  return {
    name: item.name,
    flag: item.flag,
    count: item.count === undefined ? '' : String(item.count),
    categoryId: item.categoryId,
    quranRefs: item.quranRefs,
    hadithRefs: item.hadithRefs,
    links: item.links,
    recurrence: {
      type: r.type,
      weekdays: r.type === 'weekly' ? r.weekdays : [],
      days: r.type === 'monthly' ? r.days : [],
      startDate: r.startDate ?? '',
    },
  };
}

function cleanLink(link: Link): Link {
  const title = link.title?.trim();
  return { id: link.id, url: link.url.trim(), ...(title ? { title } : {}) };
}

function cleanReference(ref: Reference): Reference {
  return {
    id: ref.id,
    label: ref.label.trim(),
    text: ref.text.trim(),
    links: ref.links.map(cleanLink),
  };
}

function uniqueSorted(list: number[]): number[] {
  return [...new Set(list)].toSorted((a, b) => a - b);
}

function toRecurrence(r: RecurrenceFormValues): Recurrence {
  const start = r.startDate ? { startDate: r.startDate } : {};
  if (r.type === 'weekly') return { type: 'weekly', weekdays: uniqueSorted(r.weekdays), ...start };
  if (r.type === 'monthly') return { type: 'monthly', days: uniqueSorted(r.days), ...start };
  return { type: 'daily', ...start };
}

export function formValuesToItemInput(
  section: Section,
  hasCount: boolean,
  values: ItemFormValues,
): ItemInput {
  const count = hasCount ? Number(fromBnDigits(values.count.trim())) : undefined;
  return {
    section,
    categoryId: values.categoryId,
    name: values.name.trim(),
    flag: values.flag.trim(),
    ...(count ? { count } : {}),
    quranRefs: values.quranRefs.map(cleanReference),
    hadithRefs: values.hadithRefs.map(cleanReference),
    links: values.links.map(cleanLink),
    recurrence: toRecurrence(values.recurrence),
  };
}
