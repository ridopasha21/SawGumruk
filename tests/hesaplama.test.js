import { CUSTOMS_RATES } from '../data/rates.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculate, getCustomsRate, getExciseRate, validDate } from '../hesaplama.js';
import { decimal, fixed } from '../modules/decimal.js';

const tobacco = {profile:'sigara', date:'2026-07-03', quantity:'20', value:'100', retail:'100'};
const beer = {profile:'bira', date:'2026-12-13', quantity:'2', ml:'500', abv:'5', value:'100'};
test('2402.20 sigarada asgari + maktu dalı', () => assert.equal(calculate(tobacco).rows[0].amount, '69.65'));
test('2402.20 sigarada nispi + maktu dalı, erkenden yuvarlama yok', () =>
  assert.equal(calculate({...tobacco, retail:'150'}).rows[0].amount, '86.74'));
test('2402.20 kuralı yürürlükten bir gün önce ve pilot kapsamından sonra kullanılmaz', () => {
  assert.equal(getExciseRate('sigara','2026-07-02'),null);
  assert.equal(getExciseRate('sigara','2026-12-31').percent,'42');
  assert.equal(getExciseRate('sigara','2027-01-01'),null);
  assert.equal(calculate({...tobacco,date:'2026-12-16'}).rows.find(x=>x.key==='ÖTV').amount,'69.65');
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
  const otv=result.rows.find(r=>r.label.startsWith('ÖTV'));
  assert.equal(otv.amount,'89.14');
  assert.match(otv.label,/alt sınırı/);
  assert.equal(result.totals,null);
});
test('bira koşullu nispi karşılaştırması ve matrah alt sınırı', () => {
  assert.equal(calculate({...beer,exciseBase:'200'}).rows.find(r=>r.label.startsWith('ÖTV')).amount,'126.00');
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

test('genel vergi pilotu ürün profili olmadan yalnız GV/İGV çalıştırır', async()=>{
  const {calculateCustomsOnly}=await import('../hesaplama.js');
  const result=calculateCustomsOnly({date:'2026-12-15',gtip:'847130',value:'1000',manualGv:'5',manualIgv:'0'});
  assert.equal(result.tariff,'8471.30');
  assert.deepEqual(result.rows.map(r=>r.amount),['50.00','0.00']);
  assert.equal(result.totals,null);
  assert.throws(()=>calculateCustomsOnly({date:'2026-12-15',gtip:'12345',value:'100'}),/GTİP/);
});

test('genel pilotta tam teyitli girdilerle koşullu KDV, ÖTV ve toplam hesaplanır',async()=>{
  const {calculateCustomsOnly}=await import('../hesaplama.js');
  const i={date:'2026-12-15',value:'1000',manualGv:'10',manualIgv:'0',manualOtvAmount:'0',
    manualKdvBase:'1100',manualKdvRate:'20',otherTaxAmount:'0',bandrolMode:'none',completeTaxes:'yes'};
  assert.deepEqual(calculateCustomsOnly(i).totals,{tax:'320.00',customsValueWithTax:'1320.00',label:'Verilen girdilerle koşullu toplam'});
  assert.equal(calculateCustomsOnly({...i,otherTaxAmount:''}).totals,null);
  assert.equal(calculateCustomsOnly({...i,completeTaxes:''}).totals,null);
  assert.throws(()=>calculateCustomsOnly({...i,manualKdvBase:''}),/Oran ve matrah/);
});
test('alkol tütünde aynı toplam, doğrulanmış ÖTV öncelikli ve bira alt sınırı korunur',()=>{
  const i={...tobacco,value:'1000',manualGv:'0',manualIgv:'0',manualOtvAmount:'0',
    manualKdvAmount:'200',otherTaxAmount:'0',bandrolMode:'none',completeTaxes:'yes'};
  assert.equal(calculate(i).totals.tax,'269.65');
  assert.throws(()=>calculate({...beer,manualOtvAmount:'5'}),/asgari tutardan düşük/);
});

test('resmî D.Ü. kaydı (doğrulanmış pencere) exact GTİP ve tarih ile, manuelden önce çalışır',async()=>{
  const {calculateCustomsOnly}=await import('../hesaplama.js');
  const i={date:'2026-12-15',gtip:'851632000019',value:'1000',manualGv:'1',manualIgv:'0'};
  const v=calculateCustomsOnly(i);
  assert.deepEqual(v.rows.map(r=>r.amount),['27.00','300.00']);
  assert.equal(v.rows[1].verificationOnly,true);
  assert.match(v.rows[1].notes,/tavanı/);
  assert.deepEqual(calculateCustomsOnly({...i,date:'2026-07-10'}).rows.map(r=>r.amount),['10.00','0.00']); // iki pencerenin de dışı: manuel
  assert.equal(calculateCustomsOnly({...i,gtip:'851632',manualGv:'',manualIgv:''}).rows.length,0);
  assert.equal(getCustomsRate('İGV','2203.00','2026-12-15').percent,'20');
});


test('ticari bandrol, ardından nispi ÖTV ve en son KDV; hiçbir satır çift sayılmaz',async()=>{
  const {calculateCustomsOnly}=await import('../hesaplama.js');
  const result=calculateCustomsOnly({date:'2026-12-15',value:'1000',manualGv:'0',manualIgv:'0',bandrolMode:'rated',
    bandrolBase:'1000',bandrolRate:'10',standardOtv:'yes',manualOtvRate:'10',
    standardKdv:'yes',manualKdvRate:'20',otherTaxAmount:'0',completeTaxes:'yes'});
  assert.deepEqual(result.rows.filter(row=>['Bandrol','ÖTV','KDV'].includes(row.key)).map(({amount,basis})=>[amount,basis]),
    [['100.00','1000.00 TL (ÖTV ve bandrol hariç)'],['110.00','1100.00 TL'],['242.00','1210.00 TL']]);
  assert.equal(result.totals.tax,'452.00');
});
test('bandrol bilinmiyorsa toplam oluşmaz, iki farklı matrah yöntemi aynı anda uygulanmaz',async()=>{
  const {calculateCustomsOnly}=await import('../hesaplama.js');
  const i={date:'2026-12-15',value:'1000',manualGv:'0',manualIgv:'0',manualOtvAmount:'0',manualKdvAmount:'200',otherTaxAmount:'0',completeTaxes:'yes'};
  assert.equal(calculateCustomsOnly(i).totals,null);
  assert.throws(()=>calculateCustomsOnly({...i,standardKdv:'yes',manualKdvBase:'1000',manualKdvAmount:'',manualKdvRate:'20'}),/yalnız oran/);
  assert.throws(()=>calculateCustomsOnly({...i,bandrolMode:'rated',bandrolRate:'10'}),/başlangıç matrahı/);
});
test('diğer vergilerde tek toplam veya ayrı kalemler, birlikte değil',async()=>{
  const {calculateCustomsOnly}=await import('../hesaplama.js');
  const i={date:'2026-12-15',value:'1000',manualGv:'0',manualIgv:'0',manualOtvAmount:'0',manualKdvAmount:'200',bandrolMode:'none',
    otherFund:'10',otherKkdf:'2',otherEmy:'3',completeTaxes:'yes'};
  const r=calculateCustomsOnly(i);assert.equal(r.rows.find(x=>x.key==='Diğer').amount,'15.00');
  assert.equal(r.totals.tax,'215.00');
  assert.throws(()=>calculateCustomsOnly({...i,otherTaxAmount:'15'}),/tek toplamı ya da kalemleri/);
});

test('genel vergi: Dyson testinde ÖTV ve KDV matrahı yeniden girilmez', async()=>{
  const {calculateCustomsOnly}=await import('../hesaplama.js');
  const input={gtip:'851632',date:'2026-12-15',value:'11000',manualGv:'2.7',manualIgv:'30',
    autoTaxBase:'yes',bandrolMode:'none',otherTaxAmount:'0',manualOtvRate:'6.7',manualKdvRate:'20',completeTaxes:'yes'};
  const x=calculateCustomsOnly(input);
  const get=key=>x.rows.find(r=>r.key===key);
  assert.deepEqual([get('ÖTV').basis,get('ÖTV').amount,get('KDV').basis,get('KDV').amount,x.totals.tax],
    ['14597.00 TL','978.00','15575.00 TL','3115.00','7690.00']);
  assert.throws(()=>calculateCustomsOnly({...input,otherTaxAmount:''}),/diğer yükümlülükleri/);
  assert.throws(()=>calculateCustomsOnly({...input,bandrolMode:''}),/bandrolünün/);
  assert.equal(calculateCustomsOnly({...input,manualOtvBase:'10000'}).rows.find(r=>r.key==='ÖTV').amount,'670.00');
});

test('GV/İGV kapsamı bittiğinde sigara ve bira ÖTV’si durmaz; doğrulanmamış oran sıfır olmaz',()=>{
  assert.equal(getCustomsRate('GV','8516.32.00.00.19','2026-12-16').percent,'2.7');
  assert.equal(getCustomsRate('İGV','8516.32.00.00.19','2026-12-16').percent,'30');
  assert.equal(getCustomsRate('GV','8516.32.00.00.19','2026-12-18').percent,'2.7');
  assert.equal(getCustomsRate('GV','8516.32.00.00.19','2027-01-01'),null);
  assert.equal(getCustomsRate('GV','8516.32.00.00.19','2026-08-26'),null);
  assert.equal(getCustomsRate('İGV','8516.32.00.00.19','2026-07-11').percent,'30');
  // Kapsamı bitmiş GV/İGV kayıtlarıyla (17.12.2026'da biten eski pencere) bira ÖTV'si yine hesaplanır.
  const expired=CUSTOMS_RATES.map(r=>({...r,checkedThrough:'2026-12-17'}));
  const next=calculate({...beer,date:'2026-12-18'},expired);
  assert.equal(next.rows.find(r=>r.label.startsWith('ÖTV')).amount,'89.14');
  assert.match(next.unresolved.find(s=>s.startsWith('GV:')),/2026-12-17/);
  assert.equal(next.totals,null);
  assert.equal(getExciseRate('bira','2027-01-01'),null);
});

test('GV ve İGV kapsamları birbirinden bağımsızdır',()=>{
  const source='https://example.invalid';
  const base={gtip:'8516.32.00.00.19',column:'Diğer Ülkeler',start:'2026-12-15',source};
  const rules=[{...base,kind:'GV',percent:'2.7',checkedThrough:'2026-12-16'},
    {...base,kind:'İGV',percent:'30',checkedThrough:'2026-12-15'}];
  assert.equal(getCustomsRate('GV',base.gtip,'2026-12-16',rules).percent,'2.7');
  assert.equal(getCustomsRate('İGV',base.gtip,'2026-12-16',rules),null);
});
