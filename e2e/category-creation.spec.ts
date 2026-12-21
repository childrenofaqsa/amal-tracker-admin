import { expect, test, type Page } from '@playwright/test';

async function createRootCategory(page: Page, name: string) {
  await page.goto('./');
  await page.getByRole('link', { name: 'ক্যাটাগরি', exact: true }).click();
  await page.getByLabel(/^নাম/).fill(name);
  await page.getByRole('button', { name: 'সংরক্ষণ করুন' }).click();
  await expect(page).toHaveURL(/\/amal$/);
}

test('nested category creation keeps the parent and blocks unsaved navigation', async ({
  page,
}) => {
  await createRootCategory(page, 'নেস্টেড প্রসঙ্গ');
  await page
    .getByRole('link', { name: /নেস্টেড প্রসঙ্গ/ })
    .first()
    .click();
  const parentId = new URL(page.url()).searchParams.get('cat');
  if (!parentId) throw new Error('Expected the parent category in the section URL');
  const originUrl = page.url();
  await page.getByRole('link', { name: 'উপ-ক্যাটাগরি', exact: true }).click();

  await expect(page.getByRole('heading', { name: 'নেস্টেড প্রসঙ্গ: নতুন উপ-ক্যাটাগরি' })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'মূল ক্যাটাগরি' })).toHaveValue(parentId);
  await page.getByLabel(/^নাম/).fill('নেস্টেড আমল');

  page.once('dialog', (dialog) => dialog.dismiss());
  await page.getByRole('button', { name: 'ফিরে যান' }).click();
  await expect(page.getByLabel(/^নাম/)).toHaveValue('নেস্টেড আমল');

  await page.getByRole('button', { name: 'সংরক্ষণ করুন' }).click();
  await expect(page).toHaveURL(originUrl);
  await page.goBack();
  await expect(page).toHaveURL(/\/amal$/);
  await page.goForward();
  await expect(page).toHaveURL(originUrl);
  await expect(page).not.toHaveURL(/categories\/new/);
});

test('direct category-creation links retain their parent and do not forward to the completed form', async ({
  page,
}) => {
  await createRootCategory(page, 'সরাসরি লিংকের মূল');
  await page
    .getByRole('link', { name: /সরাসরি লিংকের মূল/ })
    .first()
    .click();
  const parentId = new URL(page.url()).searchParams.get('cat');
  if (!parentId) throw new Error('Expected the parent category in the section URL');
  const originUrl = page.url();

  const createUrl = new URL(originUrl);
  createUrl.pathname = `${createUrl.pathname.replace(/\/$/, '')}/categories/new`;
  createUrl.search = new URLSearchParams({ parent: parentId, cat: parentId }).toString();
  await page.goto(createUrl.href);
  await expect(page.getByRole('combobox', { name: 'মূল ক্যাটাগরি' })).toHaveValue(parentId);
  await page.getByLabel(/^নাম/).fill('সরাসরি লিংকে তৈরি');
  await page.getByRole('button', { name: 'সংরক্ষণ করুন' }).click();

  await expect(page).toHaveURL(originUrl);
  await page.goBack();
  await expect(page).not.toHaveURL(/categories\/new/);
  await page.goForward();
  await expect(page).not.toHaveURL(/categories\/new/);
});

test('category-card child creation returns to the card origin and replaces its history entry', async ({
  page,
}) => {
  await createRootCategory(page, 'কার্ডের মূল');
  await page.getByRole('link', { name: 'আজ', exact: true }).click();
  await page.getByRole('link', { name: 'আমল', exact: true }).click();
  const categoryLink = page.getByRole('link', { name: /কার্ডের মূল/ }).first();
  const categoryHref = await categoryLink.getAttribute('href');
  if (!categoryHref) throw new Error('Expected the category link to have a destination');
  const parentId = new URL(categoryHref, page.url()).searchParams.get('cat');
  if (!parentId) throw new Error('Expected the parent category in the card link');
  await page.getByRole('button', { name: 'কার্ডের মূল খুলুন' }).click();
  await page.getByRole('link', { name: 'উপ-ক্যাটাগরি', exact: true }).click();

  const createUrl = new URL(page.url());
  expect(createUrl.pathname).toMatch(/categories\/new$/);
  expect(createUrl.searchParams.get('parent')).toBe(parentId);
  expect(createUrl.searchParams.get('cat')).toBe('root');
  await expect(page.getByRole('combobox', { name: 'মূল ক্যাটাগরি' })).toHaveValue(parentId);
  await page.getByLabel(/^নাম/).fill('কার্ড থেকে তৈরি');
  await page.getByRole('button', { name: 'সংরক্ষণ করুন' }).click();

  await expect(page).toHaveURL(/\/amal$/);
  await expect(page.getByRole('link', { name: /কার্ডের মূল/ }).first()).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/today$/);
  await page.goForward();
  await expect(page).toHaveURL(/\/amal$/);
  await expect(page).not.toHaveURL(/categories\/new/);
});

test('category-manager creation supports cancellation and nested full-page creation', async ({
  page,
}) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'ক্যাটাগরি ব্যবস্থাপনা' }).click();
  const managerUrl = page.url();
  await page.getByRole('link', { name: 'ক্যাটাগরি', exact: true }).click();
  await expect(page.getByLabel(/^নাম/)).toBeVisible();
  await page.getByRole('button', { name: 'বাতিল' }).click();
  await expect(page).toHaveURL(managerUrl);
  await page.goBack();
  await expect(page).toHaveURL(/\/amal$/);
  await page.goForward();
  await expect(page).toHaveURL(managerUrl);
  await expect(page).not.toHaveURL(/categories\/new/);

  await createRootCategory(page, 'ম্যানেজার মূল');
  await page.getByRole('link', { name: 'ক্যাটাগরি ব্যবস্থাপনা' }).click();
  const managerOrigin = page.url();
  await page.getByRole('link', { name: 'ম্যানেজার মূল-এ উপ-ক্যাটাগরি যুক্ত করুন' }).click();

  await expect(page.getByRole('heading', { name: 'ম্যানেজার মূল: নতুন উপ-ক্যাটাগরি' })).toBeVisible();
  await expect(page.getByRole('combobox', { name: 'মূল ক্যাটাগরি' })).toHaveValue(/.+/);
  await page.getByLabel(/^নাম/).fill('ম্যানেজার থেকে তৈরি');
  await page.getByRole('button', { name: 'সংরক্ষণ করুন' }).click();
  await expect(page).toHaveURL(managerOrigin);
  await expect(page.getByText('ম্যানেজার থেকে তৈরি')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/\/amal$/);
  await page.goForward();
  await expect(page).toHaveURL(managerOrigin);
  await expect(page).not.toHaveURL(/categories\/new/);
});
