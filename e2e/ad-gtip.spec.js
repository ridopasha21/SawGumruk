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

test('KEMT: koşula bağlı ÖTV oranı kullanıcı tarafından seçilir ve GTİP değişince taşınmaz', async ({page})=>{
  await page.goto('/kemt/');
  await page.getByRole('button',{name:'Kalem ekle',exact:true}).click();
  const form=page.locator('#row-calc'), field=name=>form.locator(`[name="${name}"]`);
  await field('taxDate').fill('2026-12-18');
  await field('standardImport').check();
  await field('gtip').fill('3307.10.00.90.19');
  await expect(field('otvTotal-rate')).toHaveValue('');
  const guide=form.locator('#calc-otv-guide');
  await expect(guide.getByRole('link',{name:/IV · 33\.07/})).toBeVisible();
  await guide.getByRole('button',{name:/Tıraş köpüğü veya kremi/}).click();
  await expect(field('otvTotal-rate')).toHaveValue('6.7');
  await field('gtip').fill('3303.00.10.00.00');
  await expect(field('otvTotal-rate')).toHaveValue('20');
  await expect(field('kdv-rate')).toHaveValue('20');
});

test('KEMT: KDV listelerde yoksa %20 kendiliğinden gelir; nitelik gerekiyorsa seçenek gösterilir',async ({page})=>{
  await page.goto('/kemt/');
  await page.getByRole('button',{name:'Kalem ekle',exact:true}).click();
  const form=page.locator('#row-calc'), field=name=>form.locator(`[name="${name}"]`);
  await field('taxDate').fill('2026-12-18');
  await field('standardImport').check();
  await field('gtip').fill('9608.10.10.10.00');
  await expect(field('kdv-rate')).toHaveValue('20');
  await expect(field('otvTotal-rate')).toHaveValue('0');
  await field('gtip').fill('9018.19.10.00.00');
  await expect(field('kdv-rate')).toHaveValue('');
  await form.locator('#calc-kdv-guide').getByRole('button',{name:/Tıbbi cihaz \(yönetmelik kapsamında\)/}).click();
  await expect(field('kdv-rate')).toHaveValue('10');
  await field('gtip').fill('6403.12.00.00.00');
  await expect(field('kdv-rate')).toHaveValue('10');
});
