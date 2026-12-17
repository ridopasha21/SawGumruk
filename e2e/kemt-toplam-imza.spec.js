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

test('Çıktıda boş vergi tire, girilen sıfır sıfır; kişi bilgileri taslağa kaydedilmez',async({page})=>{
  await page.goto('/kemt/');
  await page.locator('#paste').fill(['Örnek eşya','','','1','adet','','1000','','','100','0','','','',''].join('\t'));
  await page.locator('#append').click();
  await expect(page.locator('#summary dt').filter({hasText:'Hesaplanan vergiler'}).locator('+ dd')).toHaveText('100,00 TL');
  await expect(page.locator('#lines thead').getByRole('columnheader',{name:'Hesaplanan vergiler',exact:true})).toBeVisible();
  await expect(page.locator('#lines tbody tr').first().locator('td').nth(9)).toHaveText('0,00');
  await expect(page.locator('#tax-summary dt').filter({hasText:'TRT bandrolü'}).locator('+ dd')).toHaveText('-');
  await expect(page.locator('#document')).not.toContainText(/koşullu|kısmi|kalem eksik/i);
  await page.locator('#case-people > summary').click();
  for(const [i,name,passport] of [[0,'Örnek Bir','KURGU-123'],[1,'Örnek İki','KURGU-456']]){
    await page.getByRole('button',{name:'Kişi ekle',exact:true}).click();
    await page.getByLabel('Ad soyad',{exact:true}).nth(i).fill(name);
    await page.getByLabel('Pasaport numarası',{exact:true}).nth(i).fill(passport);
    await expect(page.locator('#document-people li').nth(i)).toHaveText('Ad soyad: '+name+' · Pasaport numarası: '+passport);
  }
  await page.getByRole('button',{name:'Kişiyi kaldır',exact:true}).first().click();
  await expect(page.locator('#document-people')).not.toContainText('KURGU-123');
  await expect(page.locator('#draft-status')).toHaveText('Taslak bu sekmede kaydedildi.');
  const saved=await page.evaluate(()=>JSON.stringify([Object.entries(sessionStorage),Object.entries(localStorage)]));
  expect(saved).not.toMatch(/KURGU-|Örnek İki/);
  await page.reload();
  await expect(page.locator('#case-person-entries input')).toHaveCount(0);
  await expect(page.locator('#document-people')).not.toContainText('KURGU-456');
  await expect(page.locator('#sheet-count')).toHaveText('1 kalem');
});

test('Doğrulanmış CIF seçilince aynı tutar gümrüklenmiş değere ve imzalanabilir döküme geçer',async({page})=>{
  await page.goto('/kemt/');
  const dialog=await calculate(page,'Doğrulanmış kıymet',false);
  await dialog.locator('input[name=directValue]').fill('11000');
  for(const [key,amount] of Object.entries({gv:297,igv:3300,otvTotal:978,kdv:3115}))
    await dialog.locator('input[name="'+key+'-amount"]').fill(String(amount));
  await dialog.getByRole('button',{name:'Hesapla',exact:true}).click();
  await expect(dialog.locator('#calc-preview')).toContainText('18.690,00 TL');
  await dialog.getByRole('button',{name:'Kaydet ve kapat',exact:true}).click();
  await page.locator('#editor').getByRole('button',{name:'1. kalemi hesapla',exact:true}).click();
  await dialog.getByRole('button',{name:'Doğrulanmış CIF olarak kullan'}).click();
  await expect(dialog.locator('input[name=cif]')).toHaveValue('11000.00');
  await expect(dialog.locator('input[name=directValue]')).toHaveValue('');
  await dialog.getByRole('button',{name:'Hesapla',exact:true}).click();
  await expect(dialog.locator('#calc-preview')).toContainText('Kalemin gümrüklenmiş değeri: 18.690,00 TL');
  await dialog.getByRole('button',{name:'Kaydet ve kapat',exact:true}).click();
  await page.getByText('İmzaya hazır hesap dökümü',{exact:true}).click();
  await expect(page.locator('#document-title')).toHaveText('KEMT Hesap Dökümü');
  await expect(page.locator('#document-mark')).toBeHidden();
  await expect(page.locator('#summary dt').filter({hasText:'Toplam gümrüklenmiş değer'}).locator('+ dd')).toHaveText('18.690,00 TL');
});
