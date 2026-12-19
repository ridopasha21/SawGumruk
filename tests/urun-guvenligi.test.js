import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ugdBul, ugdSatiri, ugdOzeti } from '../modules/urun-guvenligi.js';
import { digerSatirlar } from '../modules/vergi-onlem.js';

const veri = JSON.parse(readFileSync(new URL('../data/gumruk/urun-guvenligi.json', import.meta.url)));

test('veri: 23 tebliğin işlenebilenleri ve doğrulanmayanlar', () => {
  assert.equal(veri.tebligler.length + veri.dogrulanmadi.length >= 23, true);
  assert.ok(veri.dogrulanmadi.some(x => x.no === '2026/13'));
  for (const t of veri.tebligler) for (const e of t.ekler) for (const [kod] of e.satirlar) assert.match(kod, /^\d{4,12}$/);
});

test('CE tebliği: elektrikli ısıtıcı kesin eşleşir', () => {
  const s = ugdSatiri(veri, '8516.32.00.00.11');
  assert.equal(s.durum, 'var');
  assert.ok(s.liste.some(x => x.includes('2026/9')));
});

test('alkol: dökme ithal yasak, perakende bildirim; tanım koşulu yazılır', () => {
  const s = ugdSatiri(veri, '2208.30.30.00.00');
  assert.ok(s.liste.some(x => x.includes('bildirime tabi') && x.includes('perakende')));
  assert.ok(s.liste.some(x => x.includes('ithali yasak') && x.includes('dökme')));
  assert.equal(ugdOzeti(veri, '220830300000').yasak.length, 1);
});

test('11507 sayılı Kararla gelen kod artık kesin eşleşir; kaldırılan eski kod için tahmin yapılmaz', () => {
  assert.ok(ugdBul(veri, '950300100011').kesin.some(x => x.teblig.no === '2026/10'));
  // eski kod (9503.00.10.11.00) cetvelden kalktı; tebliğde aynı alt pozisyondan kod var, kesin sayılmaz
  const { kesin, olasi } = ugdBul(veri, '950300101100');
  assert.equal(kesin.length, 0);
  assert.ok(olasi.length === 0 || olasi.every(x => x.kod.startsWith('95030010')));
});

test('taşıt maddesi: 87.03 kapsamda, 8703.10.11 hariç', () => {
  assert.equal(ugdSatiri(veri, '870323190000').durum, 'var');
  assert.equal(ugdBul(veri, '870310110000').kesin.filter(x => x.teblig.no === '2026/31').length, 0);
});

test('eşleşme yoksa yok ve doğrulanmayan tebliğler yazılır; veri yoksa işlenmedi', () => {
  const yok = ugdSatiri(veri, '9999.99.99.99.99');
  assert.equal(yok.durum, 'yok');
  assert.doesNotMatch(yok.metin, /2026\/13|eşleştirilmedi/);
  const d = digerSatirlar('851632000011', '2026-12-19').find(x => x.id === 'denetim');
  assert.equal(d.durum, 'islenmedi');
  assert.equal(digerSatirlar('851632000011', '2026-12-19', { ugd: veri }).find(x => x.id === 'denetim').durum, 'var');
});

test('helal (2026/35): Resmî Gazete ekindeki 34 GTİP', () => {
  const h = veri.tebligler.find(t => t.no === '2026/35');
  assert.equal(h.ekler[0].satirlar.length, 34);
  assert.ok(ugdSatiri(veri, '1806.31.00.00.00').liste.some(x => x.includes('2026/35')));
  assert.ok(!veri.dogrulanmadi.some(x => x.no === '2026/35'));
});

test('ticari kalite (2026/21): Resmî Gazete eklerindeki 168 GTİP, hepsi 2026 cetvelinde', () => {
  const t = veri.tebligler.find(x => x.no === '2026/21');
  assert.deepEqual(t.ekler.map(e => e.ek), ['Ek-1/A', 'Ek-1/B', 'Ek-1/C', 'Ek-1/D', 'Ek-2']);
  assert.equal(t.ekler.reduce((n, e) => n + e.satirlar.length, 0), 168);
  for (const g of ['1509.20.00.00.11', '0805.10.22.00.00', '0709.99.90.00.11', '1515.60.99.00.00', '2005.70.00.00.29', '0407.21.00.00.00'])
    assert.ok(ugdBul(veri, g).kesin.some(x => x.teblig.no === '2026/21'), g);
  assert.ok(!ugdBul(veri, '0709.99.90.00.14').kesin.some(x => x.teblig.no === '2026/21'));
  assert.ok(!veri.dogrulanmadi.some(x => x.no === '2026/21'));
});
