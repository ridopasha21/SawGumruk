import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dampingBul, korunmaBul, dampingSatiri, korunmaSatiri, korunmaDonemi, ulkeUyar } from '../modules/tpsa.js';
import { digerSatirlar } from '../modules/vergi-onlem.js';
import { ulkeBul } from '../modules/mense.js';
import { TGTC_KODLARI } from '../data/tgtc-kodlari.js';

const veri = JSON.parse(readFileSync(new URL('../data/gumruk/tpsa.json', import.meta.url)));
const tarih = '2026-12-19';
const cetvel = TGTC_KODLARI.split('|').flatMap(g => { const [b, s] = g.split(':'); return s.split(',').map(x => b + x); });
const ilk = onek => cetvel.find(c => c.startsWith(onek));

test('veri: kaynak, liste tarihi ve sitedeki ülke adları', () => {
  assert.match(veri.meta.damping.url, /^https:\/\/ticaret\.gov\.tr\/ithalat\//);
  assert.match(veri.meta.korunma.url, /^https:\/\/ticaret\.gov\.tr\/ithalat\//);
  assert.ok(veri.damping.length > 200 && veri.korunma.length >= 10);
  for (const r of [...veri.damping, ...veri.korunma]) {
    assert.ok(r.kodlar.length && r.kodlar.every(k => /^\d{4,12}$/.test(k)), r.dosya);
    if (r.menseAdi) assert.ok(ulkeBul(r.menseAdi), r.menseAdi);
  }
  for (const r of veri.korunma) assert.ok(r.donemler.every(d => d.bas <= d.bit && d.miktar), r.dosya);
});

test('ulusal haneleri sıfır olan kod alt pozisyonun tamamını kapsar; “hariç” kodlar dışarıda', () => {
  const pol = ilk('550320');
  assert.ok(dampingBul(veri, pol).kesin.some(r => r.madde === 'Polyester Elyaf'));
  assert.equal(dampingBul(veri, '7007.21.20.00.21').kesin.length > 0, true);
  assert.equal(dampingBul(veri, '7007.19.80.00.13').kesin.length, 0); // tebliğde hariç
  const iplik = ilk('550952');
  assert.ok(!dampingBul(veri, iplik).kesin.some(r => r.dosya.startsWith('NGS.225')));
  assert.ok(dampingBul(veri, ilk('550810')).kesin.some(r => r.dosya.startsWith('NGS.225')));
});

test('menşe seçilince yalnız o ülke; AB satırı üye ülkelere uyar', () => {
  const pol = ilk('550320');
  const cin = dampingSatiri(veri, pol, tarih, ulkeBul('Çin'));
  assert.equal(cin.durum, 'var');
  assert.ok(cin.liste.every(x => !/Hindistan/.test(x)));
  const abd = dampingSatiri(veri, pol, tarih, ulkeBul('ABD'));
  assert.equal(abd.durum, 'yok');
  assert.match(abd.metin, /ABD menşei için önlem yok/);
  const ab = veri.damping.find(r => r.ab);
  assert.ok(ab);
  assert.equal(ulkeUyar(ab, ulkeBul('Almanya')), true);
  assert.equal(ulkeUyar(ab, ulkeBul('Çin')), false);
  if (ab.abHaric.length) assert.equal(ulkeUyar(ab, ulkeBul(ab.abHaric[0])), false);
});

test('firma bazlı oran açıkça yazılır, tahmin edilmez', () => {
  const s = dampingSatiri(veri, '9021.29.00.00.00', tarih, ulkeBul('Güney Kore'));
  assert.equal(s.durum, 'var');
  assert.ok(s.liste.some(x => /firmaya göre/.test(x)));
});

test('korunma: vergiye esas tarihe göre dönem tutarı; süresi dolan önlem “Bilgi”', () => {
  const pet = korunmaBul(veri, '3907.61.00.00.00').kesin[0];
  assert.match(korunmaDonemi(pet, '2026-12-19').miktar, /120 ABD Doları\/Ton/);
  assert.match(korunmaDonemi(pet, '2027-01-15').miktar, /115 ABD Doları\/Ton/);
  assert.equal(korunmaSatiri(veri, '3907.61.00.00.00', tarih).durum, 'var');
  const cips = korunmaSatiri(veri, '3907.69.00.00.00', tarih);
  assert.equal(cips.durum, 'bilgi'); // 12.12.2026'da bitti, listede uzatma yok
  assert.match(cips.liste[0], /bitişi 12\.12\.2026/);
  // Ülkeye özgü önlem (İran düz cam) başka menşede yok
  const cam = ilk('7005');
  assert.equal(korunmaSatiri(veri, cam, tarih, ulkeBul('İran')).durum, 'var');
  assert.equal(korunmaSatiri(veri, cam, tarih, ulkeBul('Çin')).durum, 'yok');
});

test('cetvelde olmayan kod eşleştirilmez, aynı alt pozisyonda uyarı verir', () => {
  const s = dampingSatiri(veri, ilk('441113'), tarih);
  assert.equal(s.durum, 'bilgi');
  assert.match(s.metin, /2026 cetvelinde yok/);
});

test('ortak listede önlemsiz GTİP “Yok”, önlemli GTİP “Var”', () => {
  const bul = (s, id) => s.find(x => x.id === id);
  const yok = digerSatirlar('0101.21.00.00.00', tarih, { tpsa: veri });
  assert.equal(bul(yok, 'damping').durum, 'yok');
  assert.equal(bul(yok, 'korunma').durum, 'yok');
  const var_ = digerSatirlar('3907.61.00.00.00', tarih, { tpsa: veri });
  assert.equal(bul(var_, 'korunma').durum, 'var');
});
