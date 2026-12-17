import test from 'node:test';
import assert from 'node:assert/strict';
import { komsular, vergiOzeti, oranImzasi, takipFarki, guncellik, noktali } from '../modules/gtip-karti.js';

const date = '2026-12-17';

test('komşu kodlar sıralı listeden gelir', () => {
  const kodlar = ['851631000019', '851632000011', '851632000012'];
  assert.deepEqual(komsular(kodlar, '8516.32.00.00.11'), { onceki: '851631000019', sonraki: '851632000012' });
  assert.deepEqual(komsular(kodlar, '851632000012'), { onceki: '851632000011', sonraki: null });
  assert.deepEqual(komsular(kodlar, '999999999999'), { onceki: null, sonraki: null });
  assert.equal(noktali('851632000011'), '8516.32.00.00.11');
});

test('vergi özeti: kesin oran, uygulanmaz, seçim ve kayıt yok ayrımı', () => {
  const air = vergiOzeti('851632000011', date);
  assert.deepEqual(['GV', 'İGV', 'ÖTV', 'KDV'].map(t => air[t].durum), ['oran', 'oran', 'oran', 'oran']);
  assert.equal(air.ÖTV.metin, '%6,7');
  assert.match(air.KDV.dayanak, /2007\/13033/);
  const tansiyon = vergiOzeti('901819100000', date);
  assert.equal(tansiyon.ÖTV.durum, 'uygulanmaz');
  assert.equal(tansiyon.KDV.durum, 'secim');
  assert.deepEqual(tansiyon.KDV.secenekler.map(s => s.percent), ['10', '20']);
  const tel = vergiOzeti('851713000019', date);
  assert.equal(tel.ÖTV.durum, 'ozel');
  const sonra = vergiOzeti('851632000011', '2027-01-01');
  assert.equal(sonra.GV.durum, 'yok');
  assert.match(sonra.GV.aciklama, /Sıfır sayılmaz/);
  assert.equal(vergiOzeti('8516', date), null);
});

test('takip: oran imzası ve değişiklik listesi', () => {
  const once = oranImzasi(vergiOzeti('851632000011', date));
  assert.deepEqual(once, { GV: '%2,7', İGV: '%30', ÖTV: '%6,7', KDV: '%20' });
  assert.deepEqual(takipFarki(once, once), []);
  assert.deepEqual(takipFarki(once, { ...once, ÖTV: '%20' }), [{ tur: 'ÖTV', eski: '%6,7', yeni: '%20' }]);
});

test('güncellik satırları resmî kaynak tarihlerini taşır', () => {
  const g = guncellik({ karar: '10781 sayılı Karar', rg: '30.12.2025 / 33123', yururluk: '2026-01-01', url: 'https://ticaret.gov.tr/x' });
  assert.deepEqual(g.map(x => x.ad), ['Tarife cetveli', 'GV', 'İGV', 'KDV', 'ÖTV', 'Kontrol']);
  assert.match(g.find(x => x.ad === 'ÖTV').metin, /IV: 24\.10\.2025/);
  assert.match(g.find(x => x.ad === 'GV').metin, /27\.08\.2026/);
});
