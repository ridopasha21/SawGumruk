import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { indeks } from '../modules/gtip-ad-arama.js';
import { analiz, kelimeler, uyum, menseUygula } from '../modules/avci.js';
import { TGTC_DEGISIKLIK } from '../data/tgtc-degisiklik.js';

const J = p => JSON.parse(readFileSync(new URL('../' + p, import.meta.url), 'utf8'));
const rows = [...Array(10).keys()].flatMap(i => J('data/tgtc/' + i + '.json'));
const idx = indeks(rows), kodlar = rows.map(r => r[0]).filter(c => /^\d{12}$/.test(c)).sort();
const tembel = klasor => { const d = {}; return new Proxy({}, { get: (_, n) => typeof n === 'string' ? (d[n] ??= (() => { try { return J('data/tarife/' + klasor + '/' + n + '.json'); } catch { return null; } })()) : undefined }); };
const kaynak = { idx, kodlar, agaclar: tembel('agac'), fasillar: tembel('fasil'), genel: J('data/tarife/genel.json'), degisiklik: TGTC_DEGISIKLIK,
  veri: { gozetim: J('data/gumruk/gozetim.json'), tpsa: J('data/gumruk/tpsa.json'), ihtisas: J('data/gumruk/ihtisas.json'), ugd: J('data/gumruk/urun-guvenligi.json') } };
const T = '2026-12-19';
const tumKodlar = new Set(kodlar);

test('kelime kökleri dolgu ve “diğer” kelimelerini atar', () => {
  assert.ok(!kelimeler('diğerleri ve için olanlar').length);
  assert.ok(uyum(kelimeler('saç kurutma'), 'Saç kurutucular').oran === 1);
});

test('parça koduyla beyan edilen komple saç kurutucu: saç kurutucu alternatifleri ve uyuşmazlık', () => {
  const s = analiz({ gtip: '8516.90.00.00.15', tarih: T, ad: 'Elektrikli saç kurutma makinesi', aciklama: 'el tipi saç kurutucu 2000 W', islev: 'saç kurutma', kiymet: 10000 }, kaynak);
  assert.ok(['yuksek', 'orta'].includes(s.risk.duzey));
  assert.ok(s.alternatifler.some(a => a.kod.startsWith('851631') || a.kod.startsWith('851632')), s.alternatifler.map(a => a.kod).join());
  assert.ok(s.sinyaller.some(x => x.tur === 'parca'));
  assert.ok(s.kontroller.length >= 3);
});

test('plastik eşya koduyla beyan edilen paslanmaz çelik vida: 73.18 ve malzeme sinyali', () => {
  const s = analiz({ gtip: '392690979029', tarih: T, ad: 'Paslanmaz çelik vida', malzeme: 'paslanmaz çelik', kiymet: 5000 }, kaynak);
  assert.ok(s.alternatifler[0].kod.startsWith('7318'));
  assert.ok(s.sinyaller.some(x => x.tur === 'malzeme'));
  assert.ok(s.kontroller.some(k => /laboratuvar/.test(k)));
});

test('yanlış pozitif yok: doğru kodla beyan edilen saç kurutucu düşük risk', () => {
  const s = analiz({ gtip: '851631000011', tarih: T, ad: 'Saç kurutucu', aciklama: 'elektrikli el tipi saç kurutucu', islev: 'saç kurutma' }, kaynak);
  assert.notEqual(s.risk.duzey, 'yuksek', s.risk.gerekce.join(' | '));
  assert.ok(!s.sinyaller.some(x => x.tur === 'tanim' && x.agirlik >= 2));
});

test('yalnız GTİP: uyuşmazlık iddiası yok, eksik bilgi yazılır', () => {
  const s = analiz({ gtip: '851632000011', tarih: T }, kaynak);
  assert.notEqual(s.risk.duzey, 'yuksek');
  assert.ok(s.eksikler.some(e => /ticari adı/.test(e)));
  assert.equal(s.sinyaller.length, 0);
});

test('cetvelde olmayan ve kaldırılan kodlar: yetersiz veri, kod üretilmez', () => {
  assert.equal(analiz({ gtip: '999999999999', tarih: T }, kaynak).risk.duzey, 'yetersiz');
  assert.equal(analiz({ gtip: '8516', tarih: T }, kaynak).risk.duzey, 'yetersiz');
  const [eski, yeni] = Object.entries(TGTC_DEGISIKLIK.kaldirilan)[0];
  const s = analiz({ gtip: eski, tarih: T }, kaynak);
  assert.equal(s.risk.duzey, 'yetersiz');
  assert.match(s.risk.gerekce[0], new RegExp(yeni[0].slice(0, 4)));
});

test('alternatif kodların hepsi 2026 cetvelinde var', () => {
  for (const g of [{ gtip: '851690000015', ad: 'saç kurutma makinesi' }, { gtip: '392690979029', ad: 'paslanmaz çelik vida' }, { gtip: '640399930000', ad: 'deri ayakkabı' }])
    for (const a of analiz({ tarih: T, ...g }, kaynak).alternatifler) assert.ok(tumKodlar.has(a.kod), a.kod);
});

test('TL farkı kıymetle tutarlı; kıymet yoksa hesaplanmaz', () => {
  const s = analiz({ gtip: '851690000015', tarih: T, ad: 'saç kurutma makinesi', kiymet: 10000 }, kaynak);
  for (const a of s.alternatifler) if (a.avantaj.vergiFarki !== null) assert.equal(a.tlFark, Math.round(a.avantaj.vergiFarki * 10000) / 100);
  const b = analiz({ gtip: '851690000015', tarih: T, ad: 'saç kurutma makinesi' }, kaynak);
  assert.ok(b.alternatifler.every(a => a.tlFark === null));
  assert.ok(b.eksikler.some(e => /Kıymet yok/.test(e)));
});

test('menşe oranı genel oranın yerine geçer; bilinmeyen oran sıfır sayılmaz', () => {
  const p = { vergi: { GV: 2.7, 'İGV': 30, 'ÖTV': 0, KDV: 20 }, yuk: 0 };
  assert.equal(menseUygula(p, { GV: '0', 'İGV': null }).vergi.GV, 0);
  assert.equal(menseUygula(p, { GV: '0', 'İGV': null }).vergi['İGV'], 30);
  assert.equal(menseUygula({ ...p, vergi: { ...p.vergi, KDV: null } }, { GV: 0 }).yuk, null);
});
