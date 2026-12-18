import { expect, test } from '@playwright/test';

// Tarih, depodaki örnek GV/İGV/ÖTV kayıtlarıyla eşleşir. Bu test güncel tarife teyidi değildir.
const taxDate = '2026-12-17';
const item = 'Dyson Airwrap (tarayıcı testi)';
const code = '8516.32.00.00.19';
const rateInputs = { gv: '2.7', igv: '30', otvTotal: '6.7', kdv: '20' };

test('KEMT: GTİP seç, hesapla, kaydet, havuzdan doldur ve sepeti belgeye aktar', async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));

  await page.goto('/kemt/');
  const dialog = page.locator('#row-dialog');
  const field = name => dialog.locator(`input[name="${name}"]`);
  const calculate = dialog.getByRole('button', { name: 'Hesapla', exact: true });
  const save = dialog.getByRole('button', { name: 'Kaydet ve kapat', exact: true });
  const docRows = page.locator('#lines tbody tr');

  async function expectRates() {
    for (const [key, rate] of Object.entries(rateInputs)) {
      await expect(field(key + '-rate')).toHaveValue(rate);
    }
  }

  await test.step('GTİP önerisini seç; koşullu hesap kaydedilemesin', async () => {
    await page.getByRole('button', { name: 'Kalem ekle', exact: true }).click();
    await field('description').fill(item);
    await field('taxDate').fill(taxDate);
    await field('quantity').fill('1');
    await field('unit').fill('adet');
    await field('directValue').fill('11000');
    await field('gtip').fill('851632');
    await dialog.getByRole('option', { name: /8516\.32\.00\.00\.19/ }).click();
    await expect(field('gtip')).toHaveValue(code);
    await expectRates();

    await expect(save).toBeDisabled();
    await calculate.click();
    await expect(dialog.locator('#calc-preview')).toContainText('Koşullu');
    await expect(save).toBeDisabled();
    // 8516.32 TRT bandrol listesinde yok: TRT 0 kendiliğinden yazılır; kültür kesintisi kullanıcıya bırakılır.
    await expect(field('trt-amount')).toHaveValue('0');
    await expect(field('culture-amount')).toHaveValue('');
  });

  async function confirmOptionalTaxesAndExpectTotal(total) {
    // Yalnız bu kurgusal kalemde bandrol ve kültür kesintisi uygulanmıyor.
    const trt = dialog.locator('#calc-taxes tr').filter({ hasText: 'TRT bandrolü' }).getByRole('button', { name: /uygulanmıyor/ });
    if (await trt.isEnabled()) await trt.click();
    await dialog.locator('#calc-taxes tr').filter({ hasText: 'Kültür kesintisi' })
      .getByRole('button', { name: /uygulanmıyor/ }).click();
    await calculate.click();
    await expect(dialog.locator('#calc-preview')).toContainText(total + ' TL');
    await expect(dialog.locator('#calc-preview')).not.toContainText('Koşullu');
    await expect(save).toBeEnabled();
  }

  await test.step('Hesabı kaydet; ürünü havuza otomatik ekle', async () => {
    await confirmOptionalTaxesAndExpectTotal('7690,00');
    for (const amount of ['297,00 TL', '3300,00 TL', '978,00 TL', '3115,00 TL']) {
      await expect(dialog.locator('#calc-result-lines').getByText(amount, { exact: true })).toBeVisible();
    }
    await save.click();
    await expect(dialog).not.toBeVisible();
    await expect(docRows).toHaveCount(1);
    await page.locator('#tax-bank > summary').click();
    const product = page.locator('#bank-products article');
    await expect(product).toHaveCount(1);
    await expect(product.getByRole('heading', { name: item, exact: true })).toBeVisible();
    await page.locator('#tax-bank > summary').click();
  });

  await test.step('Yeni kalemi ürün adıyla doldur; miktarı değiştir ve kaydet', async () => {
    await page.getByRole('button', { name: 'Kalem ekle', exact: true }).click();
    await expect(field('gtip')).toHaveValue('');
    await field('taxDate').fill(taxDate);
    await field('description').fill(item);
    await expect(dialog.locator('#pool-fill-note')).not.toBeEmpty();
    await expect(field('gtip')).toHaveValue(code);
    await expect(field('unit')).toHaveValue('adet');
    await expect(field('directValue')).toHaveValue('11000.00');
    await expectRates();
    await field('quantity').fill('2');
    await expect(field('directValue')).toHaveValue('22000.00');
    await confirmOptionalTaxesAndExpectTotal('15380,00');
    await save.click();
    await expect(dialog).not.toBeVisible();
    await expect(docRows).toHaveCount(2);
  });

  await test.step('Başka tarihte önceki oran taşınmaz; elle girilen oran korunur', async () => {
    await page.getByRole('button', { name: 'Kalem ekle', exact: true }).click();
    await field('taxDate').fill(taxDate);
    await field('description').fill(item);
    await expectRates();
    await field('taxDate').fill('2027-01-01');
    await expect(field('gtip')).toHaveValue(code);
    await expect(field('directValue')).toHaveValue('11000.00');
    for (const key of ['gv', 'igv', 'otvTotal']) await expect(field(key + '-rate')).toHaveValue('');
    await field('gv-rate').fill('4.5');
    await field('taxDate').fill(taxDate);
    await expect(field('gv-rate')).toHaveValue('4.5');
    await expect(field('igv-rate')).toHaveValue('30');
    await dialog.press('Escape');
    await expect(dialog).not.toBeVisible();
  });

  await test.step('Havuzdan üç adet sepete ekle ve tek belgeye aktar', async () => {
    await page.locator('#tax-bank > summary').click();
    const products = page.locator('#bank-products');
    await page.locator('#bank-date').fill('2027-01-01');
    await expect(products.getByRole('button', { name: item + ' sepete ekle' })).toBeDisabled();
    await expect(page.locator('#bank-badge')).toHaveText('Sepet: 0');
    await page.locator('#bank-date').fill(taxDate);
    await expect(products.locator('article')).toHaveCount(1);
    await products.getByRole('spinbutton', { name: item + ' adedi' }).fill('3');
    await products.getByRole('button', { name: item + ' sepete ekle' }).click();
    await expect(page.locator('#bank-badge')).toHaveText('Sepet: 1');
    await expect(page.locator('#bank-totals')).toContainText('3 adet');
    await page.getByRole('button', { name: 'Sepeti belgeye aktar' }).click();

    await expect(page.locator('#bank-badge')).toHaveText('Sepet: 0');
    await expect(page.locator('#sheet-count')).toHaveText('3 kalem');
    await expect(docRows).toHaveCount(3);
    const transferred = docRows.nth(2);
    await expect(transferred.getByText(item, { exact: false })).toContainText('Hesap kaydı 17.12.2026');
    for (const value of [code, '33.000,00']) {
      await expect(transferred.getByRole('cell', { name: value, exact: true })).toBeVisible();
    }
    await expect(page.locator('#summary')).toContainText('46.140,00 TL');
  });

  expect(pageErrors).toEqual([]);
});
