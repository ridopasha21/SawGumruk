import { test, expect } from '@playwright/test';

test.describe('GTİP Saptırması Avcısı', () => {
  test('parça koduyla beyan edilen saç kurutucu: alternatif, risk, kontrol ve tablo', async ({ page }) => {
    const hatalar = [];
    page.on('pageerror', e => hatalar.push(e.message));
    page.on('console', m => { if (m.type() === 'error') hatalar.push(m.text()); });
    const istekler = [];
    page.on('request', r => { if (r.method() !== 'GET') istekler.push(r.url()); });
    await page.goto('/avci/');
    await expect(page.locator('#yz-durum')).toContainText('gönderilmez');
    await page.fill('#gtip', '8516.90.00.00.15');
    await page.fill('#aciklama', 'Elektrikli saç kurutma makinesi, el tipi saç kurutucu 2000 W');
    await page.locator('.avci-ek summary').click();
    await page.fill('#kiymet', '10000');
    await page.click('#analiz-dugme');
    await expect(page.locator('.avci-ozet')).toBeVisible({ timeout: 30000 });
    await expect(page.locator('.avci-rozet')).toHaveText(/İnceleme gerekli|Kontrol önerilir/);
    await expect(page.locator('.avci-karsi')).toContainText('8516.31');
    await expect(page.locator('.avci-kontrol li').first()).toBeVisible();
    await expect(page.locator('.avci-tablo tbody tr')).toHaveCount(14);
    await expect(page.locator('.avci-fark').first()).toContainText('TL');
    expect(istekler).toEqual([]);
    expect(hatalar).toEqual([]);
    expect(await page.evaluate(() => Object.keys(localStorage).filter(k => !k.includes('theme')))).toEqual([]);
  });

  test('yalnız GTİP ve geçersiz kod', async ({ page }) => {
    await page.goto('/avci/?gtip=851632000011');
    await expect(page.locator('#gtip')).toHaveValue('8516.32.00.00.11');
    await page.click('#analiz-dugme');
    await expect(page.locator('.avci-ozet')).toBeVisible({ timeout: 30000 });
    await expect(page.locator('.avci-rozet')).not.toHaveText('İnceleme gerekli');
    await expect(page.locator('#sonuc')).toContainText('Eksik bilgiler');
    await page.fill('#gtip', '9999.99.99.99.99');
    await page.click('#analiz-dugme');
    await expect(page.locator('#sonuc')).toContainText('Yetersiz veri');
    await page.fill('#gtip', '8516');
    await page.click('#analiz-dugme');
    await expect(page.locator('#sonuc')).toContainText('12 haneli');
  });
});
