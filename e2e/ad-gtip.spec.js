import { test, expect } from '@playwright/test';

// Eşya adından GTİP önerisi ve tablo oranlarının otomatik dolması (Claude, #42).
test('KEMT: eşya adı yazılınca GTİP önerilir; seçince GV ve İGV kendiliğinden dolar', async ({ page }) => {
  await page.goto('/kemt/');
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear(); });
  await page.reload();
  await page.getByRole('button', { name: 'Kalem ekle', exact: true }).click();
  const form = page.locator('#row-calc');
  const field = name => form.locator(`[name="${name}"]`);
  await field('taxDate').fill('2026-12-18');
  await field('description').fill('parfüm');
  const choice = page.getByRole('button', { name: /3303\.00\.10\.00\.00 Parfümler GTİP’ini seç/ });
  await expect(choice).toBeVisible();
  await choice.click();
  await expect(field('gtip')).toHaveValue('3303.00.10.00.00');
  await expect(field('gv-rate')).toHaveValue('0');
  await expect(field('igv-rate')).toHaveValue('25');

  // Elle yazılmış GTİP'in üzerine öneri yazılmaz.
  await field('gtip').fill('9504.50.00.00.00');
  await field('description').fill('parfüm şişesi');
  await page.waitForTimeout(400);
  await expect(page.locator('.ad-oneri').first()).toBeHidden();
  await expect(field('gtip')).toHaveValue('9504.50.00.00.00');
});
