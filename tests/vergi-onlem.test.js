import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { digerSatirlar, RESMI } from '../modules/vergi-onlem.js';

const kosullu = JSON.parse(readFileSync(new URL('../data/gumruk/kosullu.json', import.meta.url)));
const tarih = '2026-12-18';
const bul = (satirlar, id) => satirlar.find(s => s.id === id);

test('dört vergi dışındaki bütün satırlar her GTİP için durumuyla gelir', () => {
  const s = digerSatirlar('8516.32.00.00.19', tarih, { kosullu });
  assert.deepEqual(s.map(x => x.id), ['emy', 'trt', 'kkdf', 'askiya', 'nihai', 'damping', 'korunma', 'denetim', 'kota', 'kullanilmis']);
  assert.equal(bul(s, 'emy').durum, 'yok');
  assert.equal(bul(s, 'askiya').durum, 'yok');
  // Kaynağı henüz işlenmeyen satırlar sıfır sayılmaz, resmî listeye bağlanır
  for (const id of ['trt', 'damping', 'korunma', 'denetim', 'kota', 'kullanilmis']) {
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
