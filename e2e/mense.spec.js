import { test, expect } from '@playwright/test';

test('KEMT: menşe ülke seçilince GV o ülkenin sütunundan dolar', async ({ page }) => {
  await page.goto('/kemt/');
  await page.getByRole('button', { name: 'Kalem ekle', exact: true }).click();
  const form = page.locator('#row-calc'), field = n => form.locator(`[name="${n}"]`);
  await field('taxDate').fill('2026-12-17');
  await field('gtip').fill('8516.32.00.00.11');
  await expect(field('gv-rate')).toHaveValue('2.7');
  await form.locator('#calc-mense').selectOption('Almanya');
  await expect(field('gv-rate')).toHaveValue('0');
  await expect(form.locator('#calc-mense-note')).toContainText('Tercihli oran');
  await form.locator('#calc-mense').selectOption('');
  await expect(field('gv-rate')).toHaveValue('2.7');
});

test('GTİP kartı: menşe ve Ek Mali Yükümlülük', async ({ page }) => {
  await page.goto('/kart/?gtip=030111000000&mense=Almanya');
  const v = page.locator('#vergiler');
  await expect(v).toContainText('Menşe Almanya: GV %30');
  await expect(v.locator('dt', { hasText: 'EMY' })).toBeVisible();
  await expect(v).toContainText('%25');
});
