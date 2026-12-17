import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gozetimBul, esikMetni, kuralCumlesi, esikKarsilastir, kiymetOku, sayiTr, yururlukDurumu, eskiMi, kaynakSatiri } from '../modules/gozetim.js';
import { TGTC_KODLARI } from '../data/tgtc-kodlari.js';

const veri = JSON.parse(readFileSync(new URL('../data/gumruk/gozetim.json', import.meta.url)));
const bul = g => gozetimBul(veri, g);

test('veri: kaynak, kontrol tarihi ve alanlar', () => {
  assert.match(veri.meta.kaynak, /Mevzuat Bilgi Sistemi/);
  assert.equal(veri.meta.kontrol, '2026-12-17');
  assert.ok(veri.meta.tebligSayisi >= 190 && veri.kurallar.length > 1000);
  // her kuralın tebliği var; kıymet eşikli kuralların değeri ve birimi boş değil
  for (const k of veri.kurallar) {
    const t = veri.tebligler[k[1]];
    assert.ok(t, k[1]);
    if (t.tur === 'kiymet') assert.ok(k[2] && k[3], k.join(' '));
    else assert.equal(k[2], null);
  }
  // yürürlükten kaldırılmış tebliğler alınmaz (2015/1 → 2019/9 ile kaldırıldı)
  assert.equal(veri.tebligler['2015/1'], undefined);
  assert.ok(veri.tebligler['2019/9'].kaldirdigi.includes('2015/1'));
});

test('kıymet eşikli: rot başı 10 ABD $/kg brüt, 2026/45, yürürlük 10.08.2026', () => {
  const { kesin } = bul('8708.99.93.99.17');
  assert.equal(kesin.length, 1);
  const k = kesin[0];
  assert.equal(k.teblig, '2026/45');
  assert.equal(esikMetni(k), '10 ABD $/kg (brüt ağırlık)');
  assert.equal(kuralCumlesi(k), 'Beyan edilen birim gümrük kıymeti 10 ABD $/kg (brüt ağırlık) altındaysa gözetim belgesi gerekir.');
  assert.equal(k.tb.yururluk, '2026-08-10');
  assert.match(kaynakSatiri(k), /RG 11\.07\.2026\/33307 · yürürlük 10\.08\.2026/);
  assert.match(yururlukDurumu(k, '2026-07-20'), /henüz uygulanmaz/);
  assert.equal(yururlukDurumu(k, '2026-12-17'), '');
  assert.equal(eskiMi(k), false);
});

test('pozisyon kuralı ve hariç tutulan alt satırlar: 73.06 borular', () => {
  const genel = bul('7306.90.00.00.00').kesin;
  assert.deepEqual(genel.map(k => [k.teblig, k.deger, k.birim]), [['2026/32', '900', 'ton-brut']]);
  const ozel = bul('7306.30.12.90.00').kesin;
  assert.deepEqual(ozel.map(k => [k.teblig, k.deger]), [['2026/32', '1800']], 'hariç tutulan kod kendi satırını alır, 900 değil');
  assert.equal(sayiTr(ozel[0].deger), '1.800');
});

test('aynı kodda koşula bağlı birden çok eşik: ATV motor gücü', () => {
  const k = bul('8703.21.10.90.19').kesin;
  assert.equal(k.length, 5);
  assert.deepEqual(k.map(x => x.deger), ['5078', '12000', '25000', '35000', '44890']);
  assert.ok(k.every(x => x.birim === 'adet' && /ATV/.test(x.kosul)));
});

test('en özel satır seçilir: 95.05 genel, 9505.10.90.00.00 kendi eşiği', () => {
  assert.deepEqual(bul('9505.10.90.00.00').kesin.map(k => k.deger), ['50000']);
  const g = bul('9505.90.00.00.00').kesin;
  assert.deepEqual(g.map(k => [k.teblig, k.deger]), [['2019/6', '30000']]);
});

test('kayda alma: tekstil fasılları (2020/9) ve tarım listesi kayıt merkeziyle (2022/1)', () => {
  const t = bul('6109.10.00.00.00').kesin;
  assert.equal(t.length, 1);
  assert.equal(t[0].teblig, '2020/9');
  assert.equal(t[0].tur, 'kayit');
  assert.match(t[0].tb.muafiyet, /brüt 25 kg veya daha az/);
  assert.match(kuralCumlesi(t[0]), /Kayıt Belgesi/);
  const b = bul('0302.13.00.00.00').kesin;
  assert.equal(b[0].teblig, '2022/1');
  assert.match(b[0].merkez, /Akdeniz İhracatçı Birlikleri/);
  assert.equal(b[0].tb.sonDegisiklik, '2026-10-09');
  // pirinç 9/10/2026 değişikliğiyle eklendi; kayıt merkezi Ege
  const p = bul('1006.30.27.00.00').kesin;
  assert.ok(p.some(k => k.teblig === '2022/1' && /Ege/.test(k.merkez)));
});

test('kıymet eşiği olmayan gözetim belgesi: kazein (2021/4)', () => {
  const k = bul('3501.90.90.00.11').kesin;
  assert.equal(k[0].tur, 'belge');
  assert.equal(esikKarsilastir(k[0], '5'), null);
  assert.match(k[0].tb.not, /Tarım ve Orman Bakanlığı/);
});

test('CIF eşikli eski tebliğ ve muafiyet: yumurta viyolü (2006/21)', () => {
  const k = bul('4823.70.10.00.00').kesin;
  assert.equal(k[0].teblig, '2006/21');
  assert.equal(k[0].kiymet, 'CIF');
  assert.equal(esikMetni(k[0]), '1.100 ABD $/ton (brüt ağırlık)');
  assert.ok(eskiMi(k[0]));
  assert.match(k[0].tb.muafiyet, /20 kilogramdan daha az/);
});

test('gözetim olmayan kod ve kodu değişmiş satır uyarısı', () => {
  assert.deepEqual(bul('0101.21.00.00.00'), { kesin: [], olasi: [] });
  // 2019/6 oyuncak satırları 2026 cetvelinde yok: kesin eşleşme yapılmaz, yalnız uyarı verilir
  const o = bul('9503.00.10.11.00');
  assert.equal(o.kesin.length, 0);
  assert.ok(o.olasi.length > 0 && o.olasi.every(k => k.tgtcDisi && k.teblig === '2019/6'));
});

test('TGTC dışı işaretli kodlar gerçekten 2026 cetvelinde yok, diğerleri var', () => {
  const kodlar = new Set(TGTC_KODLARI.split('|').flatMap(g => { const [b, s] = g.split(':'); return s.split(',').map(x => b + x); }));
  for (const k of veri.kurallar) {
    const var_ = k[0].length === 12 ? kodlar.has(k[0]) : [...kodlar].some(c => c.startsWith(k[0]));
    assert.equal(!var_, Boolean(k[6]), k[0]);
  }
});

test('eşik karşılaştırması: eşiğin altı gözetime girer, eşit ve üstü girmez; Türkçe sayı yazımı', () => {
  const k = { deger: '1800' };
  assert.equal(esikKarsilastir(k, '1.799'), 'alti');
  assert.equal(esikKarsilastir(k, '1.800'), 'ustu');
  assert.equal(esikKarsilastir(k, '1800,5'), 'ustu');
  assert.equal(esikKarsilastir({ deger: '2.5' }, '2,49'), 'alti');
  assert.equal(esikKarsilastir({ deger: '2.5' }, '2.5'), 'ustu');
  assert.equal(esikKarsilastir(k, 'abc'), null);
  assert.equal(kiymetOku('1.234.567,8'), 1234567.8);
  assert.equal(kiymetOku('0,35'), 0.35);
});
