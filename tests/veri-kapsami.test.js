import test from 'node:test';
import assert from 'node:assert/strict';
import { KAPSAM, kapsamUyarisi } from '../modules/veri-kapsami.js';

test('doğrulama aralığı: GV, İGV, ÖTV ve KDV için ortak bitiş', () => {
  assert.equal(KAPSAM.bitis, '2026-12-31');
  assert.equal(KAPSAM.gvBaslangic, '2026-08-27');
});

test('aralık içinde uyarı yok; sonrasında ve öncesinde açık uyarı', () => {
  assert.equal(kapsamUyarisi('2026-12-18'), '');
  assert.equal(kapsamUyarisi('2026-12-31'), '');
  assert.equal(kapsamUyarisi(''), '');
  const sonra = kapsamUyarisi('2027-01-02');
  assert.match(sonra, /31\.12\.2026 tarihine kadar doğrulandı/);
  assert.match(sonra, /02\.01\.2027 için yeni yılın kararları ve cetveli henüz işlenmedi/);
  assert.match(sonra, /önceki yıldan taşınmaz/);
  assert.match(kapsamUyarisi('2026-05-01'), /GV 27\.08\.2026, İGV 11\.07\.2026/);
});
