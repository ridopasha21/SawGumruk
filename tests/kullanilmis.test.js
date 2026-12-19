import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { kullanilmisBul, kullanilmisSatiri } from '../modules/kullanilmis.js';
import { digerSatirlar } from '../modules/vergi-onlem.js';
import { TGTC_KODLARI } from '../data/tgtc-kodlari.js';

const veri = JSON.parse(readFileSync(new URL('../data/gumruk/kullanilmis.json', import.meta.url)));
const cetvel = new Set(TGTC_KODLARI.split('|').flatMap(g => { const [b, s] = g.split(':'); return s.split(',').map(x => b + x); }));

test('Ek-1: 1310 satır; 11507 ile bölünen iki kod ve bir kod dışında hepsi 2026 cetvelinde, her satırda en az bir grup', () => {
  assert.equal(veri.satirlar.length, 1310);
  assert.deepEqual(veri.satirlar.filter(s => !cetvel.has(s[0])).map(s => s[0]).sort(), ['820719100000', '842430900000', '851762009000']);
  for (const s of veri.satirlar) assert.ok(s[2] || s[3] || s[4], s[0]);
});

test('sayfa görüntüsüyle doğrulanan satırlar', () => {
  const v = kullanilmisBul(veri, '8705.10.00.00.19');
  assert.deepEqual([v.grup1, v.kiymet, v.birim, v.yas, v.dipnot], [true, '600.000', 'Adet', '10', ['b']]);
  assert.deepEqual(kullanilmisBul(veri, '8430.61.00.00.11').dipnot, ['b', 'c']);
  const k = kullanilmisBul(veri, '8418.69.00.99.19');
  assert.ok(k.grup1 && k.sivil && k.kiymet === '15');
  assert.equal(kullanilmisBul(veri, '8806.22.10.00.00').dipnot[0], 'ç');
});

test('satır: listede 0970, listede değilse 0962; önlem listesinde yer alır', () => {
  assert.match(kullanilmisSatiri(veri, '843352000012').metin, /0970/);
  const yok = kullanilmisSatiri(veri, '851632000011');
  assert.equal(yok.durum, 'bilgi'); // listede değil ama izin yine gerekir
  assert.match(yok.metin, /0962/);
  assert.equal(digerSatirlar('843352000012', '2026-12-19', { kullanilmis: veri }).find(x => x.id === 'kullanilmis').durum, 'var');
});

test('11507 ile bölünen kod: yeni kodda eski liste satırı notla gösterilir', () => {
  const s = kullanilmisSatiri(veri, '851762009011');
  assert.equal(s.durum, 'var');
  assert.match(s.metin, /8517\.62\.00\.90\.00/);
});
