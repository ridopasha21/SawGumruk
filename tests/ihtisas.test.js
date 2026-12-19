import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ihtisasBul } from '../modules/ihtisas.js';

const veri = JSON.parse(readFileSync(new URL('../data/gumruk/ihtisas.json', import.meta.url)));
const adlar = g => ihtisasBul(veri, g).map(x => x.ad);

test('tebliğ metninden kapsam: mobilya hariçleri, cam, saat, güneş paneli, gübre', () => {
  assert.deepEqual(adlar('940360100000'), ['Mobilya']);
  assert.deepEqual(adlar('940360300000'), []);          // 9403.60.30.00.00 hariç
  assert.deepEqual(adlar('940130000000'), []);          // 9401.30 hariç
  assert.deepEqual(adlar('700530000000'), []);          // cam: hariç GTİP
  assert.ok(adlar('910111000000').includes('Saat'));
  assert.ok(adlar('854143000000').includes('Güneş paneli'));
  assert.ok(adlar('310230100000').includes('Gübre'));
});

test('ürün güvenliği ekine atıf: pil, telsiz (cep telefonu hariç), oyuncak, ozon, tarım', () => {
  assert.ok(adlar('850610110000').includes('Pil ve akümülatörler'));
  assert.ok(!adlar('851713000011').includes('Telsiz ve telekomünikasyon terminal ekipmanları'));
  assert.ok(adlar('950300210000').includes('Oyuncak'));
  assert.ok(adlar('010121000000').includes('Canlı hayvanlar ve hayvansal ürünler'));
});

test('tanıma göre eklenen kapsam “olası” işaretli; halı listesi metinden', () => {
  const o = ihtisasBul(veri, '870323190000').find(x => x.ad === 'Otomotiv');
  assert.equal(o.olasi, true);
  assert.ok(adlar('570110100000').includes('Halı'));
  assert.ok(adlar('620342310000').includes('Tekstil'));
  const kapsamsiz = veri.uygulamalar.filter(u => !u.kurallar.length).map(u => u.no);
  assert.deepEqual(kapsamsiz, [6]);
});

test('solvent (Seri 100) ve kozmetik (Seri 166) ek listeleri Resmî Gazete ekinden', () => {
  assert.ok(adlar('271019810000').includes('Solvent ve bazı petrol ürünleri (petrokimya)'));
  assert.ok(adlar('290230000000').includes('Solvent ve bazı petrol ürünleri (petrokimya)'));
  assert.ok(adlar('330300100000').includes('Kozmetik'));
  assert.ok(!adlar('340120100000').includes('Kozmetik'), 'Seri 204 ile kaldırılan satır');
  const k = ihtisasBul(veri, '330499009000').find(x => x.ad === 'Kozmetik');
  assert.equal(k.olasi, true, 'ekteki 3304.99.00.90.13 2026 cetvelinde bölünmüş');
});
