import { test, expect } from '@playwright/test';

test('Araştırma: tek kutuda GTİP ve mevzuat sonuçları ayrı başlıklarla', async ({ page }) => {
  await page.goto('/kart/');
  await expect(page.getByRole('heading', { level: 1, name: 'Araştırma' })).toBeVisible();
  await page.fill('#q', 'yolcu');
  const ol = page.locator('#oneriler');
  await expect(ol.locator('.oneri-grup').first()).toContainText('GTİP');
  await expect(ol.locator('.oneri-grup').nth(1)).toContainText('Mevzuat ve rehberler');
  await expect(ol.locator('.oneri-mevzuat').first()).toBeVisible();
  // Kodla aramada yalnız GTİP sonuçları
  await page.fill('#q', '8516.32');
  await expect(ol.locator('button').first()).toContainText('8516.32');
  await expect(ol.locator('.oneri-grup')).toHaveCount(0);
});

test('Araştırma: rehber sonucu sayfadaki rehberi açar; KEMT bağlantısı ve kopyalama düğmesi', async ({ page }) => {
  await page.goto('/kart/?gtip=851632000011');
  await expect(page.getByRole('link', { name: 'KEMT varakasına geç' })).toHaveAttribute('href', '../kemt/');
  await expect(page.getByRole('button', { name: 'GTİP’i kopyala' })).toBeVisible();
  await page.fill('#q', 'KEMT');
  const rehber = page.locator('#oneriler .oneri-mevzuat button').first();
  await expect(rehber).toBeVisible();
  await rehber.click();
  await expect(page.locator('#rehberler details[open]')).toHaveCount(1);
});

test('Ana sayfa: yalnız Araştırma ve KEMT', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.tool-card')).toHaveCount(2);
  await expect(page.locator('.nav-list .nav-link')).toHaveText([/Ana sayfa/, /Araştırma/, /KEMT varakası/]);
});
