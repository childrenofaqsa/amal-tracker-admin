import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { expect, test } from '@playwright/test';

test('create category tree and item, then see it on the Today view', async ({ page, context }) => {
  await page.goto('./');
  await expect(page).toHaveURL(/\/amal$/);
  await expect(page.getByRole('heading', { name: 'নেক আমলের পথে...' })).toBeVisible();

  await page.getByRole('button', { name: 'ক্যাটাগরি', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel(/^নাম/).fill('নামাজ ও ইবাদত');
  await dialog.getByRole('button', { name: 'সংরক্ষণ করুন' }).click();
  await expect(dialog).toBeHidden();

  await page
    .getByRole('link', { name: /নামাজ ও ইবাদত/ })
    .first()
    .click();
  await expect(page).toHaveURL(/cat=/);
  await page.getByRole('button', { name: 'উপ-ক্যাটাগরি', exact: true }).click();
  await dialog.getByLabel(/^নাম/).fill('সুন্নত নামাজ');
  await dialog.getByRole('button', { name: 'সংরক্ষণ করুন' }).click();
  await expect(dialog).toBeHidden();

  await page.getByRole('link', { name: /সুন্নত নামাজ/ }).click();
  await expect(page.getByRole('heading', { name: 'সুন্নত নামাজ', exact: true })).toBeVisible();

  await page.getByRole('link', { name: 'নতুন আমল' }).click();
  await expect(page.getByRole('heading', { name: 'নতুন আমল যুক্ত করুন' })).toBeVisible();
  await expect(page.getByLabel('ক্যাটাগরি')).toHaveValue(/.+/);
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
