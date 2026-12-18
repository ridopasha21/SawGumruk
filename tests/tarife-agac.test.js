import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { agacYolu } from '../modules/gtip-karti.js';
import { TGTC_KODLARI } from '../data/tgtc-kodlari.js';

const dizin = new URL('../data/tarife/agac/', import.meta.url);
const oku = no => JSON.parse(readFileSync(new URL(no + '.json', dizin)));

test('ağaçtaki 12 haneli kodlar cetvel diziniyle birebir aynı', () => {
  const cetvel = TGTC_KODLARI.split('|').flatMap(g => { const [b, s] = g.split(':'); return s.split(',').map(x => b + x); }).sort();
  const agac = readdirSync(dizin).flatMap(f => JSON.parse(readFileSync(new URL(f, dizin))).satirlar.filter(r => r[0].length === 12).map(r => r[0])).sort();
  assert.deepEqual(agac, cetvel);
});

test('her fasıl pozisyon düzeyinde (tire 0) başlar; tire bir adımda en çok bir artar; tire 0 yalnız kodlu satırda', () => {
  for (const f of readdirSync(dizin)) {
    const s = JSON.parse(readFileSync(new URL(f, dizin))).satirlar;
    assert.equal(s[0][1], 0, f);
    for (let i = 0; i < s.length; i++) {
      if (s[i][0].length === 4) assert.equal(s[i][1], 0, f + ' ' + s[i][0]);
      if (s[i][1] === 0) assert.ok(s[i][0], f + ' ' + i);
      if (i) assert.ok(s[i][1] <= s[i - 1][1] + 1, f + ' ' + i + ' ' + s[i]);
    }
  }
});

test('pozisyon satırı yazılmamış pozisyonlar ve tanım içi maddeler', () => {
  const s05 = oku('05').satirlar;
  assert.deepEqual(s05[0].slice(0, 2), ['050100000000', 0]);
  assert.match(s05[0][2], /insan saçı döküntüleri$/);
  assert.deepEqual(oku('11').satirlar[0].slice(0, 2), ['110100', 0]);
  const s28 = oku('28').satirlar;
  assert.ok(!s28.some(r => /^1,3 mikrometreden/.test(r[2])));
  assert.ok(s28.some(r => /1,3 mikrometreden/.test(r[2])));
});

test('seçili kodun yolu: pozisyondan koda kadar üst satırlar', () => {
  const s = oku('85').satirlar, i = s.findIndex(r => r[0] === '851629990012');
  const yol = [...agacYolu(s, i)].sort((a, b) => a - b).map(j => s[j]);
  assert.deepEqual(yol.map(r => r[1]), [0, 1, 2, 3, 4, 5]);
  assert.equal(yol[0][0], '8516');
  assert.equal(yol[2][0], '851629');
  assert.equal(yol[4][2], 'Diğerleri');
  assert.equal(yol[5][2], 'Kanal tipi ısıtıcı');
});
