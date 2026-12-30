import { expect, test, type Page } from '@playwright/test';

async function chooseAction(page: Page, name: string) {
  await page.getByRole('button', { name: 'ক্যাটাগরি মেনু' }).click();
  await page.getByRole('menuitem', { name, exact: true }).click();
}

async function createFolder(page: Page, name: string) {
  await expect(page.getByRole('button', { name: 'ক্যাটাগরি মেনু' })).toBeVisible();
  const origin = page.url();
  await chooseAction(
    page,
    new URL(origin).searchParams.has('cat') ? 'উপ-ক্যাটাগরি যোগ করুন' : 'ক্যাটাগরি যোগ করুন',
  );
  await page.getByLabel(/^নাম/).fill(name);
  await page.getByRole('button', { name: 'সংরক্ষণ করুন' }).click();
  await expect(page).toHaveURL(origin);
  await expect(page.getByRole('link', { name: new RegExp(name) })).toBeVisible();
}

test('nested category creation keeps the parent and blocks unsaved navigation', async ({
  page,
}) => {
  await page.goto('./');
  await createFolder(page, 'নেস্টেড প্রসঙ্গ');
  await page
    .getByRole('link', { name: /নেস্টেড প্রসঙ্গ/ })
    .first()
    .click();
  const parentId = new URL(page.url()).searchParams.get('cat');
  if (!parentId) throw new Error('Expected the parent category in the section URL');
  const originUrl = page.url();
  await chooseAction(page, 'উপ-ক্যাটাগরি যোগ করুন');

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
  await page.goto('./');
  await createFolder(page, 'সরাসরি লিংকের মূল');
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

test('folder navigation shows one level, scopes management, and returns to the origin', async ({
  page,
}) => {
  await page.goto('./');
  await createFolder(page, 'ইবাদত');
  await createFolder(page, 'অন্যান্য');
  await page.getByRole('link', { name: /ইবাদত/ }).click();
  await expect(page.getByText('অন্যান্য')).toBeHidden();
  await createFolder(page, 'সকাল');
  await createFolder(page, 'সন্ধ্যা');
  await chooseAction(page, 'ক্যাটাগরি সাজান');
  await expect(page.getByText('অন্যান্য')).toBeHidden();
  await page.getByRole('button', { name: 'সন্ধ্যা উপরে সরান' }).click();
  await expect(page.getByRole('button', { name: 'সন্ধ্যা উপরে সরান' })).toBeDisabled();
  await page.getByRole('button', { name: 'ফিরে যান' }).click();
  await expect(page.getByRole('region', { name: 'ক্যাটাগরি' }).getByRole('link')).toHaveText([
    /সন্ধ্যা/,
    /সকাল/,
  ]);
  await page.getByRole('link', { name: 'মূল ক্যাটাগরি' }).click();
  await expect(page.getByText('সকাল')).toBeHidden();
  await chooseAction(page, 'ক্যাটাগরি মুছুন');
  await expect(page.getByRole('button', { name: 'ইবাদত মুছে ফেলুন' })).toBeDisabled();
  await page.getByRole('button', { name: 'অন্যান্য মুছে ফেলুন' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'মুছে ফেলুন' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByText('অন্যান্য', { exact: true })).toHaveCount(0);
});

test('reading filters include descendants once and isolate collapsed branches', async ({
  page,
}) => {
  await page.goto('./');
  await createFolder(page, 'ইবাদত');
  await createFolder(page, 'অন্যান্য');
  await page.getByRole('link', { name: /ইবাদত/ }).click();
  await createFolder(page, 'সকাল');
  await page.getByRole('link', { name: 'পড়ার মোড' }).click();
  const sibling = page.getByRole('button', { name: /অন্যান্য/ });
  const child = page.getByRole('button', { name: /সকাল/ });
  await expect(sibling).toBeVisible();
  await expect(child).toBeVisible();
  await page.getByRole('button', { name: 'সব ক্যাটাগরি' }).click();
  await page.getByRole('checkbox', { name: 'ইবাদত', exact: true }).check();
  await page.getByRole('checkbox', { name: 'ইবাদত / সকাল' }).check();
  await page.getByRole('button', { name: 'দেখুন', exact: true }).click();
  await expect(child).toHaveCount(1);
  await expect(sibling).toBeHidden();
  await page.getByRole('button', { name: 'সব বন্ধ করুন' }).click();
  await expect(child).toBeHidden();
  await page.getByRole('button', { name: /ফিল্টার/ }).click();
  await page.getByRole('button', { name: 'সব ক্যাটাগরি দেখুন' }).click();
  await page.getByRole('button', { name: 'দেখুন', exact: true }).click();
  await expect(sibling).toHaveAttribute('aria-expanded', 'true');
  await page.getByRole('button', { name: /ইবাদত/ }).click();
  await expect(child).toHaveAttribute('aria-expanded', 'false');
});

test('category-manager creation supports cancellation and nested full-page creation', async ({
  page,
}) => {
  await page.goto('./');
  await chooseAction(page, 'ক্যাটাগরি ব্যবস্থাপনা');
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

  await page.goto('./');
  await createFolder(page, 'ম্যানেজার মূল');
  await chooseAction(page, 'ক্যাটাগরি ব্যবস্থাপনা');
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
