import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gtipTaxes} from '../modules/gtip-tax.js';
import {exciseAmounts} from '../modules/excise.js';
import {fixed} from '../modules/decimal.js';
import {calculateCustomsOnly} from '../hesaplama.js';
import {calculateItem} from '../kemt/calculate.js';
const date='2026-12-17';
const row={description:'Airwrap test',gtip:'851632000019',quantity:'1',unit:'adet'};
const req={cif:'11000',useTariff:true,taxDate:date,standardImport:true,complete:true,taxes:{trt:{amount:'0'},culture:{amount:'0'}}};
test('12 haneli GTİP ve doğrulanan tarih gerekir; kaynak ve oranlar taşınır',()=>{
  assert.deepEqual(gtipTaxes('851632',date),[]);
  assert.deepEqual(gtipTaxes(row.gtip,'2026-12-18').map(r=>[r.kind,r.percent]),[['GV','2.7'],['İGV','30']]); // ÖTV/KDV doğrulanmadı
  assert.deepEqual(gtipTaxes(row.gtip,'2027-01-01'),[]);
  assert.deepEqual(gtipTaxes('240220000000',date),[]);
  assert.deepEqual(gtipTaxes(row.gtip,'2026-02-29'),[]);
  assert.deepEqual(gtipTaxes(row.gtip,date).map(r=>[r.kind,r.percent]),[['GV','2.7'],['İGV','30'],['ÖTV','6.7'],['KDV','20']]);
  assert.ok(gtipTaxes(row.gtip,date).every(r=>r.source.startsWith('https://')));
});
test('KEMT Airwrap: otomatik ÖTV ve KDV matrah zinciri; tutarlar kuruş hassasiyetinde',()=>{
  const x=calculateItem(row,req,'İthalat');
  assert.equal(x.audit.find(x=>x.key==='otvTotal').basis,'14597,00');
  assert.equal(x.fields.otvTotal,'978,00');
  assert.equal(x.fields.kdv,'3115,00');
  assert.equal(x.fields.tax,'7690,00');
  assert.equal(x.fields.value,'18690,00');
});
test('KEMT manuel giriş öncelikli, eksik vergi sıfır sayılmaz ve FOB/CIF varsayılmaz',()=>{
  const x=calculateItem(row,{...req,cif:'',directValue:'11000',taxes:{...req.taxes,otvTotal:{amount:'100'}}},'İthalat');
  assert.equal(x.fields.otvTotal,'100,00');
  assert.equal(x.fields.value,'');
  assert.equal(x.directTotal,'17636,40');
  assert.throws(()=>calculateItem(row,{...req,taxDate:'2027-01-01',taxes:{kdv:{rate:'20'}}},'İthalat'),/GV/);
  assert.throws(()=>calculateItem(row,{...req,taxes:{}},'İthalat'),/bandrol/);
  const p=calculateItem(row,{...req,standardImport:false},'İthalat');
  assert.equal(p.fields.tax,'');
  assert.ok(p.missingTariff.includes('otvTotal'));
});
test('Genel vergi aynı kaynaklı ÖTV ve KDV’yi hesaplar; manuel ÖTV ezilmez',()=>{
  const input={gtip:row.gtip,date,value:'11000',autoTaxBase:'yes',bandrolMode:'none',otherTaxAmount:'0',completeTaxes:'yes'};
  const y=calculateCustomsOnly(input);
  assert.equal(y.totals.tax,'7690.00');
  assert.equal(y.rows.find(r=>r.key==='ÖTV').manual,false);
  assert.match(y.rows.find(r=>r.key==='ÖTV').source,/gib/);
  assert.equal(calculateCustomsOnly({...input,manualOtvAmount:'100'}).totals.tax,'6636.40');
});
test('KEMT sigara miktarı adet ve PSF ile; matrah kıymet değildir ve maktu bir kez eklenir',()=>{
  const x=calculateItem({...row,gtip:'240220900018'},{...req,exciseCount:'20',exciseRetail:'100'},'İthalat');
  assert.equal(x.fields.otvTotal,'69,65');
  assert.equal(x.complete,false);
  assert.throws(()=>calculateItem({...row,gtip:'240220900018'},req,'İthalat'),/sigara adedi/);
});
test('KEMT malt birası: litre × derece ve nispi matrah karşılaştırılır',()=>{
  const b={...row,gtip:'220300010000'};
  const x=calculateItem(b,{...req,exciseAbv:'5',exciseLitres:'1',exciseImportBase:'100'},'İthalat');
  assert.equal(x.fields.otvTotal,'89,14');
  const y=calculateItem(b,{...req,exciseAbv:'5',exciseLitres:'1',exciseImportBase:'200'},'İthalat');
  assert.equal(y.fields.otvTotal,'126,00');
});
test('Salt maktu: birim × TL; kaynak, tarih ve tek yöntem gerekir',()=>{
  const input={...req,useTariff:false,pureSpecific:true,specificRate:'2.345',specificQuantity:'10',specificUnit:'litre',specificSince:'2026-01-01',specificSource:'Kurgusal test kaynağı'};
  assert.equal(calculateItem(row,input,'İthalat').fields.otvTotal,'23,45');
  assert.throws(()=>calculateItem(row,{...input,specificSource:''},'İthalat'),/kaynak/);
  assert.throws(()=>calculateItem(row,{...input,specificSince:'2026-12-18'},'İthalat'),/yürürlük/);
  assert.throws(()=>calculateItem(row,{...input,taxes:{otvTotal:{rate:'5'}}},'İthalat'),/yalnız bir/);
  assert.equal(fixed(exciseAmounts({base:'200',percent:'10',units:'10',minimum:'1',specific:'3',packages:'2'}).total),'26.00');
});
