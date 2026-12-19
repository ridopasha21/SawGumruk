import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { menseIgv, menseTablosu, ulkeBul } from '../modules/mense.js';

const gv = JSON.parse(readFileSync(new URL('../data/gumruk/ulkeler.json', import.meta.url)));
const igv = JSON.parse(readFileSync(new URL('../data/gumruk/igv-ulkeler.json', import.meta.url)));

test('İGV ülke sütunları: AB %0, Diğer Ülkeler tablodaki oran, Diğer Ülkeler sütunu mevcut tabloyla aynı', () => {
  assert.equal(menseIgv(igv, gv, '640399930000', ulkeBul('Almanya')).oran, '0');
  assert.equal(menseIgv(igv, gv, '640399930000', ulkeBul('Çin')).oran, '40');
  assert.equal(menseIgv(igv, gv, '851632000011', ulkeBul('Birleşik Arap Emirlikleri')).oran, '19.1');
});

test('dipnotta adı geçen ülkeye dipnot oranı uygulanır (Pakistan)', () => {
  const p = menseIgv(igv, gv, '640399930000', ulkeBul('Pakistan'));
  assert.equal(p.oran, '19.09');
  assert.equal(p.dipnotUygulandi, true);
});

test('İGV ekinde olmayan GTİP: null (İGV yok)', () => {
  assert.equal(menseIgv(igv, gv, '010121000000', ulkeBul('Çin')), null);
});

test('menşe tablosu: aynı oranlar bir satırda, bütün ülkeler bir kez, en düşük önce', () => {
  const t = menseTablosu(gv, igv, '620342310000');
  const hepsi = t.flatMap(s => s.ulkeler);
  assert.equal(new Set(hepsi).size, hepsi.length);
  assert.deepEqual([t[0].gv, t[0].igv], ['0', '0']);
  assert.ok(t.find(s => s.ulkeler.includes('Çin')).igv === '39');
});
