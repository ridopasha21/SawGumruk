import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { kontenjanBul, kontenjanSatiri, vergiMetni } from '../modules/kontenjan.js';
import { digerSatirlar } from '../modules/vergi-onlem.js';
import { ulkeBul } from '../modules/mense.js';
import { TGTC_KODLARI } from '../data/tgtc-kodlari.js';

const veri = JSON.parse(readFileSync(new URL('../data/gumruk/kontenjan.json', import.meta.url)));
const cetvel = TGTC_KODLARI.split('|').flatMap(g => { const [b, s] = g.split(':'); return s.split(',').map(x => b + x); });

test('veri: 27 karar, her satırda kod, karar künyesi ve sitedeki ülke adları', () => {
  assert.equal(veri.kararlar.length, 27);
  for (const k of veri.kararlar) {
    assert.ok(k.satirlar.length, k.ad);
    for (const u of k.ulkeler) if (u !== '@AB' && u !== 'Maldivler') assert.ok(ulkeBul(u), u);
    for (const r of k.satirlar) assert.ok(r.kodlar.every(c => /^\d{2,12}$/.test(c)), r.gtipMetni);
  }
  // Kaynaktaki tek yazım hatası (“007.99.35.00.00”) dışında bütün kodların 2026 cetvelinde karşılığı var
  const yok = veri.kararlar.flatMap(k => k.satirlar.flatMap(r => r.kodlar.filter(c => !cetvel.some(x => x.startsWith(c)))));
  assert.deepEqual(yok, ['079935']);
});

test('menşe süzmesi, dipnot ve başlıktaki miktar birimi', () => {
  const iran = kontenjanBul(veri, '060311000000', ulkeBul('İran'));
  assert.equal(iran.length, 1);
  assert.equal(iran[0].miktar, '50 ton');
  assert.match(vergiMetni(iran[0]), /^dipnot \(i\): .*%50/);
  assert.ok(kontenjanBul(veri, '060311000000', ulkeBul('Almanya')).some(r => r.karar.ulkeler.includes('@AB')));
  assert.equal(kontenjanSatiri(veri, '060311000000', ulkeBul('ABD')).durum, 'yok');
});

test('“0407.00” gibi eski yazım pozisyonun tamamını kapsar; “hariç” kodlar dışarıda; fasıl kapsamı', () => {
  assert.ok(kontenjanBul(veri, cetvel.find(c => c.startsWith('040711')), ulkeBul('Arnavutluk')).length);
  const ab = veri.kararlar.find(k => k.no === 2), canli = ab.satirlar[0];
  assert.ok(canli.kodlar.includes('0102') && canli.haric.includes('01022929'));
  assert.ok(!kontenjanBul(veri, '010229290000', ulkeBul('Almanya')).some(r => r.gtipMetni.startsWith('01.02(')));
  const gurcu = veri.kararlar.find(k => k.no === 11).satirlar.find(r => /^Fasıl 7/.test(r.gtipMetni));
  assert.ok(gurcu.kodlar.includes('07'));
});

test('ortak listede kontenjan satırı: kayıt yoksa “Bilgi” (sanayi kontenjanları işlenmedi), varsa “Var”', () => {
  const bul = (s, id) => s.find(x => x.id === id);
  assert.equal(bul(digerSatirlar('8516.32.00.00.11', '2026-12-19', { kontenjan: veri }), 'kota').durum, 'bilgi');
  assert.equal(bul(digerSatirlar('0603.11.00.00.00', '2026-12-19', { kontenjan: veri }), 'kota').durum, 'var');
});
