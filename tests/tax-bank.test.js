import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculateCustomsOnly } from '../hesaplama.js';
import { fromGeneral, makeItem, readBank, storeRecipe, removeRecipe } from '../modules/tax-bank.js';

const input={gtip:'851632',date:'2026-12-15',value:'11000',manualGv:'2.7',manualIgv:'30',
  autoTaxBase:'yes',bandrolMode:'none',otherTaxAmount:'0',manualOtvRate:'6.7',manualKdvRate:'20',completeTaxes:'yes'};
test('Dyson arşivi: üç adet yeniden hesaplanır, tarih değişirse aktarılmaz',()=>{
 const p=fromGeneral('Dyson Airwrap','1',input,calculateCustomsOnly(input));
 const x=makeItem(p,'3','2026-12-15');
 assert.deepEqual([x.quantity,x.directValue,x.gv,x.igv,x.otvTotal,x.kdv,x.fob,x.cif,x.value],
  ['3','33000,00','891,00','9900,00','2934,00','9345,00','','','']);
 assert.throws(()=>makeItem(p,'3','2026-12-16'),/hesap tarihine ait değil/);
 assert.throws(()=>makeItem(p,'0','2026-12-15'),/pozitif tam sayı/);
 const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
 storeRecipe(p,storage);assert.equal(readBank(storage)[0].name,'Dyson Airwrap');
 assert.throws(()=>storeRecipe(p,storage),/zaten kayıtlı/);
 removeRecipe(p.id,storage);assert.deepEqual(readBank(storage),[]);
});
test('özel matrah, bandrol ve kesirli kuruş üreten birim kıymet arşivlenmez',()=>{
 const result=calculateCustomsOnly(input);
 assert.throws(()=>fromGeneral('Örnek','3',input,result),/tam kuruş/);
 assert.throws(()=>fromGeneral('Örnek','1',{...input,manualOtvBase:'10000'},result),/özel matrah/);
 assert.throws(()=>fromGeneral('Örnek','1',{...input,bandrolMode:'rated'},result),/bandrolsüz/);
});

test('yedek aktarımı kayıtları korur, aynı ürünü tekrar eklemez ve sepet verisini dışarı almaz', async()=>{
 const {exportBackup,importBackup}=await import('../modules/tax-bank.js');
 const make=()=>{const data=new Map();return {getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}};
 const a=make(),b=make();
 const result=calculateCustomsOnly(input);
 const p=fromGeneral('Dyson Airwrap','1',input,result), q=fromGeneral('Örnek cihaz','1',input,result);
 storeRecipe(p,a);storeRecipe(q,a);storeRecipe({...p,unitValue:'900,00'},b);
 const backup=exportBackup(a);
 assert.equal(/"_savedCalc"|"cart"|"id"/.test(backup),false);
 assert.deepEqual(importBackup(backup,b),{added:1,skipped:1,total:2});
 assert.equal(readBank(b)[0].unitValue,'900,00');
 assert.notEqual(readBank(b)[1].id,q.id);
 assert.deepEqual(importBackup(backup,b),{added:0,skipped:2,total:2});
 const tampered=JSON.parse(backup);
 tampered.entries[1].rates.kdv.rate='abc';
 assert.throws(()=>importBackup(JSON.stringify(tampered),b),/Vergi oranı geçersiz/);
 assert.equal(readBank(b).length,2);
 assert.throws(()=>importBackup('{"version":2}',b),/yedeği/);
});
