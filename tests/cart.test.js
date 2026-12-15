import { test } from 'node:test';
import assert from 'node:assert/strict';
import { prepareCart } from '../kemt/cart.js';
const rates={gv:{rate:'2.7'},igv:{rate:'30'},otvTotal:{rate:'6.7'},kdv:{rate:'20'}};
const a={id:'1',name:'Dyson Airwrap',date:'2026-12-15',gtip:'851632',unitValue:'11.000,00',rates};
const b={...a,id:'2',name:'Kurgusal ikinci ürün',unitValue:'500,00'};
test('Sepet birden fazla ürünü miktara göre yeniden hesaplar',()=>{
  const cart=new Map([['1','3'],['2','2']]);
  const items=prepareCart([a,b],cart,'2026-12-15');
  assert.deepEqual(items.map(r=>[r.description,r.quantity,r.directValue,r.kdv]),
    [['Dyson Airwrap','3','33000,00','9345,00'],['Kurgusal ikinci ürün','2','1000,00','283,18']]);
  assert.equal(cart.size,2);
});
test('Bir kayıt yanlış tarihli veya silinmişse sepetten kısmi aktarım olmaz',()=>{
  const cart=new Map([['1','3'],['2','2']]);
  assert.throws(()=>prepareCart([a,{...b,date:'2026-12-16'}],cart,'2026-12-15'),/tarih/);
  assert.throws(()=>prepareCart([a],cart,'2026-12-15'),/seçin/);
  assert.throws(()=>prepareCart([a],new Map(),'2026-12-15'),/Sepet boş/);
});
