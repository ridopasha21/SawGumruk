import { test, expect } from '@playwright/test';

test('GTİP kartı: vergiler, komşu kod, takip listesi ve arama', async ({ page }) => {
  await page.goto('/kart/?gtip=851632000011');
  await expect(page.locator('#tanim')).toHaveText('Saç kıvırma cihazları');
  await expect(page.locator('#kod-serit')).toContainText('0011');
  const vergiler = page.locator('#vergiler');
  await expect(vergiler).toContainText('%2,7');
  await expect(vergiler).toContainText('%6,7');
  await page.getByRole('button', { name: 'Takibe al' }).click();
  await expect(page.locator('#takip-liste')).toContainText('8516.32.00.00.11');
  await page.locator('#sonraki').click();
  await expect(page).toHaveURL(/gtip=851632000012/);
  await expect(page.getByRole('button', { name: 'Takibe al' })).toBeVisible();
  await page.fill('#q', 'tansiyon');
  await page.locator('#oneriler button').first().click();
  await expect(page.locator('#vergiler')).toContainText('Seçim gerekir');
});
