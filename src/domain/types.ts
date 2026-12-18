import { z } from 'zod';

export const SECTIONS = ['amal', 'azkar', 'attoshuddhi'] as const;
export const sectionSchema = z.enum(SECTIONS);
export type Section = z.infer<typeof sectionSchema>;

export function isSection(value: unknown): value is Section {
  return sectionSchema.safeParse(value).success;
}

/** Parent id used for top-level categories and uncategorized items; IndexedDB cannot index null. */
export const ROOT = 'root';

export const syncMetaSchema = z.object({
  createdAt: z.number(),
  updatedAt: z.number(),
  deletedAt: z.number().nullable(),
  syncState: z.enum(['pending', 'synced']),
});
export type SyncMeta = z.infer<typeof syncMetaSchema>;

export const linkSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().optional(),
  url: z.url({ protocol: /^https?$/, error: 'সঠিক লিংক দিন (https://...)' }),
});
export type Link = z.infer<typeof linkSchema>;

export const referenceSchema = z.object({
  id: z.string().min(1),
  label: z.string().trim().min(1, 'রেফারেন্সের শিরোনাম দিন'),
  text: z.string(),
  links: z.array(linkSchema),
});
export type Reference = z.infer<typeof referenceSchema>;

const isoDateSchema = z.iso.date({ error: 'সঠিক তারিখ দিন' });

export const recurrenceSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('daily'), startDate: isoDateSchema.optional() }),
  z.object({
    type: z.literal('weekly'),
    weekdays: z.array(z.number().int().min(0).max(6)).min(1, 'অন্তত একটি বার নির্বাচন করুন'),
    startDate: isoDateSchema.optional(),
  }),
  z.object({
    type: z.literal('monthly'),
    days: z.array(z.number().int().min(1).max(31)).min(1, 'অন্তত একটি তারিখ নির্বাচন করুন'),
    startDate: isoDateSchema.optional(),
  }),
]);
export type Recurrence = z.infer<typeof recurrenceSchema>;
export type RecurrenceType = Recurrence['type'];

export const categorySchema = syncMetaSchema.extend({
  id: z.string().min(1),
  section: sectionSchema,
  parentId: z.string().min(1),
  name: z.string().trim().min(1, 'ক্যাটাগরির নাম দিন'),
  description: z.string().optional(),
  icon: z.string().optional(),
  color: z.string().optional(),
  order: z.number(),
});
export type Category = z.infer<typeof categorySchema>;
export type CategoryInput = Pick<Category, 'section' | 'parentId' | 'name'> &
  Partial<Pick<Category, 'description' | 'icon' | 'color'>>;

export const itemSchema = syncMetaSchema.extend({
  id: z.string().min(1),
  section: sectionSchema,
  categoryId: z.string().min(1),
  name: z.string().trim().min(1),
  flag: z.string().trim().min(1),
  count: z.number().int().positive().optional(),
  quranRefs: z.array(referenceSchema),
  hadithRefs: z.array(referenceSchema),
  links: z.array(linkSchema),
  recurrence: recurrenceSchema,
  order: z.number(),
});
export type Item = z.infer<typeof itemSchema>;
export type ItemInput = Omit<Item, keyof SyncMeta | 'id' | 'order'>;

export type MetaEntry = { key: string; value: unknown };
