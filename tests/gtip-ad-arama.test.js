import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {adaGoreAra, ESANLAM, fold, indeks, kok} from '../modules/gtip-ad-arama.js';

const rows=[]; for(const d of '0123456789') rows.push(...JSON.parse(fs.readFileSync(new URL('../data/tgtc/'+d+'.json',import.meta.url),'utf8')));
const idx=indeks(rows);
const codes=q=>adaGoreAra(idx,q,6).map(r=>r.gtip);

test('Türkçe sadeleştirme: büyük/küçük harf, ı/i, makine/makina, tıraş/traş',()=>{
  assert.equal(fold('TIRAŞ Makinesi'),'traş makinasi');
  assert.equal(kok('ayakkabılar'.replace('ı','i')),'ayakkabi');
  assert.equal(kok('saati'),'saat');
});

test('cetvel diliyle yazılan eşya doğru satırları bulur',()=>{
  assert.equal(codes('parfüm')[0],'330300100000');
  assert.ok(codes('oyun konsolu').includes('950450000000'));
  assert.ok(codes('saç kurutma').some(c=>c.startsWith('851631')));
});

test('günlük dil kendi sözlüğümüzle cetvel ifadesine çevrilir',()=>{
  assert.ok(codes('Dyson Airwrap').includes('851632000011'));
  assert.ok(codes('dizüstü bilgisayar').includes('847130000000'));
  assert.ok(codes('bira').slice(0,3).every(c=>c.startsWith('2203')));  // önce sözlük sonuçları
  assert.ok(codes('cep telefonu').some(c=>c.startsWith('851713')||c.startsWith('851714')));
  assert.ok(adaGoreAra(idx,'kahve makinesi',3).every(r=>r.esanlam));
  for(const e of ESANLAM)for(const a of e.anahtar)assert.equal(a,fold(a),'sözlük anahtarı sadeleştirilmiş olmalı: '+a);
});

test('kısa veya boş sorguda öneri yok; en fazla 6 öneri; tekrar yok',()=>{
  assert.deepEqual(adaGoreAra(idx,'ab'),[]);
  assert.deepEqual(adaGoreAra(idx,'   '),[]);
  const r=adaGoreAra(idx,'saç',10);
  assert.ok(r.length<=10 && new Set(r.map(x=>x.gtip)).size===r.length);
  assert.ok(adaGoreAra(idx,'parfüm').length<=6);
});
