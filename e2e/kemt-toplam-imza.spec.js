import {expect,test} from '@playwright/test';

async function calculate(page,label,withCif){
  await page.getByRole('button',{name:'Kalem ekle',exact:true}).click();
  const dialog=page.locator('#row-dialog');
  const field=name=>dialog.locator('input[name="'+name+'"]');
  await field('description').fill(label);
  await field('quantity').fill('1');
  await field('unit').fill('adet');
  await field('manualTariff').check();
  if(withCif){
    await dialog.getByText('Ayrıntılı kıymet girişi',{exact:true}).click();
    await field('cif').fill('1000');
  } else await field('directValue').fill('1000');
  for(const key of ['gv','igv','otvTotal','kdv','trt','culture'])
    await field(key+'-amount').fill(key==='gv'?'100':'0');
  await dialog.locator('#all-taxes').check();
  await dialog.getByRole('button',{name:'Hesapla',exact:true}).click();
  return dialog;
}

test('Hesapla, kaydetmeden kalemi ve belge toplamını gösterir',async({page})=>{
  await page.goto('/kemt/');
  let dialog=await calculate(page,'Birinci test kalemi',true);
  await expect(dialog.locator('#calc-preview')).toContainText('Kalemin gümrüklenmiş değeri: 1.100,00 TL');
  await expect(dialog.locator('#calc-preview')).toContainText('Belge toplam gümrüklenmiş değeri (önizleme): 1.100,00 TL');
  await expect(page.locator('#sheet-count')).toHaveText('0 kalem');
  await dialog.getByRole('button',{name:'Kaydet ve kapat',exact:true}).click();
  dialog=await calculate(page,'İkinci test kalemi',true);
  await expect(dialog.locator('#calc-preview')).toContainText('Belge toplam gümrüklenmiş değeri (önizleme): 2.200,00 TL');
  await expect(page.locator('#sheet-count')).toHaveText('1 kalem');
  await dialog.getByRole('button',{name:'Kaydet ve kapat',exact:true}).click();
  await page.getByText('İmzaya hazır hesap dökümü',{exact:true}).click();
  await expect(page.getByRole('radio',{name:'İmzaya hazır hesap dökümü'})).toBeChecked();
  await expect(page.locator('#document-title')).toHaveText('KEMT Hesap Dökümü');
  await expect(page.locator('#document-mark')).toBeHidden();
  await expect(page.locator('#document-disclaimer')).not.toContainText(/taslak/i);
  await expect(page.locator('#document-signatures')).toContainText('İmza');
  await page.getByText('Taslak',{exact:true}).click();
  await expect(page.locator('#document-mark')).toBeVisible();
});

test('Doğrudan kıymet yalnız ön hesap verir ve imzaya hazır yazdırılmaz',async({page})=>{
  await page.addInitScript(()=>{window.__printCalls=0;window.print=()=>{window.__printCalls++;};});
  await page.goto('/kemt/');
  const dialog=await calculate(page,'Kıymet üzerinden test',false);
  await expect(dialog.locator('#calc-preview')).toContainText('Belge toplam gümrüklenmiş değeri (önizleme): —');
  await expect(dialog.locator('#calc-preview')).toContainText('Kıymet + hesaplanan vergi (ön hesap): 1.100,00 TL');
  await expect(dialog.locator('#calc-bases')).toContainText('CIF gerekli');
  await dialog.getByRole('button',{name:'Kaydet ve kapat',exact:true}).click();
  await page.getByText('İmzaya hazır hesap dökümü',{exact:true}).click();
  await expect(page.locator('#print-mode-note')).toContainText('yalnız taslak');
  await page.locator('#print').click();
  expect(await page.evaluate(()=>window.__printCalls)).toBe(0);
  await page.getByText('Taslak',{exact:true}).click();
  await page.locator('#print').click();
  expect(await page.evaluate(()=>window.__printCalls)).toBe(1);
});
