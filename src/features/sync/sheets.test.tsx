import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterAll, afterEach, expect, it, vi } from 'vitest';
import { db } from '@/db/db';
import { makeCategory, makeItem } from '@/test/factories';
import { readSheet, spreadsheetId } from './googleSheets';
import { activeRecords, fromWorkbook, toWorkbook } from './sheetFormat';
import { applyReview, prepareReview, resolveSheets, reviewSheets } from './sheetReview';
import { SheetsControls } from './SheetsControls';

vi.hoisted(() => {
  vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test-client');
});

afterEach(() => {
  vi.unstubAllGlobals();
});

afterAll(() => {
  vi.unstubAllEnvs();
});

const category = makeCategory({ id: 'prayers', section: 'azkar', name: 'সকাল' });
const item = makeItem({
  id: 'morning',
  name: 'তাসবিহ',
  section: 'azkar',
  categoryId: category.id,
  count: 33,
  flag: '=1+2',
  recurrence: { type: 'weekly', startDate: '2026-01-01', weekdays: [0, 5] },
  quranRefs: [
    {
      id: 'ref',
      label: 'আয়াত',
      text: 'বিবরণ',
      links: [{ id: 'verse', url: 'https://example.com/1' }],
    },
  ],
  hadithRefs: [{ id: 'hadith', label: 'হাদিস', text: '', links: [] }],
  links: [{ id: 'link', title: 'লিংক', url: 'https://example.com' }],
});
const original = { categories: [category], items: [item] };

it('round-trips nested data without deleted records and validates edited cells and relationships', () => {
  const workbook = toWorkbook(
    activeRecords({
      categories: [category],
      items: [item, makeItem({ id: 'gone', deletedAt: 1 })],
    }),
  );
  const parsed = fromWorkbook(workbook);
  expect(parsed.items).toHaveLength(1);
  expect(parsed.items[0]).toMatchObject({
    recurrence: item.recurrence,
    links: item.links,
    quranRefs: item.quranRefs,
    hadithRefs: item.hadithRefs,
  });
  expect(reviewSheets(original, parsed).changes).toEqual([]);
  workbook[1]![1]![7] = '7';
  expect(() => fromWorkbook(workbook)).toThrow(/Items/);
  workbook[1]![1]![7] = '0,5';
  workbook[3]![1]![2] = 'missing';
  expect(() => fromWorkbook(workbook)).toThrow(/Links/);
  workbook[0]!.push(workbook[0]![1]!);
  expect(() => fromWorkbook(workbook)).toThrow(/Categories/);
});

it('preserves missing rows, merges independent edits and blocks circular categories', () => {
  const workbook = toWorkbook(original);
  workbook[0]!.pop();
  workbook[3]!.pop();
  workbook[1]![1]![5] = '১০০';
  const local = { ...original, items: [{ ...item, flag: 'অ্যাপ' }] };
  const review = reviewSheets(local, fromWorkbook(workbook), fromWorkbook(toWorkbook(original)));
  expect(resolveSheets(review, {})).toMatchObject({
    categories: [],
    items: [{ flag: 'অ্যাপ', count: 100, quranRefs: item.quranRefs, syncState: 'pending' }],
  });
  const cycle = { ...original, categories: [{ ...category, parentId: category.id }] };
  expect(() => resolveSheets(reviewSheets(original, cycle, original), {})).toThrow(/চক্র/);
});

it('requires a choice without a baseline and never silently restores a deleted item', () => {
  const local = { ...original, items: [{ ...item, count: 44 }] };
  expect(() => resolveSheets(reviewSheets(local, original), {})).toThrow(/সিদ্ধান্ত/);
  const deleted = { ...original, items: [{ ...item, deletedAt: 2 }] };
  expect(reviewSheets(deleted, original, original).changes).toHaveLength(0);
  const review = reviewSheets(deleted, local, original);
  expect(resolveSheets(review, { 'items:morning': 'existing' }).items).toHaveLength(0);
  expect(resolveSheets(review, { 'items:morning': 'incoming' }).items[0]).toMatchObject({
    count: 44,
    deletedAt: null,
  });
});

it('prevents writes when local data changes between preview and confirmation', async () => {
  const newCategory = makeCategory({ id: 'preview' });
  const review = await prepareReview(
    'preview',
    toWorkbook({ categories: [newCategory], items: [] }),
  );
  await db.categories.put({ ...newCategory, name: 'another tab' });
  await expect(applyReview(review, {})).rejects.toThrow(/আবার শিট/);
  expect((await db.categories.get('preview'))?.name).toBe('another tab');
  await db.categories.delete('preview');
});

it('imports a new hierarchy atomically and recognizes a repeat import', async () => {
  const parent = makeCategory({ id: 'new-parent' });
  const child = makeCategory({ id: 'new-child', parentId: parent.id });
  const monthly = makeItem({
    id: 'new-item',
    categoryId: child.id,
    recurrence: { type: 'monthly', days: [1, 31] },
  });
  const workbook = toWorkbook({ categories: [parent, child], items: [monthly] });
  workbook[1]![1]![2] = 'missing';
  await expect(applyReview(await prepareReview('new', workbook), {})).rejects.toThrow(/missing/);
  expect(await db.categories.get(parent.id)).toBeUndefined();
  workbook[1]![1]![2] = child.id;
  expect(await applyReview(await prepareReview('new', workbook), {})).toBe(3);
  expect((await db.items.get(monthly.id))?.recurrence).toEqual(monthly.recurrence);
  expect((await prepareReview('new', workbook)).changes).toHaveLength(0);
});

it('exports literal text and applies bulk decisions with individual overrides only after confirmation', async () => {
  const user = userEvent.setup();
  await db.categories.put(category);
  await db.items.put(item);
  const google: Window['google'] = {
    accounts: {
      oauth2: {
        initTokenClient(options) {
          expect(options.scope).toBe('https://www.googleapis.com/auth/drive.file');
          return { requestAccessToken: () => options.callback({ access_token: 'mock-token' }) };
        },
      },
    },
  };
  vi.stubGlobal('google', google);
  const workbook = toWorkbook(original);
  workbook[0]![1]![3] = 'শিটের নাম';
  workbook[1]![1]![5] = '100';
  workbook[1]![1]![4] = 'শিটের বাণী';
  const fetchMock = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ spreadsheetId: 'my-sheet' }))
    .mockResolvedValueOnce(Response.json({ valueRanges: workbook.map((values) => ({ values })) }));
  vi.stubGlobal('fetch', fetchMock);
  render(<SheetsControls />);
  await user.click(screen.getByText('শিটে এক্সপোর্ট'));
  await user.click(screen.getByText('গুগলে লগইন করে পাঠান'));
  expect(await screen.findByRole('link')).toHaveAttribute(
    'href',
    'https://docs.google.com/spreadsheets/d/my-sheet/edit',
  );
  expect(fetchMock.mock.calls[0]?.[1]?.body).toContain('"stringValue":"=1+2"');
  expect(fetchMock.mock.calls[0]?.[1]?.body).not.toContain('formulaValue');
  await user.click(screen.getByLabelText('বন্ধ করুন'));
  await db.categories.update(category.id, { name: 'অ্যাপের নাম' });
  await db.items.update(item.id, { count: 50 });
  await user.click(screen.getByText('শিট থেকে ইমপোর্ট'));
  await user.click(screen.getByText('গুগলে লগইন করে শিট পড়ুন'));
  const confirm = await screen.findByText('ইমপোর্ট নিশ্চিত করুন');
  expect(fetchMock.mock.calls[1]?.[0]).toContain('/my-sheet/values:batchGet');
  expect(confirm).toBeDisabled();
  expect(screen.getByText('আগের কপি: 33')).toBeVisible();
  await user.click(screen.getByText('সবগুলোতে অ্যাপেরটি রাখুন'));
  expect(confirm).toBeEnabled();
  await user.click(screen.getByText('সবগুলোতে শিটেরটি নিন'));
  const group = screen.getByRole('group', { name: 'তাসবিহ' });
  await user.click(within(group).getByText('অ্যাপেরটি রাখুন'));
  expect((await db.categories.get(category.id))?.name).toBe('অ্যাপের নাম');
  await user.click(confirm);
  await screen.findByText('শিটে এক্সপোর্ট');
  expect((await db.categories.get(category.id))?.name).toBe('শিটের নাম');
  expect(await db.items.get(item.id)).toMatchObject({
    count: 50,
    flag: 'শিটের বাণী',
    syncState: 'pending',
  });
});

it('rejects foreign URLs and surfaces access failures', async () => {
  expect(() => spreadsheetId('https://example.com/spreadsheets/d/abc')).toThrow(/আইডি/);
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 403 })));
  await expect(readSheet('mock-token', 'denied')).rejects.toThrow(/অনুমতি/);
});
