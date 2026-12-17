import test from 'node:test';
import assert from 'node:assert/strict';
import { kapsam, kdvKarari, otvKarari, reviewedImportRate, exciseGuidance, vatGuidance, requiresSpecialExcise } from '../modules/ithalat-otv-kdv.js';
import { KAYNAKLAR } from '../data/ithalat-otv-kdv.js';

const date = '2026-12-17';

test('bütün 12 haneli GTİP’ler için karar var; kesin oran payı yüksek', () => {
  const k = kapsam();
  assert.equal(k.toplam, 15717);
  const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
  assert.equal(sum(k.KDV), k.toplam);
  assert.equal(sum(k.ÖTV), k.toplam);
  assert.ok(k.KDV.oran / k.toplam > 0.9, 'KDV otomatik oranı %90’ın üzerinde olmalı');
  assert.ok((k.ÖTV.oran + k.ÖTV.yok) / k.toplam > 0.9);
});

test('cetvelde olmayan kod için karar yok; bilinmeyen oran 0 sayılmaz', () => {
  assert.equal(kdvKarari('330799999999'), null);
  assert.equal(otvKarari('330799999999'), null);
  assert.equal(reviewedImportRate('KDV', '330799999999', date), null);
  assert.equal(reviewedImportRate('ÖTV', '3307', date), null);
});

test('KDV: genel oran, (I) ve (II) sayılı liste, m.1/3 ve ÖTV’li tıbbi cihaz kuralı', () => {
  const rate = c => reviewedImportRate('KDV', c, date)?.percent;
  assert.equal(rate('847130000000'), '20'); // laptop: genel oran
  assert.equal(rate('090121000000'), '1');  // kahve: (I) A/7
  assert.equal(rate('610910000000'), '10'); // tişört: (II) 5
  assert.equal(rate('420221000000'), '10'); // çanta: (II) 8
  assert.equal(rate('961900301000'), '10'); // 96.19: (II) 38
  assert.equal(rate('160431000000'), '10'); // havyar: ÖTV’ye tabi gıda, m.1/3
  assert.equal(rate('220210000013'), '10'); // kolalı gazoz: m.1/3
  assert.equal(rate('330790009011'), '20'); // kontakt lens solüsyonu: ÖTV’ye tabi, tıbbi cihaz indirimi dışında
  const r = reviewedImportRate('KDV', '847130000000', date);
  assert.equal(r.source, KAYNAKLAR.kdv.url);
  assert.match(r.authority, /2007\/13033/);
  assert.equal(r.start, '2024-11-15');
  assert.equal(reviewedImportRate('KDV', '847130000000', '2024-11-14'), null);
  assert.equal(reviewedImportRate('KDV', '847130000000', '2027-01-01'), null);
});

test('KDV seçim ve özel durumlar otomatik dolmaz, gerekçesiyle gösterilir', () => {
  const t = kdvKarari('901819100000');
  assert.equal(t.durum, 'secim');
  assert.deepEqual(t.secenekler.map(s => s.oran), ['10', '20']);
  assert.equal(reviewedImportRate('KDV', '901819100000', date), null);
  assert.deepEqual(vatGuidance('901819100000', date).choices.map(c => c.percent), ['10', '20']);
  const altin = vatGuidance('711319000011', date);
  assert.equal(altin.choices, undefined);
  assert.match(altin.message, /Altın/);
});

test('ÖTV: IV sayılı liste oranları, istisnalar ve “uygulanmaz”', () => {
  const otv = c => reviewedImportRate('ÖTV', c, date);
  assert.equal(otv('851671000011').percent, '6.7'); // kahve makinesi
  assert.equal(otv('841810200000').percent, '6.7'); // buzdolabı
  assert.equal(otv('851830001000').percent, '20');  // kulaklık
  assert.equal(otv('940511500011').percent, '20');  // kristal avize (eski 9405.10.50.10.11)
  assert.equal(otv('430210000000'), null);           // kod yok
  assert.equal(otv('430211000000').percent, '0');   // 43.02: listede %0
  const yok = otv('847130000000');
  assert.equal(yok.notApplicable, true);
  assert.equal(yok.start, '2025-10-24');
  assert.equal(otv('220110110000').start, '2026-12-16'); // I–III listelerinin dokunduğu fasıl
  assert.equal(reviewedImportRate('ÖTV', '220110110000', '2026-12-15'), null);
});

test('ÖTV seçim ve özel aileler; tek oranlı zincir yasağı yalnız özel satırlarda', () => {
  const g = exciseGuidance('330710009019', date);
  assert.deepEqual(g.choices.map(c => c.percent), ['6.7', '20']);
  assert.deepEqual(exciseGuidance('340111009000', date).choices.map(c => c.percent), ['6.7', '0']);
  assert.match(exciseGuidance('851713000019', date).message, /4\.500 TL/);
  for (const c of ['220300010000', '240220900012', '271012450011', '851713000019', '870190000000'.slice(0, 12)])
    assert.equal(requiresSpecialExcise(c), true, c);
  for (const c of ['220110110000', '847130000000', '871200300000', '330300100000'])
    assert.equal(requiresSpecialExcise(c), false, c);
});

test('KEMT: listeden gelen oranlarla zincir; “ÖTV uygulanmaz” matrah beklemeden 0 TL', async () => {
  const { calculateItem } = await import('../kemt/calculate.js');
  const { gtipTaxes, tariffRateFill } = await import('../modules/gtip-tax.js');
  const run = (gtip, standardImport) => {
    const fill = tariffRateFill(gtipTaxes(gtip, date), { standardImport, taxes: {} });
    const taxes = { trt: { amount: '0' }, culture: { amount: '0' } };
    for (const [k, v] of Object.entries(fill)) if (v.rate !== null) taxes[k] = { rate: v.rate };
    return calculateItem({ gtip, description: 'test', quantity: '1', unit: 'adet' }, { taxDate: date, cif: '1000', standardImport, useTariff: true, taxes }, 'İthalat').fields;
  };
  const kahve = run('8516.71.00.00.11', true); // GV %2,7 · İGV %30 · ÖTV %6,7 · KDV %20
  assert.deepEqual([kahve.gv, kahve.igv, kahve.otvTotal, kahve.kdv], ['27,00', '300,00', '88,91', '283,18']);
  const laptop = run('8471.30.00.00.00', false);
  assert.equal(laptop.otvTotal, '0,00');
  const tisort = run('6109.10.00.00.00', true);
  assert.deepEqual([tisort.otvTotal, tisort.kdv], ['0,00', '151,00']);
});
