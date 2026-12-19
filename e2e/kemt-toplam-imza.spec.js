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
  await page.locator('#preview').click();
  await expect(page.locator('#summary .customs-value').last()).toHaveText('2.200,00 TL');
  await expect(page.locator('#lines tbody tr td.customs-value')).toHaveText(['1.100,00','1.100,00']);
  // Tek çıktı: varakanın kendisi; çıktıda taslak veya “resmî değildir” ifadesi yok (19.12.2026).
  await expect(page.locator('#document-title')).toHaveText('Kaçak Eşyaya Mahsus Tespit Varakası');
  await expect(page.locator('#document')).not.toContainText(/taslak|resmî belge değil|yerine geçmez/i);
  await expect(page.locator('#document-signatures')).toContainText('Muayene memuru');
  await expect(page.locator('#print-mode')).toHaveCount(0);
});

test('Doğrudan kıymette gümrüklenmiş değer boş kalır; uyarı yalnız ekranda, yazdırma serbest',async({page})=>{
  // Proje sahibinin kararı (19.12.2026): eksik kalem yazdırmayı engellemez; o kalemin değeri ve genel toplam “-” kalır.
  await page.addInitScript(()=>{window.__printCalls=0;window.print=()=>{window.__printCalls++;};});
  await page.goto('/kemt/');
  const valid=await calculate(page,'CIF üzerinden test',true);
  await valid.getByRole('button',{name:'Kaydet ve kapat',exact:true}).click();
  const dialog=await calculate(page,'Kıymet üzerinden test',false);
  await expect(dialog.locator('#calc-preview')).toContainText('Belge toplam gümrüklenmiş değeri (önizleme): —');
  await expect(dialog.locator('#calc-preview')).toContainText('Kıymet + hesaplanan vergi (ön hesap): 1.100,00 TL');
  await expect(dialog.locator('#calc-bases')).toContainText('CIF gerekli');
  await dialog.getByRole('button',{name:'Kaydet ve kapat',exact:true}).click();
  await expect(page.locator('#print-check')).toContainText('2. kalemi kontrol et');
  await expect(page.locator('#print-check')).toHaveClass(/no-print/);
  await expect(page.locator('#summary .customs-value').last()).toHaveText('-');
  await expect(page.locator('#lines tbody tr td.customs-value')).toHaveText(['1.100,00','-']);
  await page.locator('#print').click();
  expect(await page.evaluate(()=>window.__printCalls)).toBe(1);
  await expect(page.locator('#document')).not.toContainText(/taslak/i);
});

test('Çıktıda boş vergi tire, girilen sıfır sıfır; kişi bilgileri kaydedilmez',async({page})=>{
  await page.goto('/kemt/');
  await page.locator('#paste').fill(['Örnek eşya','','','1','adet','','1000','','','100','0','','','',''].join('\t'));
  await page.locator('#append').click();
  await expect(page.locator('#summary dt').filter({hasText:'Hesaplanan vergiler'}).locator('+ dd')).toHaveText('100,00 TL');
  await expect(page.locator('#lines thead').getByRole('columnheader',{name:'Hesaplanan vergiler',exact:true})).toBeVisible();
  await expect(page.locator('#lines tbody tr').first().locator('td').nth(9)).toHaveText('0,00');
  await expect(page.locator('#tax-summary dt').filter({hasText:'TRT bandrolü'}).locator('+ dd')).toHaveText('-');
  await expect(page.locator('#document')).not.toContainText(/koşullu|kısmi|kalem eksik/i);
  await expect(page.locator('#case-people')).toHaveAttribute('open','');
  for(const [i,ad,soyad,passport] of [[0,'Örnek','Bir','KURGU-123'],[1,'Örnek','İki','KURGU-456']]){
    await page.getByRole('button',{name:'Kişi ekle',exact:true}).click();
    await page.getByLabel('Adı',{exact:true}).nth(i).fill(ad);
    await page.getByLabel('Soyadı',{exact:true}).nth(i).fill(soyad);
    await page.getByLabel('Pasaport no',{exact:true}).nth(i).fill(passport);
    await expect(page.locator('#document-people li').nth(i)).toHaveText('Adı soyadı: '+ad+' '+soyad+' · Pasaport no: '+passport);
  }
  await page.getByRole('button',{name:'Kişiyi kaldır',exact:true}).first().click();
  await expect(page.locator('#document-people')).not.toContainText('KURGU-123');
  await expect(page.locator('#draft-status')).toHaveText('Belge bu sekmede kaydedildi.');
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
  await expect(page.locator('#print-check')).toHaveText('');
  await expect(page.locator('#summary dt').filter({hasText:'Toplam gümrüklenmiş değer'}).locator('+ dd')).toHaveText('18.690,00 TL');
});

test('GTİP ve kıymet girilince vergiler kendiliğinden hesaplanır; TRT listeden, standart ithalat kendiliğinden',async({page})=>{
  await page.goto('/kemt/');
  await page.getByRole('button',{name:'Kalem ekle',exact:true}).click();
  const dialog=page.locator('#row-dialog'), field=name=>dialog.locator('[name="'+name+'"]');
  await field('description').fill('Televizyon');
  await field('quantity').fill('1');
  await field('unit').fill('adet');
  await field('taxDate').fill('2026-12-18');
  await field('gtip').fill('8528.72.10.00.00');
  await field('directValue').fill('10000');
  await dialog.locator('#calc-trt-guide').getByRole('button',{name:'Televizyon %16'}).click();
  await expect(field('trt-rate')).toHaveValue('16');
  await expect(dialog.locator('#standard-import')).toBeChecked();
  // Hesapla’ya basmadan sonuç görünür; kültür kesintisi belirtilene kadar kaydedilemez
  await expect(dialog.locator('#calc-results')).toBeVisible();
  await expect(dialog.locator('#calc-preview')).toContainText('Koşullu');
  await dialog.locator('#calc-taxes tr').filter({hasText:'Kültür kesintisi'}).getByRole('button',{name:/uygulanmıyor/}).click();
  await expect(dialog.locator('#calc-preview')).not.toContainText('Koşullu');
  await expect(dialog.getByRole('button',{name:'Kaydet ve kapat',exact:true})).toBeEnabled();
});

test('III sayılı listedeki GTİP’te özel ÖTV hesabı açılır',async({page})=>{
  await page.goto('/kemt/');
  await page.getByRole('button',{name:'Kalem ekle',exact:true}).click();
  const dialog=page.locator('#row-dialog'), field=name=>dialog.locator('[name="'+name+'"]');
  await field('description').fill('Viski');
  await field('quantity').fill('1');
  await field('unit').fill('şişe');
  await field('taxDate').fill('2026-12-18');
  await field('gtip').fill('2208.30.30.00.00');
  await expect(dialog.locator('#calc-ozel-sec')).toBeVisible();
  // III sayılı liste kaydından kendiliğinden açılır ve dolar
  await expect(field('ozelOtv')).toBeChecked();
  await expect(dialog.locator('#calc-ozel-fields')).toBeVisible();
  await expect(field('ozelBirim')).toHaveValue('saf-litre');
  await expect(field('ozelAsgari')).toHaveValue('2227.9277');
  await expect(field('ozelYururluk')).toHaveValue('2026-07-03');
  await expect(field('ozelDerece')).toBeVisible();
  await expect(field('ozelPsf')).toBeHidden();
  await field('directValue').fill('1000');
  await field('ozelLitre').fill('0.7');
  await field('ozelDerece').fill('40');
  // 0,7 L × %40 = 0,28 saf alkol litresi × 2.227,9277 TL = 623,82 TL
  await expect(dialog.locator('#calc-results')).toContainText('623,82');
});

test('Tütün yerine geçen maddeden üründe III sayılı liste satırı seçilir',async({page})=>{
  await page.goto('/kemt/');
  await page.getByRole('button',{name:'Kalem ekle',exact:true}).click();
  const dialog=page.locator('#row-dialog'), field=name=>dialog.locator('[name="'+name+'"]');
  await field('description').fill('Bitkisel sigara');
  await field('quantity').fill('1');
  await field('unit').fill('paket');
  await field('taxDate').fill('2026-12-18');
  await field('gtip').fill('2402.90.00.00.00');
  await dialog.locator('#calc-ozel-guide').getByRole('button',{name:/sigaralar/}).click();
  await expect(field('ozelOtv')).toBeChecked();
  await expect(field('ozelOran')).toHaveValue('42');
  await expect(field('ozelBirim')).toHaveValue('adet');
  await expect(field('ozelMaktu')).toHaveValue('23.7404');
});
