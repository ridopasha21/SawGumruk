import { test, expect } from '@playwright/test';

const bugun = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Istanbul' }).format(new Date());

test('KEMT: vergiye esas tarih olay tarihiyle, olay tarihi yoksa bugünle dolar; elle yazılan korunur', async ({ page }) => {
  await page.goto('/kemt/');
  const dialog = page.locator('#row-dialog');
  const tarih = dialog.locator('input[name="taxDate"]');
  const not = page.locator('#tax-date-note');
  await page.getByRole('button', { name: 'Kalem ekle', exact: true }).click();
  await expect(tarih).toHaveValue(bugun());
  await expect(not).toHaveText('Olay tarihi girilmediği için bugünün tarihi yazıldı; farklıysa değiştir.');
  await tarih.fill('2026-11-02');
  await expect(not).toHaveText('');
  await page.keyboard.press('Escape');
  await page.locator('#event-date').fill('2026-12-10');
  await page.getByRole('button', { name: 'Kalem ekle', exact: true }).click();
  await expect(tarih).toHaveValue('2026-12-10');
  await expect(not).toHaveText('Olay tarihinden dolduruldu; farklıysa değiştir.');
});

test('GTİP araştırması: vergiye esas tarih bugünle dolar, oranlar tarih girmeden gelir', async ({ page }) => {
  await page.goto('/gtip/');
  await expect(page.locator('#tariff-date')).toHaveValue(bugun());
  await page.fill('#tariff-search', '3303.00.10.00.00');
  await expect(page.locator('#tariff-tax-results')).toContainText('GV');
  await expect(page.locator('#tariff-tax-results')).not.toContainText('Doğrulanmış kayıt bulunamadı');
});

test('Doğrulama aralığı dışındaki tarihte açık uyarı: oranlar önceki yıldan taşınmaz', async ({ page }) => {
  await page.goto('/gtip/');
  await page.fill('#tariff-date', '2027-01-02');
  await page.fill('#tariff-search', '8516.32.00.00.19');
  await expect(page.locator('#tariff-tax-results .kapsam-uyari')).toContainText('31.12.2026 tarihine kadar doğrulandı');
  await expect(page.locator('#tariff-tax-results')).not.toContainText('GV · %');
  await page.goto('/kart/?gtip=851632000019&tarih=2027-01-02');
  await expect(page.locator('#kapsam-uyari')).toBeVisible();
  await expect(page.locator('#kapsam-uyari')).toContainText('henüz işlenmedi');
  await page.goto('/kart/?gtip=851632000019');
  await expect(page.locator('#kapsam-uyari')).toBeHidden();
});
