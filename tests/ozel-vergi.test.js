import {test} from 'node:test';
import assert from 'node:assert/strict';
import {calculate} from '../hesaplama.js';
test('4 karton sigara doğru miktar ve aynı sigara ÖTV’sini verir',()=>{
 const base={profile:'sigara',date:'2026-12-15',value:'1000',retail:'3200'};
 const a=calculate({...base,quantity:'4',cigUnit:'carton',cigPerPack:'20',cigPacks:'10'});
 const b=calculate({...base,quantity:'800'});
 assert.equal(a.count,'800');assert.equal(a.passenger.within,false);
 assert.equal(a.rows.find(x=>x.key==='ÖTV').amount,b.rows.find(x=>x.key==='ÖTV').amount);
});
test('kuru siyah çayda 7 yüzde GV ve kg başına dövizli EMY ayrı görünür ve bir kez toplanır',()=>{
 const a={profile:'cay',date:'2026-12-15',quantity:'2',value:'1000',teaGtip:'0902.30.00.00.00',teaFx:'50',teaFxDate:'2026-12-15',teaFxSource:'Kurgusal TCMB kontrolü'};
 const x=calculate(a);
 assert.equal(x.rows.find(x=>x.key==='GV').amount,'70.00');
 assert.equal(x.rows.find(x=>x.label.startsWith('Çay EMY')).amount,'1012.50');
 assert.equal(x.rows.find(x=>x.key==='Diğer').amount,'1012.50');
 assert.equal(x.passenger.within,false);assert.equal(x.totals,null);
 assert.throws(()=>calculate({...a,otherEmy:'5'}),/tekrar/);
 const refreshed=calculate({...a,date:'2026-12-16'});
 assert.equal(refreshed.rows.find(x=>x.label.startsWith('Çay EMY')).amount,'1012.50');
 assert.equal(refreshed.rows.find(x=>x.key==='GV').checkedThrough,'2026-12-31');
 const unverified=calculate({...a,date:'2027-01-01',teaFxDate:'2027-01-01'});
 assert.equal(unverified.rows.some(x=>x.label.startsWith('Çay EMY')),false);
 const old=calculate({...a,date:'2026-08-26'});
 assert.equal(old.rows.some(x=>x.label.startsWith('Çay EMY')),false);
});
test('manuel şarap hacimle, damıtılmış içki saf alkolle, sarmalık tütün gramla hesaplanır',()=>{
 const a={date:'2026-12-15',quantity:'2',value:'1000',useSpecialOtv:'yes',specialPct:'0',specialMin:'100',specialSince:'2026-10-01',specialSource:'Kurgusal test oranı',ml:'500',abv:'40'};
 assert.equal(calculate({...a,profile:'sarap',specialUnit:'litre',specialGtip:'2204.21.00.00.00'}).rows.find(x=>x.key==='ÖTV').amount,'100.00');
 assert.equal(calculate({...a,profile:'viski',specialUnit:'saf-litre',specialGtip:'2208.30.31.00.00'}).rows.find(x=>x.key==='ÖTV').amount,'40.00');
 const tobacco=calculate({...a,profile:'sarmalik',specialUnit:'gram',specialGtip:'2403.19.10.00.00',quantity:'50',specialPct:'10',specialMin:'0.5',specialFixed:'3',retail:'100'});
 assert.equal(tobacco.rows.find(x=>x.key==='ÖTV').amount,'28.00');
});

test('özel sigara hesabı PSF üzerinden korunur; KDV matrahı ÖTV ile otomatik tamamlanır',()=>{
 const x=calculate({profile:'sigara',date:'2026-12-15',quantity:'20',value:'100',retail:'100',
   autoTaxBase:'yes',manualGv:'0',manualIgv:'0',bandrolMode:'none',otherTaxAmount:'0',manualKdvRate:'20',completeTaxes:'yes'},[]);
 const get=k=>x.rows.find(r=>r.key===k);
 assert.equal(get('ÖTV').amount,'69.65');
 assert.equal(get('KDV').basis,'169.65 TL');
 assert.equal(get('KDV').amount,'33.93');
 assert.equal(x.totals.tax,'103.58');
});
