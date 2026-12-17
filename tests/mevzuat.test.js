import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BELGELER, DEGISIKLIKLER, RESMI_ALANLAR} from '../data/mevzuat.js';
import {REHBERLER} from '../data/rehberler.js';
import {ara, eskimis, fold, gunFarki, parca} from '../modules/mevzuat-search.js';

const isDate = d => /^\d{4}-\d{2}-\d{2}$/.test(d) && new Date(d + 'T00:00:00Z').toISOString().startsWith(d);
const official = u => { const x = new URL(u); return x.protocol === 'https:' && RESMI_ALANLAR.includes(x.hostname); };

test('her belge resmî alan adına bağlanır; künye yalnız biçimi doğruysa dolu, kontrol tarihi geçerli',()=>{
  const ids = new Set();
  for (const b of BELGELER) {
    assert.ok(!ids.has(b.id), 'tekrarlı kimlik ' + b.id); ids.add(b.id);
    for (const u of [b.url, b.fihrist, b.ilkYayim, ...(b.maddeler ?? []).map(m => m.url)].filter(Boolean)) assert.ok(official(u), b.id + ': ' + u);
    assert.ok(isDate(b.kontrol), b.id + ' kontrol');
    for (const d of [b.kabul, b.yururluk, b.rg?.tarih].filter(Boolean)) assert.ok(isDate(d), b.id + ' tarih ' + d);
    if (b.rg) assert.ok(b.rg.sayi === null || /^\d+$/.test(b.rg.sayi));
  }
});

test('3065 m.21 bağlantısı özelge sayfasına değil kanun sayfasına gider',()=>{
  const kdv = BELGELER.find(b => b.id === '3065');
  assert.ok(kdv.maddeler.every(m => !m.url.includes('/ozelge/')));
});

test('rehber adımlarının her biri var olan bir resmî dayanağa bağlıdır; değişiklik kaydı geçerli',()=>{
  const byId = new Map(BELGELER.map(b => [b.id, b]));
  for (const r of REHBERLER) {
    assert.ok(isDate(r.kontrol));
    for (const a of r.adimlar) {
      assert.ok(a.dayanak.length > 0, r.id + ': dayanaksız adım');
      for (const d of a.dayanak) {
        const b = byId.get(d.belge);
        assert.ok(b, r.id + ': bilinmeyen belge ' + d.belge);
        if (d.madde) assert.ok(b.maddeler?.some(m => m.no === d.madde), r.id + ': ' + d.belge + ' m.' + d.madde + ' dizinde yok');
      }
    }
  }
  for (const c of DEGISIKLIKLER) { assert.ok(isDate(c.tarih)); assert.ok(byId.has(c.belge)); assert.ok(official(c.url), c.url); }
});

test('Türkçe arama: büyük/küçük harf ve ı/i farkı yok, birden çok kelime birlikte aranır',()=>{
  assert.equal(fold('  KDV MATRAHI  '), 'kdv matrahi');
  const ctx = {belgeler: BELGELER, rehberler: REHBERLER};
  const bandrol = ara('BANDROL', ctx);
  assert.ok(bandrol.some(h => h.tur === 'belge' && h.belge.id === '3093'));
  assert.ok(bandrol.some(h => h.tur === 'adim' && h.rehber.id === 'kemt'));
  assert.ok(ara('5607', ctx)[0].belge?.id === '5607');
  assert.ok(ara('yolcu sigara', ctx).every(h => /yolcu|sigara/i.test(JSON.stringify(h))));
  assert.deepEqual(ara('', ctx), []);
  assert.deepEqual(ara('zzzz yok', ctx), []);
});

test('içe aktarılmış resmî madde metni aranır ve önizleme kısa parçadır',()=>{
  const metinler = {'4458': {maddeler: [{no: '1', baslik: 'Amaç', metin: 'Bu Kanunun amacı gümrük işlemlerine ilişkin esasları belirlemektir.'}]}};
  const hits = ara('gümrük işlemleri', {belgeler: BELGELER, metinler});
  assert.ok(hits.some(h => h.tur === 'metin' && h.madde.no === '1'));
  assert.ok(parca('a'.repeat(500) + ' bandrol ' + 'b'.repeat(500), 'bandrol').length < 260);
});

test('kontrol tarihi 30 günden eskiyse işaretlenir',()=>{
  assert.equal(gunFarki('2026-12-01', '2026-12-17'), 16);
  assert.equal(eskimis('2026-12-01', '2026-12-17'), false);
  assert.equal(eskimis('2026-11-01', '2026-12-17'), true);
  assert.equal(eskimis('geçersiz', '2026-12-17'), true);
});
