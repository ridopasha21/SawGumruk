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
