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

test('Ana sayfa: Araştırma, KEMT ve Saptırma avcısı', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.tool-card')).toHaveCount(3);
  await expect(page.locator('.nav-list .nav-link')).toHaveText([/Ana sayfa/, /Araştırma/, /KEMT varakası/, /Saptırma avcısı/]);
});

test('Araştırma: tarife saptırması riski katlanmış; açınca iki yönlü liste ve ihtisas satırı', async ({ page }) => {
  await page.goto('/kart/?gtip=851632000011');
  const kap = page.locator('#saptirma-kap');
  await expect(kap).not.toHaveAttribute('open', '');
  await kap.locator('summary').click();
  await expect(page.locator('#saptirma h3')).toHaveText(['Bu eşya şu kodlara saptırılabilir', 'Bu kod beyan edildiyse eşya aslında şu olabilir'], { timeout: 15000 });
  await expect(page.locator('#saptirma .saptirma-liste').first()).toContainText('8516.90');
  await expect(page.locator('#onlemler .onlem-satir').filter({ has: page.locator('.onlem-bas strong', { hasText: 'İhtisas gümrüğü' }) })).toContainText('Bilgi');
  await page.goto('/kart/?gtip=220830300000');
  await expect(page.locator('#onlemler .onlem-satir').filter({ has: page.locator('.onlem-bas strong', { hasText: 'İhtisas gümrüğü' }) })).toContainText('Alkollü içkiler');
});

test('Araştırma: menşeye göre vergiler tablosu ve seçilen menşe için İGV', async ({ page }) => {
  await page.goto('/kart/?gtip=640399930000');
  await page.locator('#mense-kap > summary').click();
  const t = page.locator('#mense-tablo table');
  await expect(t).toBeVisible();
  await expect(t.locator('tbody tr').first()).toContainText('%0');
  await expect(t).toContainText('Pakistan');
  await page.selectOption('#mense', 'Çin');
  await expect(page.locator('#vergiler')).toContainText('Menşe Çin: İGV %40');
  await page.locator('#mense-kap > summary').click();
  await expect(page.locator('#mense-tablo tr.secili')).toContainText('%40');
});
