import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { saptirmaRiski, avantaj, kodProfili } from '../modules/saptirma.js';
import { ihtisasBul } from '../modules/ihtisas.js';
import { ulkeBul } from '../modules/mense.js';
import { TGTC_KODLARI } from '../data/tgtc-kodlari.js';

const oku = ad => JSON.parse(readFileSync(new URL('../data/gumruk/' + ad, import.meta.url)));
const veri = { gozetim: oku('gozetim.json'), tpsa: oku('tpsa.json'), ihtisas: oku('ihtisas.json') };
const kodlar = TGTC_KODLARI.split('|').flatMap(g => { const [b, s] = g.split(':'); return s.split(',').map(x => b + x); }).sort();
const tarih = '2026-12-19';

test('ihtisas: yalnız kapsamı Bakanlık metninde açık olan kurallar eşleşir; idareler kaynaktan', () => {
  assert.equal(veri.ihtisas.uygulamalar.length, 28);
  const alkol = ihtisasBul(veri.ihtisas, '220830300000');
  assert.equal(alkol[0].ad, 'Alkollü içkiler');
  assert.ok(alkol[0].idareler.includes('Ambarlı Gümrük Müdürlüğü'));
  assert.equal(ihtisasBul(veri.ihtisas, '961310000000')[0].ad, 'Çakmak');
  assert.equal(ihtisasBul(veri.ihtisas, '090210000000')[0].idareler[0], 'Rize Gümrük Müdürlüğü');
  assert.deepEqual(ihtisasBul(veri.ihtisas, '851632000011'), []);
});

test('avantaj: vergi farkı, gözetimden ve dampingden kaçış; kaydı olmayan vergi karşılaştırılmaz', () => {
  const temel = { vergi: { GV: 10, 'İGV': 20, 'ÖTV': 0, KDV: 20 }, yuk: 50, emy: 0, trt: false, ozelOtv: false, gozetim: ['10 ABD $/kg'], damping: ['Çin %20'], korunma: [], ihtisas: [] };
  const a = avantaj(temel, { ...temel, vergi: { ...temel.vergi, 'İGV': 0 }, yuk: 30, gozetim: [], damping: [] });
  assert.ok(a.maddeler.includes('İGV %20 → %0'));
  assert.ok(a.maddeler.some(m => m.startsWith('Gözetimden kaçar')));
  assert.ok(a.maddeler.some(m => m.startsWith('Damping')));
  assert.ok(a.puan > 20);
  const b = avantaj(temel, { ...temel, vergi: { ...temel.vergi, GV: null }, yuk: null });
  assert.equal(b.vergiFarki, null);
  assert.ok(!b.maddeler.some(m => m.startsWith('GV')));
  // Veri yüklenemediyse (null) kaçış sayılmaz
  assert.ok(!avantaj(temel, { ...temel, gozetim: null }).maddeler.some(m => m.startsWith('Gözetim')));
});

test('8516.32 saç kıvırma: parça koduna saptırma vergi avantajı; ters yönde gözetimden kaçış', () => {
  const r = saptirmaRiski('851632000011', tarih, kodlar, veri, { limit: 8 });
  assert.ok(r.asagi.length && r.asagi.every(x => x.kod.startsWith('8516') && x.kod !== '851632000011'));
  assert.ok(r.asagi.some(x => x.kod.startsWith('851690') && x.maddeler.some(m => /İGV %30 → /.test(m))));
  assert.ok(r.yukari.some(x => x.maddeler.some(m => m.startsWith('Gözetimden kaçar'))));
  for (let i = 1; i < r.asagi.length; i++) assert.ok(r.asagi[i - 1].puan >= r.asagi[i].puan);
});

test('menşe seçilince damping o ülkeye göre süzülür', () => {
  const kod = kodlar.find(c => c.startsWith('550320'));
  const cin = kodProfili(kod, tarih, veri, ulkeBul('Çin')), abd = kodProfili(kod, tarih, veri, ulkeBul('ABD'));
  assert.ok(cin.damping.length > 0);
  assert.deepEqual(abd.damping, []);
  const r = saptirmaRiski(kod, tarih, kodlar, veri, { ulke: ulkeBul('Çin'), limit: 3 });
  assert.ok(r.asagi[0].maddeler.some(m => m.startsWith('Damping')));
});
