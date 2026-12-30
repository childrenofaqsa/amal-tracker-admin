import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { expect, test } from '@playwright/test';

test('create category tree and item, then see it on the Today view', async ({ page, context }) => {
  await page.goto('./');
  await expect(page).toHaveURL(/\/amal$/);
  await expect(page.getByRole('heading', { name: 'নেক আমলের পথে...' })).toBeVisible();

  await page.getByRole('button', { name: 'ক্যাটাগরি মেনু' }).click();
  await page.getByRole('menuitem', { name: 'ক্যাটাগরি যোগ করুন' }).click();
  await page.getByLabel(/^নাম/).fill('নামাজ ও ইবাদত');
  await page.getByRole('button', { name: 'সংরক্ষণ করুন' }).click();
  await expect(page).toHaveURL(/\/amal$/);

  await page
    .getByRole('link', { name: /নামাজ ও ইবাদত/ })
    .first()
    .click();
  await expect(page).toHaveURL(/cat=/);
  await page.getByRole('button', { name: 'ক্যাটাগরি মেনু' }).click();
  await page.getByRole('menuitem', { name: 'উপ-ক্যাটাগরি যোগ করুন' }).click();
  await page.getByLabel(/^নাম/).fill('সুন্নত নামাজ');
  await page.getByRole('button', { name: 'সংরক্ষণ করুন' }).click();
  await expect(page).toHaveURL(/\/amal\?cat=/);

  await page.getByRole('link', { name: /সুন্নত নামাজ/ }).click();
  await expect(page.getByRole('heading', { name: 'সুন্নত নামাজ', exact: true })).toBeVisible();

  const folderUrl = page.url();
  const categoryId = new URL(folderUrl).searchParams.get('cat');
  if (!categoryId) throw new Error('Expected a nested folder');
  await page.getByRole('link', { name: 'নতুন আমল' }).click();
  await expect(page.getByRole('heading', { name: 'নতুন আমল যুক্ত করুন' })).toBeVisible();
  await expect(page.getByLabel('ক্যাটাগরি')).toHaveValue(categoryId);
  await page.getByLabel(/আমল-এর নাম/).fill('জুমার সুন্নত');
  await page.getByLabel(/সংক্ষিপ্ত বাণী/).fill('জুমার দিনের বিশেষ আমল');
  await page.getByRole('button', { name: 'রেফারেন্স যোগ করুন' }).first().click();
  await page.getByLabel(/শিরোনাম/).fill('সূরা জুমা : ৯');
  await page
    .getByRole('button', { name: /লিংক যোগ করুন/ })
    .first()
    .click();
  await page.getByLabel('লিংক', { exact: true }).fill('https://quran.com/62/9');
  await page.getByText('প্রতি সপ্তাহ').click();
  await page.getByRole('button', { name: 'শুক্রবার' }).click();
  await page.getByRole('button', { name: /সংরক্ষণ করুন/ }).click();

  await expect(page.getByRole('heading', { name: 'সুন্নত নামাজ', exact: true })).toBeVisible();
  await expect(page.getByText('জুমার সুন্নত')).toBeVisible();
  await expect(page.getByText('প্রতি সপ্তাহ: শুক্রবার')).toBeVisible();

  await page.getByRole('link', { name: 'পড়ার মোড' }).click();
  const currentMode = page
    .getByRole('navigation', { name: 'দেখার ধরন' })
    .locator('[aria-current="page"]');
  await expect(currentMode).toHaveText('পড়ার মোড');
  await expect(page.getByText('জুমার দিনের বিশেষ আমল')).toBeVisible();
  await expect(page.getByText(/সূরা জুমা : ৯/)).toBeVisible();
  await expect(page.getByRole('link', { name: /quran.com/ })).toHaveAttribute(
    'href',
    'https://quran.com/62/9',
  );
  await page.getByRole('button', { name: /জুমার সুন্নত/ }).click();
  await expect(page.getByText('জুমার দিনের বিশেষ আমল')).toBeHidden();
  await page.getByRole('button', { name: /সুন্নত নামাজ/ }).click();
  await expect(page.getByRole('button', { name: /জুমার সুন্নত/ })).toBeHidden();
  await expect(page.getByRole('button', { name: /নামাজ ও ইবাদত/ })).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  await page.getByRole('button', { name: 'সব খুলুন' }).click();
  await expect(page.getByText('জুমার দিনের বিশেষ আমল')).toBeVisible();
  await page.getByRole('link', { name: 'ফোল্ডার' }).click();
  await expect(page).toHaveURL(folderUrl);
  await expect(currentMode).toHaveText('ফোল্ডার');

  // 2026-11-06 is a Friday, 2026-11-07 a Saturday.
  await page.goto('today?date=2026-11-06');
  await expect(page.getByText('শুক্রবার, ৬ নভেম্বর ২০২৬')).toBeVisible();
  await expect(page.getByText('জুমার সুন্নত')).toBeVisible();
  await expect(page.getByText('নামাজ ও ইবাদত / সুন্নত নামাজ').first()).toBeVisible();

  await page.reload();
  await expect(page.getByText('জুমার সুন্নত')).toBeVisible();

  await page.getByRole('button', { name: 'পরের দিন' }).click();
  await expect(page).toHaveURL(/date=2026-11-07/);
  await expect(page.getByText('জুমার সুন্নত')).toBeHidden();

  await page.close();
  const reopenedPage = await context.newPage();
  await reopenedPage.goto('today?date=2026-11-06');
  await expect(reopenedPage.getByText('জুমার সুন্নত')).toBeVisible();
  await expect(reopenedPage.getByText('নামাজ ও ইবাদত / সুন্নত নামাজ').first()).toBeVisible();
});

test('opens a client-side route from the GitHub Pages 404 fallback', async ({ page }) => {
  const indexHtml = await readFile(resolve('dist', 'index.html'), 'utf8');
  await page.route('**/today?*', (route) =>
    route.fulfill({
      status: 404,
      contentType: 'text/html',
      body: indexHtml,
    }),
  );

  const response = await page.goto('today?date=2026-11-06');
  expect(response?.status()).toBe(404);
  await expect(page.getByText('শুক্রবার, ৬ নভেম্বর ২০২৬')).toBeVisible();
});

test('preserves Today and its date when leaving an item, and protects unsaved edits', async ({
  page,
  context,
}) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'নতুন আমল' }).click();
  await page.getByLabel(/আমল-এর নাম/).fill('প্রতিদিনের আমল');
  await page.getByLabel(/সংক্ষিপ্ত বাণী/).fill('পরীক্ষার বাণী');
  await page.getByRole('button', { name: 'সংরক্ষণ করুন' }).click();
  await expect(page.getByText('প্রতিদিনের আমল')).toBeVisible();

  await page.getByRole('link', { name: 'আজ', exact: true }).click();
  await page.getByLabel('তারিখ নির্বাচন').fill('2026-11-06');
  await page.getByRole('link', { name: /প্রতিদিনের আমল/ }).click();
  const directPage = await context.newPage();
  await directPage.goto(page.url());
  await directPage.getByRole('button', { name: 'ফিরে যান' }).click();
  await expect(directPage).toHaveURL(/\/amal$/);
  await directPage.close();
  await page.getByRole('button', { name: 'ফিরে যান' }).click();
  await expect(page).toHaveURL(/today\?date=2026-11-06/);

  await page.getByRole('link', { name: /প্রতিদিনের আমল/ }).click();
  await page.getByLabel(/সংক্ষিপ্ত বাণী/).fill('হালনাগাদ বাণী');
  page.once('dialog', (dialog) => dialog.dismiss());
  await page.getByRole('link', { name: 'আমল', exact: true }).click();
  await expect(page.getByLabel(/সংক্ষিপ্ত বাণী/)).toHaveValue('হালনাগাদ বাণী');
  const backDialog = page.waitForEvent('dialog');
  await page.evaluate('window.history.back()');
  await (await backDialog).dismiss();
  await expect(page.getByLabel(/সংক্ষিপ্ত বাণী/)).toHaveValue('হালনাগাদ বাণী');
  await page.getByRole('button', { name: 'সংরক্ষণ করুন' }).click();
  await expect(page).toHaveURL(/today\?date=2026-11-06/);
  await expect(page.getByText('হালনাগাদ বাণী')).toBeVisible();
  await page.getByRole('link', { name: /প্রতিদিনের আমল/ }).click();
  await page.getByLabel(/সংক্ষিপ্ত বাণী/).fill('অসংরক্ষিত পরিবর্তন');
  await page.getByRole('button', { name: 'মুছে ফেলুন' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.evaluate('window.history.back()');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.getByLabel(/সংক্ষিপ্ত বাণী/)).toHaveValue('অসংরক্ষিত পরিবর্তন');
  await page.getByRole('button', { name: 'মুছে ফেলুন' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'মুছে ফেলুন' }).click();
  await expect(page).toHaveURL(/today\?date=2026-11-06/);
  await expect(page.getByText('এই দিনে কোনো আমল নির্ধারিত নেই।')).toBeVisible();
  await page.goBack();
  await expect(page).not.toHaveURL(/\/amal\/[^/?]+/);
});

test('category navigation retains context and expansion across reloads', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('button', { name: 'ক্যাটাগরি মেনু' }).click();
  await page.getByRole('menuitem', { name: 'ক্যাটাগরি যোগ করুন' }).click();
  await page.getByLabel(/^নাম/).fill('প্রথম ক্যাটাগরি');
  await page.getByRole('button', { name: 'সংরক্ষণ করুন' }).click();
  await page.getByRole('link', { name: 'পড়ার মোড' }).click();
  await page.getByRole('button', { name: /প্রথম ক্যাটাগরি/ }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: /প্রথম ক্যাটাগরি/ })).toHaveAttribute(
    'aria-expanded',
    'false',
  );
  await page.getByRole('link', { name: 'ফোল্ডার' }).click();
  await page.getByRole('link', { name: /প্রথম ক্যাটাগরি/ }).click();
  const categoryUrl = page.url();
  await page.getByRole('button', { name: 'ক্যাটাগরি মেনু' }).click();
  await page.getByRole('menuitem', { name: 'ক্যাটাগরি ব্যবস্থাপনা' }).click();
  await page.getByRole('button', { name: 'ফিরে যান' }).click();
  await expect(page).toHaveURL(categoryUrl);
  await expect(page.getByRole('link', { name: 'আমল', exact: true })).toHaveAttribute(
    'aria-current',
    'page',
  );
  await page.goBack();
  await expect(page).not.toHaveURL(/\/categories/);
});
