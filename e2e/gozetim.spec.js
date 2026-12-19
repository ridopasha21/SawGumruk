import { test, expect } from '@playwright/test';

test('GTİP kartı: kıymet eşikli gözetim, eşik karşılaştırması ve kaynak', async ({ page }) => {
  await page.goto('/kart/?gtip=870899939917');
  const g = page.locator('#gozetim');
  await expect(g).toContainText('10 ABD $/kg (brüt ağırlık)');
  await expect(g.getByRole('link', { name: /Tebliğ No: 2026\/45/ })).toHaveAttribute('href', /mevzuat\.gov\.tr\/mevzuat\?MevzuatNo=46246/);
  await expect(g).toContainText('yürürlük 10.08.2026');
  const kiymet = g.getByLabel('Beyan edilen birim kıymet (ABD $/kg (brüt ağırlık))');
  await kiymet.fill('9,5');
  await expect(g.getByRole('status')).toHaveText('9,5 eşiğin altında: gözetim belgesi gerekir.');
  await kiymet.fill('10');
  await expect(g.getByRole('status')).toHaveText('10 eşiğin altında değil: bu satıra göre gözetim belgesi gerekmez.');
});

test('GTİP kartı: koşula bağlı eşikler tek tabloda, kayda alma ve kodu değişmiş satır uyarısı', async ({ page }) => {
  await page.goto('/kart/?gtip=870321109019');
  const g = page.locator('#gozetim');
  await expect(g.locator('.gozetim-tablo tbody tr')).toHaveCount(5);
  await g.locator('input').fill('24.000');
  await expect(g.locator('.gozetim-hucre.gozetim-alti')).toHaveCount(3);
  await page.goto('/kart/?gtip=610910000000');
  await expect(page.locator('#gozetim')).toContainText('Kayda alma');
  await expect(page.locator('#gozetim')).toContainText('İstanbul Tekstil ve Konfeksiyon');
  // 2026/37 tebliği 11507 ile bölünen eski kodu (8481.80.81.00.00) yazıyor: yeni kodda “olası” uyarısı
  await page.goto('/kart/?gtip=848180810011');
  await expect(page.locator('#gozetim .gozetim-olasi')).toHaveAttribute('open', '');
  await expect(page.locator('#gozetim')).toContainText('8481.80.81.00.00');
});

test('GTİP araştırması: kod girilince gözetim satırı gelir', async ({ page }) => {
  await page.goto('/gtip/');
  await page.fill('#tariff-search', '8708.99.93.99.17');
  await expect(page.locator('#tariff-onlemler')).toContainText('birim gümrük kıymeti 10 ABD $/kg (brüt ağırlık) altındaysa gözetim belgesi');
  await expect(page.locator('#tariff-onlemler').getByRole('link', { name: 'Tebliğ 2026/45' })).toBeVisible();
  await page.fill('#tariff-search', '0101.21.00.00.00');
  await expect(page.locator('#tariff-onlemler')).toContainText('yürürlükteki gözetim tebliğlerinde kayıt yok');
});
