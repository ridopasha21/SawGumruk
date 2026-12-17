import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BELGELER} from '../data/mevzuat.js';
import {KONULAR, ORNEK_TARIH} from '../data/egitim.js';
import {soruKontrol, tutarKontrol, vergiZinciriCozumu, yolcuCozumu} from '../modules/egitim.js';

const byId = new Map(BELGELER.map(b => [b.id, b]));
const refOk = d => byId.has(d.belge) && (!d.madde || byId.get(d.belge).maddeler?.some(m => m.no === d.madde));

test('dört konu var; hepsi taslak ve her ders ile sorunun resmî dayanağı mevcut',()=>{
  assert.deepEqual(KONULAR.map(k => k.id), ['kiymet-vergi', 'kemt', 'yolcu', 'gtip']);
  for (const k of KONULAR) {
    assert.equal(k.durum, 'taslak', k.id + ': onaylayan olmadan taslak kalmalı');
    assert.ok(k.hedefler.length && k.dersler.length && k.sorular.length >= 2);
    for (const d of k.dersler) { assert.ok(d.dayanak.length); assert.ok(d.dayanak.every(refOk), k.id + ' · ' + d.baslik); }
    for (const q of k.sorular) {
      assert.ok(Number.isInteger(q.dogru) && q.dogru >= 0 && q.dogru < q.secenekler.length, q.soru);
      assert.equal(new Set(q.secenekler).size, q.secenekler.length, 'tekrarlı seçenek: ' + q.soru);
      assert.ok(q.aciklama && q.dayanak.length && q.dayanak.every(refOk), q.soru);
    }
  }
});

test('vergi zinciri alıştırması hesap motoruyla çözülür ve doğrulanmış Airwrap tutarlarıyla aynıdır',()=>{
  const c = Object.fromEntries(vergiZinciriCozumu(KONULAR[0].alistirma.girdi, ORNEK_TARIH).map(s => [s.alan, s.tutar]));
  assert.deepEqual(c, {cif:'11000,00', gv:'297,00', igv:'3300,00', otvMatrah:'14597,00', otv:'978,00', kdvMatrah:'15575,00', kdv:'3115,00', vergi:'7690,00', deger:'18690,00'});
});

test('alıştırma örnek oranları elle girilir; otomatik tarife penceresi bitse de cevap değişmez',()=>{
  const later = vergiZinciriCozumu(KONULAR[0].alistirma.girdi, '2027-06-01');
  assert.equal(later.find(s => s.alan === 'kdv').tutar, '3115,00');
});

test('cevap kontrolü kuruş kuruş; boş ve geçersiz ayrı, bilinmeyen sıfır sayılmaz',()=>{
  for (const v of ['297', '297,00', '297.00', ' 297,0 ']) assert.equal(tutarKontrol(v, '297,00').durum, 'dogru', v);
  assert.equal(tutarKontrol('297,01', '297,00').durum, 'yanlis');
  assert.equal(tutarKontrol('11.000,00', '11000,00').durum, 'dogru');
  assert.equal(tutarKontrol('', '297,00').durum, 'bos');
  assert.equal(tutarKontrol('abc', '297,00').durum, 'gecersiz');
  assert.equal(tutarKontrol('0', '297,00').durum, 'yanlis');
});

test('yolcu alıştırması: 400 adet sigara ve 0,8 kg çay sınır içinde, 1,5 L %40 içki sınırı aşar',()=>{
  assert.deepEqual(yolcuCozumu(KONULAR[2].alistirma.girdi), [
    {ad:'Sigara', miktar:'400 adet', sinir:'600 adet', icinde:true},
    {ad:'Alkollü içki (%40)', miktar:'1,5 L', sinir:'1 L', icinde:false},
    {ad:'Kuru çay', miktar:'0,8 kg', sinir:'1 kg', icinde:true}]);
});

test('sınav kontrolü doğru cevabı ve açıklamayı döndürür',()=>{
  const q = KONULAR[0].sorular[0];
  assert.equal(soruKontrol(q, 1).dogru, true);
  assert.deepEqual([soruKontrol(q, 0).dogru, soruKontrol(q, 0).dogruCevap], [false, 'CIF']);
});
