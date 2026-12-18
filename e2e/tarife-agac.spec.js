import { test, expect } from '@playwright/test';

test('Araştırma: tarife ağacı cetvel sırasıyla, seçili kodun yolu vurgulu; bölüm ve fasıl gezintisi', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/kart/?gtip=851629990012');
  const agac = page.locator('#agac');
  await expect(page.locator('#agac-baslik')).toContainText('Bölüm XVI › Fasıl 85');
  await expect(agac.locator('a[aria-current="true"]')).toContainText('Kanal tipi ısıtıcı');
  await expect(agac.locator('.agac-yol .agac-ara')).toHaveCount(4); // 1 tireli ara başlık, 8516.29, Diğerleri, Diğerleri
  await expect(agac.locator('.agac-yol')).toContainText(['8516.29']);
  await agac.getByText('Bölüm ve fasıllar').click();
  await agac.locator('.agac-bolumler summary', { hasText: 'Bölüm I' }).first().click();
  await agac.locator('.agac-fasil-sec', { hasText: /^03/ }).click();
  await expect(page.locator('#agac-baslik')).toContainText('Bölüm I › Fasıl 03');
  await agac.locator('summary', { hasText: '03.02' }).click();
  await agac.locator('a', { hasText: '0302.14.00.00.00' }).click();
  await expect(page).toHaveURL(/gtip=030214000000/);
  await expect(agac.locator('a[aria-current="true"]')).toContainText('0302.14.00.00.00');
});

test('Araştırma: kod seçilmeden bölüm listesi açık', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/kart/');
  await expect(page.locator('#agac .agac-bolumler[open]')).toHaveCount(1);
  await expect(page.locator('#agac').getByText('CANLI HAYVANLAR VE HAYVANSAL ÜRÜNLER')).toBeVisible();
});
