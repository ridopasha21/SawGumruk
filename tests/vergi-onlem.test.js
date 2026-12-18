import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { digerSatirlar, trtBandrolSatirlari, trtOlasi, trtOnek, RESMI } from '../modules/vergi-onlem.js';
import { TRT_BANDROL } from '../data/trt-bandrol.js';

const kosullu = JSON.parse(readFileSync(new URL('../data/gumruk/kosullu.json', import.meta.url)));
const tarih = '2026-12-18';
const bul = (satirlar, id) => satirlar.find(s => s.id === id);

test('dört vergi dışındaki bütün satırlar her GTİP için durumuyla gelir', () => {
  const s = digerSatirlar('8516.32.00.00.19', tarih, { kosullu });
  assert.deepEqual(s.map(x => x.id), ['emy', 'trt', 'kkdf', 'askiya', 'nihai', 'damping', 'korunma', 'ihtisas', 'denetim', 'kota', 'kullanilmis']);
  assert.equal(bul(s, 'emy').durum, 'yok');
  assert.equal(bul(s, 'askiya').durum, 'yok');
  // Kaynağı henüz işlenmeyen satırlar sıfır sayılmaz, resmî listeye bağlanır
  assert.equal(bul(s, 'trt').durum, 'yok');
  // Damping ve korunma: önlem verisi verilmezse “yüklenemedi” (bilgi), sıfır sayılmaz
  for (const id of ['damping', 'korunma']) assert.equal(bul(s, id).durum, 'bilgi', id);
  for (const id of ['denetim', 'kota', 'kullanilmis']) {
    assert.equal(bul(s, id).durum, 'islenmedi', id);
    assert.match(bul(s, id).kaynak.url, /^https:\/\/(www\.trt\.net\.tr|ticaret\.gov\.tr)\//, id);
  }
  assert.equal(bul(s, 'kkdf').durum, 'bilgi');
  assert.deepEqual(digerSatirlar('8516.32', tarih, { kosullu }), []);
});

test('Ek Mali Yükümlülük: balıkçılıkta oran, çayda kilogram başına uyarısı', () => {
  const balik = bul(digerSatirlar('0302.13.00.00.00', tarih, { kosullu }), 'emy');
  assert.equal(balik.durum, 'var');
  assert.match(balik.metin, /^%14 \(Diğer Ülkeler\)/);
  assert.equal(bul(digerSatirlar('0902.10.00.00.00', tarih, { kosullu }), 'emy').durum, 'var');
});

test('V, VI ve VII sayılı listeler satırıyla gösterilir; liste yüklenemezse “bilgi”', () => {
  const v = bul(digerSatirlar('3815.11.00.00.00', tarih, { kosullu }), 'askiya');
  assert.equal(v.durum, 'var');
  assert.match(v.metin, /V sayılı Liste satır \d+/);
  assert.equal(bul(digerSatirlar('0303.53.10.00.00', tarih, { kosullu }), 'nihai').durum, 'var');
  assert.equal(bul(digerSatirlar('3815.11.00.00.00', tarih), 'askiya').durum, 'bilgi');
  assert.ok(Object.values(RESMI).every(k => k.ad && /^https:\/\//.test(k.url)));
});

test('TRT bandrolü: 2022/5610 sayılı Kararın listesi, aynı kodda birden çok cihaz satırı', () => {
  assert.equal(TRT_BANDROL.satirlar.length, 10);
  assert.ok(TRT_BANDROL.satirlar.every(s => /^\d+(\.\d+)?$/.test(s.oran) && s.kodlar.length));
  // Televizyon kodu: televizyon, birleşik cihaz ve diğer cihazlar satırları
  assert.deepEqual(trtBandrolSatirlari('8528.72.00.00.00').map(s => [s.sira, s.oran]), [['1', '16'], ['4', '16'], ['9', '14']]);
  const tv = digerSatirlar('8528.72.00.00.00', '2026-12-18').find(s => s.id === 'trt');
  assert.equal(tv.durum, 'var');
  assert.match(tv.metin, /Televizyon %16 · Birleşik cihazlar .* %16 · Diğer cihazlar .* %14 \(eşyaya uyan satır uygulanır\)/);
  assert.match(tv.metin, /matrah gümrük giriş beyannamesindeki KDV matrahı \(ÖTV hariç\)/);
  // 2022 cetvelindeki "8517.13.00.00.00" bölünmemiş alt pozisyondu; 2026'daki .11 ve .19 kodları kapsanır
  assert.equal(trtOnek('8517.13.00.00.00'), '851713');
  assert.equal(trtOnek('8516.32.00.00.19'), '851632000019');
  assert.deepEqual(trtBandrolSatirlari('8517.13.00.00.11').map(s => s.oran), ['12']);
  assert.deepEqual(trtBandrolSatirlari('8517.14.00.00.19').map(s => s.oran), ['12']);
  // 8517.14.00.00.01 artık yok: 8517.14.00.00.12 için kesin eşleşme yapılmaz, uyarı verilir
  assert.equal(trtBandrolSatirlari('8517.14.00.00.12').length, 0);
  assert.deepEqual(trtOlasi('8517.14.00.00.12').map(s => s.kod), ['8517.14.00.00.01']);
  assert.equal(digerSatirlar('8517.14.00.00.12', '2026-12-18').find(s => s.id === 'trt').durum, 'bilgi');
  assert.deepEqual(trtBandrolSatirlari('8471.30.00.00.00').map(s => s.oran), ['4']);
  assert.deepEqual(trtBandrolSatirlari('8703.80.10.00.00').map(s => s.oran), ['0.8']);
  assert.match(digerSatirlar('8703.80.10.00.00', '2026-12-18').find(s => s.id === 'trt').metin, /kara taşıtları %0,8/);
  assert.deepEqual(trtBandrolSatirlari('8903.21.00.00.00').map(s => s.oran), ['0.02']);
  // Yalnız listedeki alt satır: 3922.10'un tamamı değil
  assert.equal(trtBandrolSatirlari('3922.10.00.00.11').length, 1);
  assert.equal(trtBandrolSatirlari('3922.10.00.00.19').length, 0);
  assert.equal(trtBandrolSatirlari('0302.13.00.00.00').length, 0);
});
