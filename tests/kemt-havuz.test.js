import {test} from 'node:test';
import assert from 'node:assert/strict';
import {calculateItem} from '../kemt/calculate.js';
import {prepareCart} from '../kemt/cart.js';
import {fromKemt,readBank,storeRecipe} from '../modules/tax-bank.js';

const date='2026-12-16';
const row={description:'Airwrap test',gtip:'8516.32.00.00.19',quantity:'3',unit:'adet'};
const auto={directValue:'33000',useTariff:true,taxDate:date,standardImport:true,complete:true,
  taxes:{trt:{amount:'0'},culture:{amount:'0'}}};
const memory=()=>{const data=new Map();return {getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};};
const save=(r,req,name='Airwrap')=>fromKemt(name,r,req,calculateItem(r,req,'İthalat'));

test('KEMTV’de otomatik oranla hesaplanan kalem havuza birim kıymetle ve kaynaklı oranlarla kaydedilir',()=>{
  const recipe=save(row,auto);
  assert.equal(recipe.unitValue,'11.000,00');
  assert.equal(recipe.date,date);
  assert.equal(recipe.gtip,'8516.32.00.00.19');
  assert.deepEqual(Object.fromEntries(Object.entries(recipe.rates).map(([k,v])=>[k,v.rate])),
    {gv:'2.7',igv:'30',otvTotal:'6.7',kdv:'20'});
  assert.ok(Object.values(recipe.rates).every(r=>r.source.startsWith('https://')));
});

test('havuzdan sepete: aynı tarihte farklı adetle aynı vergi kuralı uygulanır',()=>{
  const recipe=save(row,auto);
  const original=calculateItem(row,auto,'İthalat').fields;
  const [same]=prepareCart([recipe],new Map([[recipe.id,'3']]),date);
  for(const key of ['gv','igv','otvTotal','kdv'])assert.equal(same[key],original[key],key);
  const [one]=prepareCart([recipe],new Map([[recipe.id,'1']]),date);
  assert.deepEqual([one.directValue,one.gv,one.igv,one.otvTotal,one.kdv],['11000,00','297,00','3300,00','978,00','3115,00']);
});

test('CIF ile yapılan hesap da kaydedilir; elle oran girilirse kaynak “Kullanıcı girişi” olur',()=>{
  const cif=save({...row,quantity:'1'},{...auto,directValue:'',cif:'11000'});
  assert.equal(cif.unitValue,'11.000,00');
  const manual={...auto,useTariff:false,manualTariff:true,taxes:{...auto.taxes,gv:{rate:'2,7'},igv:{rate:'30'},otvTotal:{rate:'6.7'},kdv:{rate:'20'}}};
  const recipe=save({...row,gtip:'9999.99.99.99.99'},manual,'Kurgusal ürün');
  assert.equal(recipe.rates.gv.rate,'2.7');
  assert.ok(Object.values(recipe.rates).every(r=>r.source==='Kullanıcı girişi'));
});

test('havuz kaydı, yeniden üretilemeyecek veya eksik hesapları reddeder; bilinmeyen vergi sıfır sayılmaz',()=>{
  assert.throws(()=>save(row,{...auto,standardImport:false}),/standart ithalat/);
  assert.throws(()=>save({...row,fob:'33000'},{...auto,directValue:'',standardImport:true}),/FOB/);
  assert.throws(()=>save(row,{...auto,taxes:{...auto.taxes,trt:{amount:'50'}}}),/TRT bandrolü/);
  assert.throws(()=>save({...row,unit:'kg'},auto),/adet/);
  assert.throws(()=>save(row,{...auto,taxes:{...auto.taxes,kdv:{amount:'100'}}}),/KDV/);
  assert.throws(()=>save({...row,quantity:'7'},auto),/tam kuruş/);
  assert.throws(()=>save({...row,gtip:'851632'},auto),/12 haneli/);
  assert.throws(()=>save(row,auto,''),/ürün adı/);
  // Kayıt dışı tarih: GV/İGV/ÖTV/KDV otomatik gelmez, hesap havuza girmez.
  assert.throws(()=>save(row,{...auto,taxDate:'2026-12-18',complete:false,taxes:{...auto.taxes,gv:{rate:'2.7'},igv:{rate:'30'}}}),/ÖTV|KDV|vergi/);
});

test('havuz kaydı mevcut depolama ve aynı ürün/tarih kuralıyla saklanır',()=>{
  const storage=memory();
  const recipe=save(row,auto);
  storeRecipe(recipe,storage);
  assert.equal(readBank(storage)[0].name,'Airwrap');
  assert.throws(()=>storeRecipe({...save(row,auto),name:'airwrap'},storage),/zaten kayıtlı/);
});

test('Kaydet ile otomatik havuz: uygun kalem eklenir, aynısı tekrar eklenmez, farklısı eskisini ezmez',async()=>{
  const {autoPool}=await import('../modules/tax-bank.js');
  const storage=memory();
  const result=calculateItem(row,auto,'İthalat');
  const first=autoPool('Airwrap',row,auto,result,storage);
  assert.equal(first.saved,true);
  assert.equal(readBank(storage).length,1);
  const again=autoPool('airwrap',row,auto,result,storage);
  assert.equal(again.saved,false);
  assert.match(again.message,/zaten var/);
  const other={...auto,directValue:'36000'};
  const changed=autoPool('Airwrap',row,other,calculateItem(row,other,'İthalat'),storage);
  assert.equal(changed.saved,false);
  assert.match(changed.message,/eskisi korundu/);
  assert.equal(readBank(storage)[0].unitValue,'11.000,00');
});

test('otomatik havuz kalem kaydını engellemez: uygun olmayan hesap ve okunamayan depolama yalnız not döndürür',async()=>{
  const {autoPool}=await import('../modules/tax-bank.js');
  const storage=memory();
  const bandrol={...auto,taxes:{...auto.taxes,trt:{amount:'50'}}};
  const skipped=autoPool('Airwrap',row,bandrol,calculateItem(row,bandrol,'İthalat'),storage);
  assert.equal(skipped.saved,false);
  assert.match(skipped.message,/^Havuza eklenmedi: .*TRT bandrolü/);
  assert.equal(readBank(storage).length,0);
  const broken={getItem:()=>'bozuk json',setItem:()=>{throw new Error('dolu');}};
  const failed=autoPool('Airwrap',row,auto,calculateItem(row,auto,'İthalat'),broken);
  assert.equal(failed.saved,false);
  assert.match(failed.message,/^Havuza eklenmedi/);
});

test('ad ile havuzdan doldurma: aynı tarihte oranlar, farklı tarihte oran yok; adet × birim kıymet',async()=>{
  const {findRecipe,recipeFill}=await import('../modules/tax-bank.js');
  const recipe=save(row,auto,'Dyson Airwrap');
  const older={...recipe,id:'x',date:'2026-12-15'};
  assert.equal(findRecipe([older,recipe],'  dyson AIRWRAP ','2026-12-16').date,'2026-12-16');
  assert.equal(findRecipe([older,recipe],'Dyson Airwrap','2026-12-20').date,'2026-12-16');
  assert.equal(findRecipe([recipe],'Dyson'),null);
  assert.equal(findRecipe([recipe],''),null);
  const same=recipeFill(recipe,{quantity:'2',taxDate:date});
  assert.deepEqual([same.gtip,same.unit,same.quantity,same.directValue,same.taxDate],['8516.32.00.00.19','adet','2','22000.00',date]);
  assert.deepEqual(same.rates,{gv:'2.7',igv:'30',otvTotal:'6.7',kdv:'20'});
  const noDate=recipeFill(recipe,{});
  assert.deepEqual([noDate.quantity,noDate.directValue,noDate.taxDate],['1','11000.00',date]);
  const later=recipeFill(recipe,{quantity:'1',taxDate:'2026-12-20'});
  assert.equal(later.rates,null);
  assert.equal(later.taxDate,'2026-12-20');
  assert.match(later.note,/doldurulmadı/);
  assert.equal(recipeFill(recipe,{quantity:'abc'}).quantity,'1');
});

test('havuzdan doldurulan değerlerle hesap, kaydedilen kalemle aynı vergileri verir',async()=>{
  const {recipeFill}=await import('../modules/tax-bank.js');
  const recipe=save(row,auto);
  const fill=recipeFill(recipe,{quantity:'3',taxDate:date});
  const taxes=Object.fromEntries(Object.entries(fill.rates).map(([k,rate])=>[k,{rate}]));
  const again=calculateItem({...row,gtip:fill.gtip,quantity:fill.quantity,unit:fill.unit},
    {directValue:fill.directValue,taxDate:fill.taxDate,standardImport:true,taxes:{...taxes,trt:{amount:'0'},culture:{amount:'0'}}},'İthalat');
  const original=calculateItem(row,auto,'İthalat');
  for(const key of ['gv','igv','otvTotal','kdv'])assert.equal(again.fields[key],original.fields[key],key);
});
