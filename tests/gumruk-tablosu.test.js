import {test} from 'node:test';
import assert from 'node:assert/strict';
import {CUSTOMS_RATES} from '../data/rates.js';
import {META} from '../data/gumruk-2026.js';
import {tabloOrani, tabloKapsami} from '../modules/gumruk-tablosu.js';
import {getCustomsRate} from '../hesaplama.js';
import {gtipTaxes, taxRateText} from '../modules/gtip-tax.js';
import {calculateItem} from '../kemt/calculate.js';

const d='2026-12-18';
test('tablo resmî paketten üretildi: kaynak, SHA-256 ve otomatik kullanım penceresi',()=>{
  assert.equal(META.gv.sha256,'64d1f61526ac670afd044a3ee7357cf339b616b78f729e8accbd563f95e66c7e');
  assert.equal(META.igv.sha256,'ac2731d9f5e01ad2189e057fad54ea2ccacf64527dd3fc14a9944500093ad36b');
  assert.deepEqual([META.gv.baslangic,META.igv.baslangic,META.gv.bitis,META.kontrol],['2026-08-27','2026-07-11','2026-12-31','2026-12-17']);
  const k=tabloKapsami();
  assert.ok(k.GV>14000 && k['İGV']>4000, JSON.stringify([k.GV,k['İGV']]));
});

test('elle doğrulanmış 12 satır tabloyla birebir aynı (oran ve satır)',()=>{
  for(const r of CUSTOMS_RATES.filter(r=>r.gtip.replace(/\D/g,'').length===12)){
    const t=tabloOrani(r.kind,r.gtip,d);
    assert.ok(t,r.kind+' '+r.gtip);
    assert.equal(t.percent,r.percent,r.kind+' '+r.gtip);
    const satir=r.authority.match(/satır (\d+)/)[1];
    assert.match(t.authority,new RegExp('satır '+satir+'\\b'),r.gtip);
  }
});

test('her GTİP için otomatik GV/İGV; bileşik oran ve pencere dışı tarih otomatik gelmez, sıfır sayılmaz',()=>{
  assert.deepEqual([getCustomsRate('GV','3303.00.10.00.00',d).percent,getCustomsRate('İGV','3303.00.10.00.00',d).percent],['0','25']);
  assert.deepEqual([getCustomsRate('GV','6403.99.98.00.00',d).percent,getCustomsRate('İGV','6403.99.98.00.00',d).percent],['7','40']);
  assert.equal(getCustomsRate('GV','9101.11.00.00.00',d),null);          // %4,5 MIN 0,3 EUR MAX 0,8 EUR: bileşik
  assert.equal(getCustomsRate('GV','3303.00.10.00.00','2027-01-01'),null);
  assert.equal(getCustomsRate('GV','3303.00.10.00.00','2026-08-26'),null);
  assert.equal(getCustomsRate('GV','3303.00',d),null);                   // 12 hane değil
});

test('İGV eklerinde olmayan eşya: “uygulanmaz” (%0) olarak açıkça işaretlenir; GV kaydı yoksa hiç dönmez',()=>{
  const r=getCustomsRate('İGV','8471.30.00.00.00',d);
  assert.equal(r.percent,'0'); assert.equal(r.notApplicable,true);
  assert.match(r.authority,/yer almıyor; İGV uygulanmaz/);
  assert.equal(taxRateText(r),'uygulanmaz (eklerde yok)');
  assert.equal(getCustomsRate('İGV','2106.90.20.00.00',d),null);       // GV bileşik, İGV eklerinde değil → bilinmiyor
});

test('dipnot numarası ve metni oranla birlikte taşınır',()=>{
  const r=getCustomsRate('İGV','6403.99.98.00.00',d);
  assert.deepEqual(r.footnotes.map(f=>f.no),['9']);
  assert.match(r.footnotes[0].metin,/Pakistan/);
  for(const kind of ['gv','igv'])for(const notes of Object.values(META[kind].dipnotlar))for(const t of Object.values(notes))assert.ok(t.length>5);
});

test('özel kural listesiyle çağrıldığında tablo kullanılmaz; KEMT ve GTİP sayfası tablo oranını kullanır',()=>{
  assert.equal(getCustomsRate('GV','3303.00.10.00.00',d,[]),null);
  assert.deepEqual(gtipTaxes('330300100000',d).map(r=>[r.kind,r.percent]),[['GV','0'],['İGV','25'],['ÖTV','20'],['KDV','20']]);
  const x=calculateItem({description:'Parfüm',gtip:'3303.00.10.00.00',quantity:'1',unit:'adet'},{cif:'1000',useTariff:true,taxDate:d,taxes:{}},'İthalat');
  assert.deepEqual([x.fields.gv,x.fields.igv],['0,00','250,00']);
});
