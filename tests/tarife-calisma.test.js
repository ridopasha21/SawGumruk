import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { kodOku, kodlaAra, pozisyonSorusu, rastgele, dotted, KURAL_OZETI } from '../modules/tarife-calisma.js';

const oku = p => JSON.parse(readFileSync(new URL('../data/tarife/' + p, import.meta.url)));
const genel = oku('genel.json');
const cetvel = '0123456789'.split('').flatMap(d => JSON.parse(readFileSync(new URL('../data/tgtc/' + d + '.json', import.meta.url))));

test('resmî paket: 21 bölüm, genel kurallar ve kaynak bilgisi', () => {
  assert.equal(genel.bolumler.length, 21);
  assert.ok(genel.genelKurallar.length >= 10);
  assert.equal(genel.kaynak.yururluk, '2026-01-01');
  assert.match(genel.kaynak.sha256, /^073bef48/);
  const fasillar = genel.bolumler.flatMap(b => b.fasillar.map(f => f.no));
  assert.ok(fasillar.includes('85') && fasillar.includes('22'));
});

test('fasıl dosyaları: 8516 ve 2203 pozisyonları, notlar', () => {
  const f85 = oku('fasil/85.json'), f22 = oku('fasil/22.json');
  assert.equal(f85.bolum, 'XVI');
  assert.match(f85.tanimlar['8516'], /saç/i);
  assert.ok(f22.tanimlar['2203']);
  assert.ok(f85.notlar.length > 0);
});

test('kodOku: 8516.32.00.00.11 hane hane', () => {
  const satir = cetvel.find(r => r[0] === '851632000011');
  const k = kodOku('8516.32.00.00.11', { genel, fasil: oku('fasil/85.json'), satir });
  assert.equal(k.bolum.no, 'XVI');
  assert.deepEqual(k.duzeyler.map(z => z.hane), ['85', '85.16', '8516.32', '8516.32.00', '8516.32.00.00.11']);
  assert.ok(k.duzeyler[1].metin && k.duzeyler[2].metin);
  assert.ok(k.duzeyler[4].metin);
  assert.throws(() => kodOku('8516', { genel }));
});

test('kodlaAra: noktalı önek ve geçersiz giriş', () => {
  const s = kodlaAra(cetvel, '8516.32', 5);
  assert.ok(s.length > 0 && s.every(x => x.gtip.startsWith('851632')));
  assert.deepEqual(kodlaAra(cetvel, 'saç'), []);
  assert.equal(dotted('8516'), '85.16');
});

test('pozisyonSorusu: aynı tohum aynı soru; doğru cevap eşyanın kendi pozisyonu', () => {
  const rows = cetvel.filter(r => r[0].startsWith('85'));
  const fas = { 85: oku('fasil/85.json') };
  for (const seed of [1, 2, 3, 42]) {
    const a = pozisyonSorusu(rows, fas, rastgele(seed)), b = pozisyonSorusu(rows, fas, rastgele(seed));
    assert.deepEqual(a, b);
    assert.equal(a.secenekler.length, 4);
    assert.equal(new Set(a.secenekler.map(s => s.kod)).size, 4);
    assert.equal(a.secenekler[a.dogru].kod, a.gtip.slice(0, 4));
    assert.ok(a.secenekler.every(s => s.kod.startsWith('85')));
  }
  assert.equal(pozisyonSorusu([], fas, rastgele(1)), null);
});

test('kural özeti 1–6 kuralları kapsar', () => {
  assert.deepEqual(KURAL_OZETI.map(k => k.kural[0]), ['1', '2', '2', '3', '4', '5', '6']);
});
