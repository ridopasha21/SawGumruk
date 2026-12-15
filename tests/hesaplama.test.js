import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate, getCustomsRate, getExciseRate, validDate } from '../hesaplama.js';
import { decimal, fixed } from '../modules/decimal.js';

const tobacco = {profile:'sigara', date:'2026-07-03', quantity:'20', value:'100', retail:'100'};
const beer = {profile:'bira', date:'2026-12-13', quantity:'2', ml:'500', abv:'5', value:'100'};
test('2402.20 sigarada asgari + maktu dalı', () => assert.equal(calculate(tobacco).rows[0].amount, '69.65'));
test('2402.20 sigarada nispi + maktu dalı, erkenden yuvarlama yok', () =>
  assert.equal(calculate({...tobacco, retail:'150'}).rows[0].amount, '86.74'));
test('2402.20 kuralı yürürlükten bir gün önce ve doğrulama tarihinden sonra kullanılmaz', () => {
  assert.equal(getExciseRate('sigara','2026-07-02'),null);
  assert.equal(getExciseRate('sigara','2026-12-16'),null);
  assert.equal(calculate({...tobacco,date:'2026-07-02'}).rows.length,0);
});
test('kesirli adet, boş PSF ve olmayan tarih reddedilir', () => {
  assert.throws(() => calculate({...tobacco,quantity:'20.5'}), /tam sayı/);
  assert.throws(() => calculate({...tobacco,retail:''}), /geçerli/);
  assert.equal(validDate('2026-02-30'),false);
});
test('12129: 12 Aralık yok, 13 Aralık başlıyor', () => {
  assert.equal(getExciseRate('bira','2026-12-12'),null);
  assert.equal(getExciseRate('bira','2026-12-13').minimum,'17.8270');
});
test('bira matrah yoksa yalnız alt sınır: 1 L × 5 × 17,8270', () => {
  const result = calculate(beer);
  assert.equal(result.litres,'1.0000');
  assert.equal(result.pure,'0.0500');
  assert.equal(result.rows[0].amount,'89.14');
  assert.match(result.rows[0].label,/alt sınırı/);
  assert.equal(result.totals,null);
});
test('bira koşullu nispi karşılaştırması ve matrah alt sınırı', () => {
  assert.equal(calculate({...beer,exciseBase:'200'}).rows[0].amount,'126.00');
  assert.throws(() => calculate({...beer,exciseBase:'99.99'}), /küçük olamaz/);
});
test('viski hacmi ve alkolü hesaplanır, doğrulanmamış oran eklenmez', () => {
  const result = calculate({...beer,profile:'viski',quantity:'5',ml:'700',abv:'40'});
  assert.equal(result.litres,'3.5000');
  assert.equal(result.pure,'1.4000');
  assert.equal(result.rows.length,0);
  assert.throws(() => calculate({...beer,abv:'101'}), /%100/);
});
test('GV ve İGV sadece doğru sütun ve tarih, kaynak yoksa oran yok; örnek kurallar kurgusal', () => {
  const entry = {kind:'GV',gtip:'2402.20',column:'Diğer Ülkeler',percent:'10',
    start:'2026-07-03',source:'https://example.invalid/test',authority:'KURGUSAL'};
  const other = {...entry,column:'AB',percent:'0'};
  assert.equal(getCustomsRate('GV','2402.20',tobacco.date,[other]),null);
  assert.equal(getCustomsRate('GV','2402.20',tobacco.date,[entry,entry]),null);
  assert.equal(getCustomsRate('GV','2402.20',tobacco.date,[entry,other]),entry);
  assert.equal(calculate(tobacco,[entry,other]).rows[0].amount,'10.00');
  assert.equal(calculate(tobacco).totals,null);
});
test('manuel kur kaynağı ve tarih, diğer kıymet unsurunun dahil edilmesi', () => {
  const input = {...tobacco,valueMode:'fob',currency:'USD',fx:'40',freight:'200',insurance:'30',adjustments:'100'};
  assert.throws(() => calculate(input), /kaynak/);
  assert.equal(calculate({...input,fxDate:tobacco.date,fxSource:'Kurgusal TCMB'}).customsValue,'4330.00');
});
test('tam ondalık gösterim ve yuvarlama', () => {
  assert.equal(fixed(decimal('1,005','test')),'1.01');
  assert.equal(fixed(decimal('1.0049','test')),'1.00');
  assert.throws(() => decimal('1e4','test'), /geçerli/);
});

test('Diğer Ülkeler manuel oranı yalnız otomatik kayıt yoksa uygulanır; sıfır açık giriş', () => {
  const manual={...tobacco, value:'1000', manualGv:'3,7', manualIgv:'0', manualGvSource:'Kurgusal tarife'};
  const rows=calculate(manual).rows;
  assert.equal(rows[0].amount,'37.00');
  assert.equal(rows[0].manual,true);
  assert.equal(rows[0].source,null);
  assert.equal(rows[0].authority,'Kurgusal tarife');
  assert.equal(rows[0].manualDate,tobacco.date);
  assert.equal(rows[1].amount,'0.00');
  assert.equal(calculate({...manual,manualIgv:''}).rows.some(r=>r.label.startsWith('İGV')),false);
  assert.equal(calculate(manual).totals,null);
  const official=[{kind:'GV',gtip:'2402.20',column:'Diğer Ülkeler',percent:'2',
    start:'2026-07-03',source:'https://example.invalid/test',authority:'KURGUSAL'}];
  assert.equal(calculate(manual,official).rows[0].amount,'20.00');
  assert.notEqual(calculate(manual,official).rows[0].manual,true);
});

test('otomatik ÖTV kaydı olmayan üründe manuel GV/İGV hesaplanır; boş diğer vergiler tahmin edilmez', () => {
  const result=calculate({...tobacco,profile:'viski',quantity:'1',ml:'700',abv:'40',manualGv:'12,5'});
  assert.equal(result.rows[0].amount,'12.50');
  assert.equal(result.rows[0].manual,true);
  assert.match(result.unresolved.join(' '),/ÖTV/);
  assert.equal(result.totals,null);
  assert.throws(()=>calculate({...tobacco,manualGv:'-1'}),/geçerli/);
});
