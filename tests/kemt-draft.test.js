import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readDraft,saveDraft,clearDraft,DRAFT_KEY} from '../kemt/draft.js';

const fake=()=>{const m=new Map();return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};};
test('tarayıcı taslağı: 1000 satır, açık kalem ve sepet ayrı ayrı geri yüklenir',()=>{
  const storage=fake();
  const rows=Array.from({length:1000},(_,i)=>({description:'Kurgusal ürün '+i,gtip:'851632',
    _savedCalc:{directValue:'100',taxes:{gv:{rate:'2.7'}}},_editedKeys:new Set(['cif'])}));
  const draft={rows,fields:{notes:'Not denemesi'},dialog:{row:-1,fields:{description:'Bitmemiş kalem'}},cart:{entries:[['a','3']]}};
  saveDraft(draft,storage);
  const read=readDraft(storage);
  assert.equal(read.rows.length,1000);
  assert.ok(read.rows[999]._editedKeys.has('cif'));
  assert.deepEqual(read.rows[0]._savedCalc,rows[0]._savedCalc);
  assert.deepEqual(read.dialog,draft.dialog);
  assert.deepEqual(read.cart,draft.cart);
  clearDraft(storage);assert.equal(readDraft(storage),null);
});
test('bozuk ve fazla büyük taslak sessizce başarılı görünmez',()=>{
  const storage=fake();storage.setItem(DRAFT_KEY,'{');
  assert.throws(()=>readDraft(storage));
  assert.throws(()=>saveDraft({fields:{paste:'x'.repeat(3_000_001)},rows:[]},storage),/fazla büyük/);
});
