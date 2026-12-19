import { test, expect } from '@playwright/test';

test('GTİP araştırması: dört verginin altında diğer yükümlülükler ve ticaret politikası önlemleri', async ({ page }) => {
  await page.goto('/gtip/');
  await page.fill('#tariff-search', '0302.13.00.00.00');
  const o = page.locator('#tariff-onlemler');
  await expect(o.getByRole('heading', { name: 'Diğer vergi ve yükümlülükler' })).toBeVisible();
  await expect(o.getByRole('heading', { name: 'Ticaret politikası önlemleri' })).toBeVisible();
  await expect(o.locator('.onlem-satir').filter({ has: page.locator('.onlem-bas strong', { hasText: 'Ek Mali Yükümlülük' }) })).toContainText('%14 (Diğer Ülkeler)');
  await expect(o.locator('.onlem-satir').filter({ has: page.locator('.onlem-bas strong', { hasText: 'TRT bandrol ücreti' }) })).toContainText('Yok');
  await expect(o.locator('.onlem-satir').filter({ has: page.locator('.onlem-bas strong', { hasText: 'Gözetim' }) }).first()).toContainText('Var');
  await expect(o.locator('.onlem-satir').filter({ has: page.locator('.onlem-bas strong', { hasText: 'Gözetim' }) }).first()).toContainText('Tebliğ 2022/1');
  await expect(o.locator('.onlem-satir').filter({ has: page.locator('.onlem-bas strong', { hasText: 'Damping ve telafi edici vergi' }) }).getByRole('link')).toHaveAttribute('href', /ticaret\.gov\.tr/);
});

test('GTİP kartı: ayrı bölümü olan satırlar tekrar edilmez', async ({ page }) => {
  await page.goto('/kart/?gtip=851632000019');
  const o = page.locator('#onlemler');
  await expect(o.locator('.onlem-satir').filter({ has: page.locator('.onlem-bas strong', { hasText: 'Korunma önlemi' }) })).toBeVisible();
  const basliklar = o.locator('.onlem-bas strong');
  await expect(basliklar).toHaveText(['TRT bandrol ücreti', 'KKDF', 'Damping ve telafi edici vergi', 'Korunma önlemi (ek gümrük vergisi)', 'İhtisas gümrüğü',
    'Ürün güvenliği ve denetimi', 'Tarife kontenjanı ve kota', 'Kullanılmış veya yenileştirilmiş eşya']);
});

test('GTİP araştırması: televizyonda TRT bandrol oranları listeden gelir', async ({ page }) => {
  await page.goto('/gtip/');
  await page.fill('#tariff-search', '8528.72.00.00.00');
  const trt = page.locator('#tariff-onlemler .onlem-satir').filter({ has: page.locator('.onlem-bas strong', { hasText: 'TRT bandrol ücreti' }) });
  await expect(trt).toContainText('Var');
  await expect(trt).toContainText('Televizyon %16');
  await expect(trt.getByRole('link', { name: /2022\/5610/ })).toHaveAttribute('href', /trt\.net\.tr\/bandrol/);
});

test('GTİP kartı: damping menşe seçimine göre, korunma vergiye esas tarihe göre', async ({ page }) => {
  await page.goto('/kart/?gtip=902129000000&mense=G%C3%BCney%20Kore');
  const d = page.locator('#onlemler .onlem-satir').filter({ has: page.locator('.onlem-bas strong', { hasText: 'Damping ve telafi edici vergi' }) });
  await expect(d).toContainText('Var');
  await expect(d).toContainText('Güney Kore menşeli eşyada önlem var');
  await expect(d).toContainText('firmaya göre');
  await expect(d.getByRole('link')).toHaveAttribute('href', /ticaret\.gov\.tr/);
  await page.goto('/kart/?gtip=902129000000&mense=ABD');
  await expect(page.locator('#onlemler .onlem-satir').filter({ has: page.locator('.onlem-bas strong', { hasText: 'Damping ve telafi edici vergi' }) })).toContainText('ABD menşei için önlem yok');
  await page.goto('/kart/?gtip=390761000000&tarih=2027-01-15');
  const k = page.locator('#onlemler .onlem-satir').filter({ has: page.locator('.onlem-bas strong', { hasText: 'Korunma önlemi' }) });
  await expect(k).toContainText('Var');
  await expect(k).toContainText('115 ABD Doları/Ton');
});

test('GTİP araştırması: önlemsiz GTİP’te damping ve korunma “Yok”', async ({ page }) => {
  await page.goto('/gtip/');
  await page.fill('#tariff-search', '8516.32.00.00.19');
  const o = page.locator('#tariff-onlemler');
  await expect(o.locator('.onlem-satir').filter({ has: page.locator('.onlem-bas strong', { hasText: 'Damping ve telafi edici vergi' }) })).toContainText('Yok');
  await expect(o.locator('.onlem-satir').filter({ has: page.locator('.onlem-bas strong', { hasText: 'Korunma önlemi' }) })).toContainText('Yok');
});

test('GTİP kartı: tarım kontenjanı menşeye göre, dipnotuyla', async ({ page }) => {
  await page.goto('/kart/?gtip=060311000000&mense=%C4%B0ran');
  const k = page.locator('#onlemler .onlem-satir').filter({ has: page.locator('.onlem-bas strong', { hasText: 'Tarife kontenjanı ve kota' }) });
  await expect(k).toContainText('Var');
  await expect(k).toContainText('Güller');
  await expect(k).toContainText('50 ton');
  await expect(k).toContainText('%50');
});

test('GTİP kartı: ürün güvenliği tebliğ, ek ve sıra ile; dökme alkol ithal yasağı', async ({ page }) => {
  await page.goto('/kart/?gtip=851632000011');
  const u = page.locator('#onlemler .onlem-satir').filter({ has: page.locator('.onlem-bas strong', { hasText: 'Ürün güvenliği ve denetimi' }) });
  await expect(u).toContainText('Var');
  await expect(u).toContainText('2026/9');
  await expect(u).toContainText('sıra 177');
  await page.goto('/kart/?gtip=220830300000');
  const a = page.locator('#onlemler .onlem-satir').filter({ has: page.locator('.onlem-bas strong', { hasText: 'Ürün güvenliği ve denetimi' }) });
  await expect(a).toContainText('ithali yasak');
  await expect(a).toContainText('dökme');
});

test('GTİP kartı: sanayi ürünü tarife kontenjanı menşeden bağımsız gösterilir', async ({ page }) => {
  await page.goto('/kart/?gtip=850760000021');
  const k = page.locator('#onlemler .onlem-satir').filter({ has: page.locator('.onlem-bas strong', { hasText: 'Tarife kontenjanı ve kota' }) });
  await expect(k).toContainText('Var');
  await expect(k).toContainText('yazarkasa');
  await expect(k).toContainText('10792');
});

test('GTİP kartı: kullanılmış eşya Ek-1 satırı yaş ve birim kıymetle', async ({ page }) => {
  await page.goto('/kart/?gtip=843352000012');
  const k = page.locator('#onlemler .onlem-satir').filter({ has: page.locator('.onlem-bas strong', { hasText: 'Kullanılmış veya yenileştirilmiş eşya' }) });
  await expect(k).toContainText('0970');
  await expect(k).toContainText('en çok 10 yıl');
});
