import { test, expect } from '@playwright/test';

test('GTİP araştırması: dört verginin altında diğer yükümlülükler ve ticaret politikası önlemleri', async ({ page }) => {
  await page.goto('/gtip/');
  await page.fill('#tariff-search', '0302.13.00.00.00');
  const o = page.locator('#tariff-onlemler');
  await expect(o.getByRole('heading', { name: 'Diğer vergi ve yükümlülükler' })).toBeVisible();
  await expect(o.getByRole('heading', { name: 'Ticaret politikası önlemleri' })).toBeVisible();
  await expect(o.locator('.onlem-satir', { hasText: 'Ek Mali Yükümlülük' })).toContainText('%14 (Diğer Ülkeler)');
  await expect(o.locator('.onlem-satir', { hasText: 'TRT bandrol ücreti' })).toContainText('Yok');
  await expect(o.locator('.onlem-satir', { hasText: 'Gözetim' }).first()).toContainText('Var');
  await expect(o.locator('.onlem-satir', { hasText: 'Gözetim' }).first()).toContainText('Tebliğ 2022/1');
  await expect(o.locator('.onlem-satir', { hasText: 'Damping ve telafi edici vergi' }).getByRole('link')).toHaveAttribute('href', /ticaret\.gov\.tr/);
});

test('GTİP kartı: ayrı bölümü olan satırlar tekrar edilmez', async ({ page }) => {
  await page.goto('/kart/?gtip=851632000019');
  const o = page.locator('#onlemler');
  await expect(o.locator('.onlem-satir', { hasText: 'Korunma önlemi' })).toBeVisible();
  const basliklar = o.locator('.onlem-bas strong');
  await expect(basliklar).toHaveText(['TRT bandrol ücreti', 'KKDF', 'Damping ve telafi edici vergi', 'Korunma önlemi (ek gümrük vergisi)',
    'Ürün güvenliği ve denetimi (TAREKS)', 'Tarife kontenjanı ve kota', 'Kullanılmış veya yenileştirilmiş eşya']);
});

test('GTİP araştırması: televizyonda TRT bandrol oranları listeden gelir', async ({ page }) => {
  await page.goto('/gtip/');
  await page.fill('#tariff-search', '8528.72.00.00.00');
  const trt = page.locator('#tariff-onlemler .onlem-satir', { hasText: 'TRT bandrol ücreti' });
  await expect(trt).toContainText('Var');
  await expect(trt).toContainText('Televizyon %16');
  await expect(trt.getByRole('link', { name: /2022\/5610/ })).toHaveAttribute('href', /trt\.net\.tr\/bandrol/);
});
