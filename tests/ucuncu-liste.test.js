import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ucuncuListeBul, ucuncuListeMetni, maktuTabani } from '../modules/ucuncu-liste.js';
import { vergiOzeti } from '../modules/gtip-karti.js';

const bir = (g, t = '2026-12-19') => ucuncuListeBul(g, t);

test('alkol: en özel satır, birim Kanunun 12/2 maddesine göre', () => {
  assert.equal(bir('220890480011')[0].asgari, '1980.3822');          // rakı
  assert.equal(bir('220890480019')[0].asgari, '2227.9277');          // 2208.90 diğerleri
  assert.equal(bir('220830300000')[0].birim, 'saf-litre');           // viski
  assert.equal(bir('220421000000')[0].birim, 'litre');               // şarap
  assert.equal(bir('220510900012')[0].birim, 'saf-litre');           // %22+ vermut
});

test('bira: 13.12.2026 öncesi Temmuz tutarı, sonrası 12129 sayılı Karar', () => {
  assert.equal(bir('220300090000', '2026-10-01')[0].asgari, '14.4937');
  assert.equal(bir('220300090000', '2026-12-13')[0].asgari, '17.8270');
  assert.equal(bir('220300090000', '2026-07-02').length, 0);
});

test('hariç kodlar ve kontrol aralığı dışı: kayıt yok (tahmin yok)', () => {
  for (const g of ['220430100000', '220890910000', '240391000000', '240399900000']) assert.deepEqual(bir(g), []);
  assert.deepEqual(bir('220830300000', '2027-01-04'), []);
});

test('tütün: maktu tabanı; 2402.90 iki satır', () => {
  const nargile = bir('240311000000')[0];
  assert.equal(nargile.oran, '0');
  assert.equal(maktuTabani(nargile), 50);
  assert.equal(bir('240290000000').length, 2);
  assert.equal(maktuTabani(bir('240290000000').find(x => x.secim === 'sigara')), 20);
  assert.match(ucuncuListeMetni(bir('481310008000')[0]), /0,3321 TL\/adet$/);
});

test('GTİP kartı: III sayılı liste tutarı ÖTV satırında', () => {
  const o = vergiOzeti('220890480011', '2026-12-19')['ÖTV'];
  assert.equal(o.durum, 'ozel');
  assert.match(o.metin, /1\.980,3822 TL\/saf alkol litresi/);
});
