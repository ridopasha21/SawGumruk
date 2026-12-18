import { test,expect } from '@playwright/test';

test('eski GTİP araştırması sayfası: BTB ve GTİP araştırması, seçili kod ve tarihle hesap',async({page,context})=>{
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  await page.setViewportSize({width:390,height:844});
  // 19.12.2026'dan beri menüde yok; adresinden açılmaya devam eder.
  await page.goto('/gtip/');
  await expect(page.getByRole('heading',{name:'GTİP ve BTB araştırması'})).toBeVisible();
  const btb=page.getByRole('region',{name:'BTB arama'});
  await expect(btb.getByRole('link',{name:/Bakanlığın BTB aramasını aç/})).toHaveAttribute('href','https://uygulama.gtb.gov.tr/BTBBasvuru/BtbWebArama');
  const transfer=page.getByRole('link',{name:/vergi hesabına aktar/});
  await expect(transfer).toHaveCount(0);
  await page.locator('#name-search').fill('parfüm');
  await page.getByRole('button',{name:/3303\.00\.10\.00\.00 Parfümler GTİP’ini seç/}).click();
  await page.locator('#tariff-date').fill('2026-12-18');
  await expect(page.locator('#tariff-tax-results')).toContainText('GV · %0');
  await btb.getByRole('button',{name:'GTİP’i kopyala'}).click();
  await expect(btb.getByRole('status')).toContainText('Kopyalandı');
  expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe('330300100000');
  await transfer.click();
  await expect(page.getByRole('heading',{name:'Genel vergi hesabı'})).toBeVisible();
  await page.getByRole('button',{name:'1. kalemi hesapla'}).click();
  await expect(page.locator('#general-gtip')).toHaveValue('3303.00.10.00.00');
  await expect(page.locator('#general-date')).toHaveValue('2026-12-18');
});
