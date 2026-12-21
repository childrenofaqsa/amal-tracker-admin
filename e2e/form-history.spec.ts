import { expect, test, type Page } from '@playwright/test';

async function createItem(page: Page) {
  await page.goto('./');
  await page.getByRole('link', { name: 'আজ', exact: true }).click();
  await page.getByRole('link', { name: 'আমল', exact: true }).click();
  const originIndex = await page.evaluate('window.history.state.__TSR_index');
  await page.getByRole('link', { name: 'নতুন আমল' }).click();
  await page.getByLabel(/আমল-এর নাম/).fill('ইতিহাস পরীক্ষা');
  await page.getByLabel(/সংক্ষিপ্ত বাণী/).fill('পরীক্ষার বাণী');
  await page.getByRole('button', { name: 'সংরক্ষণ করুন' }).click();
  await expect(page.getByRole('link', { name: /ইতিহাস পরীক্ষা/ })).toBeVisible();
  await expect.poll(() => page.evaluate('window.history.state.__TSR_index')).toBe(originIndex);
}

async function checkHistoryDoesNotReopenForm(page: Page, previous: string, destination: string) {
  await page.goBack();
  await expect(page).toHaveURL(previous);
  await page.goForward();
  await expect(page).toHaveURL(destination);
  await page.goForward();
  await expect(page).toHaveURL(destination);
  await expect(page.locator('#item-name')).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL(destination);
}

test('creating, editing and deleting replace the form without losing the Today date', async ({
  page,
}) => {
  await createItem(page);
  const sectionUrl = page.url();
  const defaultTodayUrl = new URL('today', sectionUrl).href;
  await checkHistoryDoesNotReopenForm(page, defaultTodayUrl, sectionUrl);

  await page.getByRole('link', { name: 'আজ', exact: true }).click();
  const previousTodayUrl = page.url();
  await page.getByLabel('তারিখ নির্বাচন').fill('2026-11-06');
  await expect(page).toHaveURL(/today\?date=2026-11-06/);
  const todayUrl = page.url();
  const todayIndex = await page.evaluate('window.history.state.__TSR_index');
  await page.getByRole('link', { name: /ইতিহাস পরীক্ষা/ }).click();
  await page.getByLabel(/সংক্ষিপ্ত বাণী/).fill('হালনাগাদ বাণী');
  await page.getByRole('button', { name: 'সংরক্ষণ করুন' }).click();
  await expect(page).toHaveURL(todayUrl);
  await expect.poll(() => page.evaluate('window.history.state.__TSR_index')).toBe(todayIndex);
  await checkHistoryDoesNotReopenForm(page, previousTodayUrl, todayUrl);

  await page.getByRole('link', { name: /ইতিহাস পরীক্ষা/ }).click();
  await page.getByRole('button', { name: 'মুছে ফেলুন' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'মুছে ফেলুন' }).click();
  await expect(page).toHaveURL(todayUrl);
  await expect.poll(() => page.evaluate('window.history.state.__TSR_index')).toBe(todayIndex);
  await checkHistoryDoesNotReopenForm(page, previousTodayUrl, todayUrl);
});

test('direct edit links fall back to the section and discard prompts still protect edits', async ({
  page,
  context,
}) => {
  await createItem(page);
  await page.getByRole('link', { name: /ইতিহাস পরীক্ষা/ }).click();
  await page.getByLabel(/সংক্ষিপ্ত বাণী/).fill('অসংরক্ষিত মূল');
  const backDialog = page.waitForEvent('dialog');
  await page.evaluate('window.history.back()');
  await (await backDialog).dismiss();
  await expect(page.getByLabel(/সংক্ষিপ্ত বাণী/)).toHaveValue('অসংরক্ষিত মূল');
  const directPage = await context.newPage();
  await directPage.goto(page.url());
  await directPage.getByLabel(/সংক্ষিপ্ত বাণী/).fill('অসংরক্ষিত');
  directPage.once('dialog', (dialog) => dialog.dismiss());
  await directPage.getByRole('link', { name: 'আজ', exact: true }).click();
  await expect(directPage.getByLabel(/সংক্ষিপ্ত বাণী/)).toHaveValue('অসংরক্ষিত');
  await directPage.getByRole('button', { name: 'সংরক্ষণ করুন' }).click();
  await expect(directPage).toHaveURL(/\/amal$/);
  await expect(directPage.getByRole('link', { name: /ইতিহাস পরীক্ষা/ })).toBeVisible();
});
