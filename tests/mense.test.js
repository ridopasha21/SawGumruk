import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ULKELER, ulkeBul, menseOrani, kosulluUyarilar, satirCoz, haricCoz, gtsHaricGruplar } from '../modules/mense.js';
import { tabloOrani } from '../modules/gumruk-tablosu.js';
import { calculateItem } from '../kemt/calculate.js';

const veri = JSON.parse(readFileSync(new URL('../data/gumruk/ulkeler.json', import.meta.url)));
const kosullu = JSON.parse(readFileSync(new URL('../data/gumruk/kosullu.json', import.meta.url)));
const u = ad => ulkeBul(ad);

test('ülke listesi: her ülke Diğer Ülkeler grubunu da taşır; AB 27 üye', () => {
  assert.ok(ULKELER.every(x => x.gruplar.includes('DÜ')));
  assert.equal(ULKELER.filter(x => x.gruplar.includes('AB')).length, 27);
  assert.deepEqual(u('Malezya').gruplar, ['DÜ', 'MLZ', 'S1', 'TPS-OIC', 'D-8']);
  assert.equal(new Set(ULKELER.map(x => x.ad)).size, ULKELER.length);
});

test('sanayi ürünü: AB menşeinde 1. sütun, Çin’de Diğer Ülkeler, BAE kendi sütunu', () => {
  const air = '851632000011';
  assert.equal(satirCoz(veri, air).sutunlar.length, 7);
  const ab = menseOrani(veri, air, u('Almanya'));
  assert.equal(ab.GV.oran, '0'); assert.equal(ab.GV.digerUlkeler, '2.7'); assert.equal(ab.GV.tercihli, true);
  const cin = menseOrani(veri, air, u('Çin'));
  assert.equal(cin.GV.oran, '2.7'); assert.equal(cin.GV.tercihli, false);
  assert.equal(menseOrani(veri, air, u('Birleşik Arap Emirlikleri')).GV.oran, '1.7182');
  assert.equal(menseOrani(veri, air, u('Katar')).GV.oran, '2.7');
});

test('balıkçılık (IV sayılı liste): ülkeye göre GV ve Ek Mali Yükümlülük', () => {
  const alabalik = '030111000000';
  const ab = menseOrani(veri, alabalik, u('Almanya'));
  assert.deepEqual([ab.GV.oran, ab.EMY.oran], ['30', '25']);
  const efta = menseOrani(veri, alabalik, u('Norveç'));
  assert.deepEqual([efta.GV.oran, efta.EMY.oran], ['0', '0']);
  const du = menseOrani(veri, alabalik, u('Çin'));
  assert.deepEqual([du.GV.oran, du.EMY.oran], ['30', '35']);
  const r = tabloOrani('GV', alabalik, '2026-12-17');
  assert.equal(r.percent, '30'); assert.equal(r.emy, '35'); assert.match(r.authority, /Ek Mali Yükümlülük %35/);
});

test('GTS hariç sektörü olan ülke işaretlenir; tarımda sütunu olmayan STA ülkesi uyarılır', () => {
  const sayi = v => v !== null && v !== undefined;
  const kod = Object.keys(veri.satirlar).find(g => {
    const c = satirCoz(veri, g), e = c.sutunlar.find(s => s.gruplar[0] === 'EAGÜ'), d = c.sutunlar.find(s => s.gruplar[0] === 'DÜ');
    return e && d && sayi(e.oran) && sayi(d.oran) && Number(e.oran) < Number(d.oran) && !c.sutunlar.some(s => ['TPS-OIC', 'D-8'].includes(s.gruplar[0]) && sayi(s.oran) && Number(s.oran) <= Number(e.oran));
  });
  assert.ok(kod, 'EAGÜ indirimi olan kod bulunmalı');
  // Sektör listesi yoksa (eski veri) yalnız uyarı verilir ve GV otomatik dolmaz
  const eski = { ...veri, gtsSektor: undefined };
  const hk = Object.keys(veri.satirlar).find(g => /^6[123]/.test(g) && satirCoz(veri, g).sutunlar.some(s => s.gruplar[0] === 'EAGÜ' && sayi(s.oran)));
  assert.match(menseOrani(eski, hk, u('Bangladeş')).gtsHaric ?? '', /S-11/);
  assert.equal(menseOrani(veri, kod, u('Uganda')).gtsHaric, null);
  assert.equal(menseOrani(veri, '010129100000', u('Tunus')).tarimdaSutunYok, true);
});

test('V, VI, VII sayılı listeler yalnız uyarı üretir', () => {
  const uy = kosulluUyarilar(kosullu, '251990100000');
  assert.ok(uy.length >= 1);
  assert.equal(uy[0].liste, 'V sayılı Liste');
  assert.deepEqual(kosulluUyarilar(kosullu, '8516'), []);
});

test('KEMT: seçilen menşenin GV oranı hesapta kullanılır; başka GTİP’e ait kural yok sayılır', () => {
  const row = { gtip: '8516.32.00.00.11', description: 'test', quantity: '1', unit: 'adet' };
  const base = { taxDate: '2026-12-17', cif: '1000', useTariff: true, standardImport: false, taxes: { trt: { amount: '0' }, culture: { amount: '0' } } };
  const m = menseOrani(veri, '851632000011', u('Almanya'));
  const kural = { kind: 'GV', gtip: '8516.32.00.00.11', percent: m.GV.oran, start: veri.meta.baslangic, checkedThrough: veri.meta.bitis, authority: 'test', source: veri.meta.url };
  assert.equal(calculateItem(row, base, 'İthalat').fields.gv, '27,00');
  assert.equal(calculateItem(row, { ...base, gvMense: kural }, 'İthalat').fields.gv, '0,00');
  assert.equal(calculateItem(row, { ...base, gvMense: { ...kural, gtip: '8516.31.00.00.11' } }, 'İthalat').fields.gv, '27,00');
});

test('GTS hariç sektör EK-2/EK-4 listeleriyle çözülür: sektördeki eşyada o grubun indirimi düşer', () => {
  assert.deepEqual(haricCoz('S-8b (yalnız 42. fasıl), S-11b, S-12a'), [{ sektor: 'S-8b', yalniz: ['42'] }, { sektor: 'S-11b', yalniz: null }, { sektor: 'S-12a', yalniz: null }]);
  assert.deepEqual(haricCoz('S-11a (yalnız 5509.21, 5509.22, 5509.51)'), [{ sektor: 'S-11a', yalniz: ['550921', '550922', '550951'] }]);
  assert.deepEqual(veri.gtsSektor['EAGÜ']['S-11b'], ['61', '62', '63']);
  const sayi = v => v !== null && v !== undefined;
  const eaguIndirim = g => { const c = satirCoz(veri, g), e = c.sutunlar.find(s => s.gruplar[0] === 'EAGÜ'), d = c.sutunlar.find(s => s.gruplar[0] === 'DÜ');
    return e && d && sayi(e.oran) && sayi(d.oran) && Number(e.oran) < Number(d.oran) ? e.oran : null; };
  // Giyim (61. fasıl): Bangladeş için S-11b hariç → EAGÜ indirimi uygulanmaz
  const giyim = Object.keys(veri.satirlar).find(g => g.startsWith('61') && eaguIndirim(g));
  assert.ok(giyim, '61. fasılda EAGÜ indirimi olan kod bulunmalı');
  const m = menseOrani(veri, giyim, u('Bangladeş'));
  assert.equal(m.gtsHaric, null);
  assert.deepEqual(m.gtsDisi, [{ grup: 'EAGÜ', sektorler: ['S-11b'] }]);
  assert.ok(!m.GV.gruplar.includes('EAGÜ'));
  // Aynı kodda hariç sektörü olmayan EAGÜ ülkesi (Uganda) indirimi alır
  const ug = menseOrani(veri, giyim, u('Uganda'));
  assert.ok(ug.GV.gruplar.includes('EAGÜ') && ug.gtsDisi === null);
  // Sektör dışındaki eşyada Bangladeş de EAGÜ indirimini alır, uyarı yok
  const disari = Object.keys(veri.satirlar).find(g => !/^(5\d|6[0-4])/.test(g) && eaguIndirim(g) &&
    !satirCoz(veri, g).sutunlar.some(s => ['TPS-OIC', 'D-8'].includes(s.gruplar[0]) && sayi(s.oran) && Number(s.oran) <= Number(eaguIndirim(g))));
  const b = menseOrani(veri, disari, u('Bangladeş'));
  assert.ok(b.GV.gruplar.includes('EAGÜ') && b.gtsHaric === null && b.gtsDisi === null);
  // "yalnız" kısıtı: Etiyopya'da S-11a yalnız 5209.42
  assert.deepEqual(gtsHaricGruplar(veri, '520942000000', u('Etiyopya')), [{ grup: 'EAGÜ', sektorler: ['S-11a'] }]);
  assert.deepEqual(gtsHaricGruplar(veri, '520941000000', u('Etiyopya')), []);
});
