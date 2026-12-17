import {test} from 'node:test';
import assert from 'node:assert/strict';
import {asTl,cents,columns,extendedColumns,kemtTaxColumns,legacyTaxColumns,parseTsv,taxColumns,templateColumns,validate,reportTotals} from '../kemt/model.js';

test('100 satır Excel girişinden tek liste, kesin TL toplamı ve sıfır kaybı',()=>{
  const header=columns.map(x=>x[1]).join('\t');
  const tsv=header+'\r\n'+Array.from({length:100},(_,i)=>
    [`Eşya ${i+1}`,'','','1','adet','1.250,50','1.400,10','30,25','1.430,35','Kurgusal'].join('\t')).join('\r\n');
  const result=validate(parseTsv(tsv));
  assert.equal(result.items.length,100);
  assert.equal(result.items.at(-1).description,'Eşya 100');
  assert.deepEqual(Object.values(result.sums).map(s=>asTl(s.amount)),['125.050,00','140.010,00','3.025,00','143.035,00']);
});
test('boş tutar sıfır sayılmaz, açıkça yazılan sıfır geçerli',()=>{
  const r=validate([{description:'Eşya',unit:'adet',quantity:'1',fob:'0',cif:''}]);
  assert.equal(r.sums.fob.missing,0);assert.equal(r.sums.cif.missing,1);
  assert.equal(r.items[0].fob,0n);assert.equal(r.items[0].cif,null);
});
test('binlik, virgül ve nokta tutarları',()=>{
  for(const n of ['1.250,50','1250.50','1250,5']) assert.equal(cents(n),125050n);
  assert.throws(()=>cents('1,2345'),/kontrol/);
  assert.throws(()=>cents('-30'),/kontrol/);
});
test('bozuk sütun, geçersiz satır ve tırnaklı Excel hücresi',()=>{
  assert.throws(()=>parseTsv('a\tb'),/9, 10, 15, 19, 20 veya 21/);
  assert.throws(()=>parseTsv('"a'),/tırnak/);
  const [r]=parseTsv('"a\tb"\t"Marka\nModel"\t\t1\tadet\t0\t\t\t\t');
  assert.equal(r.description,'a\tb');assert.equal(r.model,'Marka\nModel');
  assert.throws(()=>validate([{...r,quantity:'0'}]),/pozitif/);
});

const line = {description:'Kurgusal eşya',quantity:'1',unit:'adet',gtip:'1234.56'};
const allZero = Object.fromEntries(taxColumns.map(([k])=>[k,'0']));
test('20 sütun: 100 kalemde vergi türleri ayrı toplanır ve genel vergi tek sayılır',()=>{
  const input=Array.from({length:100},()=>({
    ...line,...allZero,fob:'100',cif:'100',gv:'7,25',igv:'2,75',kdv:'22',otvTotal:'5',tax:'37',value:'137'
  }));
  const tsv=extendedColumns.map(c=>c[1]).join('\t')+'\n'+input.map(row=>extendedColumns.map(([k])=>row[k]??'').join('\t')).join('\n');
  const {items,sums,byTax,unallocated}=validate(parseTsv(tsv));
  assert.equal(items.length,100);
  assert.equal(asTl(byTax.gv.amount),'725,00');
  assert.equal(asTl(byTax.igv.amount),'275,00');
  assert.equal(asTl(byTax.kdv.amount),'2.200,00');
  assert.equal(asTl(sums.tax.amount),'3.700,00');
  assert.equal(sums.tax.missing,0);
  assert.equal(unallocated,0n);
});
test('boş satır atlanır, kısmi tutarlar ve ayrılmamış fark korunur',()=>{
  const v=validate([{}, {...line,tax:'40',gv:'10'}, {...line,kdv:'10'}]);
  assert.equal(v.items.length,2);
  assert.equal(v.items[0].shortGtip,true);
  assert.equal(v.items[0].unallocatedTax,3000n);
  assert.equal(v.items[1].taxPartial,true);
  assert.equal(v.sums.tax.amount,5000n);
  assert.equal(v.sums.tax.missing,1);
  assert.equal(v.byTax.gv.missing,1);
  assert.equal(v.byTax.igv.entered,0);
  assert.equal(v.unallocated,3000n);
});
test('kısa kod kesin 12 haneli sayılmaz ve tutarsız vergi toplamı sonuç üretmez',()=>{
  assert.equal(validate([{...line,gtip:'123456789012'}]).items[0].shortGtip,false);
  assert.throws(()=>validate([{...line,gtip:'12345'}]),/6, 8, 10 veya 12/);
  assert.throws(()=>validate([{...line,tax:'9',gv:'10'}]),/uyuşmuyor/);
  assert.throws(()=>validate([{...line,...allZero,tax:'21',gv:'20'}]),/uyuşmuyor/);
});

test('yazdırma için GV, İGV, ÖTV, KDV ayrı; ÖTV alt türleri tek toplama dönüşür', async()=>{
  const {primaryTaxes}=await import('../kemt/model.js');
  const [item]=validate([{description:'Sentetik test',quantity:'1',unit:'adet',gv:'12',igv:'0',otvFixed:'2',otvApplied:'3',kdv:'14'}]).items;
  const c=primaryTaxes(item);
  assert.deepEqual(Object.keys(c),['gv','igv','otv','kdv','trt','culture','tax']);
  assert.equal(c.gv.amount,1200n);assert.equal(c.igv.amount,0n);
  assert.equal(c.kdv.amount,1400n);assert.equal(c.otv.amount,500n);assert.equal(c.otv.partial,false);
  const partial=primaryTaxes(validate([{description:'Sentetik test',quantity:'1',unit:'adet',otvFixed:'2'}]).items[0]);
  assert.equal(partial.otv.amount,200n);assert.equal(partial.otv.partial,true);assert.equal(partial.gv.amount,null);
});

test('yeni tek ÖTV sütunu eski maktu/nispi girdilerini çift saymaz',()=>{
  const v=validate([{description:'Test',unit:'adet',quantity:'1',otvTotal:'10',otvFixed:'3',otvApplied:'4'}]);
  assert.equal(v.byTax.otvTotal.amount,1000n);
  assert.equal(v.sums.tax.amount,1000n);
  const old=['Test','','','1','adet','','','','','','','','','','','3','4','','','',''].join('\t');
  const prev=validate(parseTsv(old));
  assert.equal(prev.byTax.otvTotal.amount,700n);
  assert.equal(prev.items[0].otvPartial,false);
});

test('9 ve 15 sütunlu KEMT şablonları ve eski 19 sütunlu şablon korunur',()=>{
  const base=['Örnek','Model','','1','adet','10,00','12,00','0,00','12,00'];
  const [basic]=parseTsv(base.join('\t'));
  assert.equal(basic.source,undefined);
  const values=Object.fromEntries(taxColumns.map(([key])=>[key,'0']));
  const [row]=parseTsv(templateColumns.map(x=>x[1]).join('\t')+'\n'+[...base,...kemtTaxColumns.map(([key])=>values[key])].join('\t'));
  assert.equal(row.source,undefined);
  assert.equal(row.kdv,'0');
  assert.deepEqual(kemtTaxColumns.map(([key])=>key),['gv','igv','otvTotal','kdv','trt','culture']);
  assert.equal(validate([row]).items[0].value,1200n);
  const [legacy]=parseTsv([...base,...legacyTaxColumns.map(([key])=>key==='emy'?'2':'0')].join('\t'));
  assert.equal(legacy.emy,'2');
  assert.equal(legacy.culture,undefined);
});

test('Kültür kesintisi toplamda bir kez yer alır, ÖTV ve KDV matrahı varsayılmaz',async()=>{
  const {calculateItem}=await import('../kemt/calculate.js');
  const {primaryTaxes}=await import('../kemt/model.js');
  const input={cif:'1000',standardImport:true,complete:true,taxes:{gv:{rate:'5'},culture:{base:'1000',rate:'1,2'},trt:{amount:'10'},otvTotal:{amount:'20'},kdv:{base:'1092',rate:'20'}}};
  const result=calculateItem(line,input,'İthalat');
  assert.equal(result.fields.culture,'12,00');
  assert.equal(result.fields.tax,'310,40');
  assert.equal(result.fields.value,'1310,40');
  const {items,byTax}=validate([{...line,...result.fields}]);
  assert.equal(byTax.culture.amount,1200n);
  assert.equal(primaryTaxes(items[0]).trt.amount,1000n);
  assert.throws(()=>calculateItem(line,{...input,taxes:{...input.taxes,kdv:{rate:'20'}}},'İthalat'),/Kültür kesintisi.*elle/);
});


test('KEMT çıktısı ön hesap toplamını gümrüklenmiş değer toplamından ayırır',()=>{
  const base={description:'Kurgusal',unit:'adet',quantity:'1'};
  const common={gv:'243',igv:'2700',otvTotal:'800,18',kdv:'2548,64',trt:'0',culture:'0'};
  const {items,sums}=validate([
    {...base,...common,directValue:'9000',_savedCalc:{}},
    {...base,...common,cif:'9000',tax:'6291,82',value:'15291,82'}
  ]);
  const report=reportTotals(items,'İthalat');
  assert.deepEqual(report.provisional,{amount:1529182n,missing:0,entered:1});
  assert.equal(sums.value.entered,1);
  assert.equal(sums.value.missing,1);
  assert.equal(items[0].taxPartial,true);
  assert.equal(report.firstUnchecked,0);
  assert.equal(reportTotals(items.slice(1),'İthalat').firstUnchecked,-1);
  assert.equal(reportTotals(items.slice(1),'İhracat').firstUnchecked,0);
  assert.equal(reportTotals([{...items[1],value:1529181n}],'İthalat').firstUnchecked,0);
});

test('yalnız girilmiş genel vergi toplamı imza alanlı hesap dökümü için yeterli değildir',()=>{
  const {items}=validate([{description:'Kurgusal',unit:'adet',quantity:'1',cif:'9000',tax:'0',value:'9000'}]);
  assert.equal(reportTotals(items,'İthalat').firstUnchecked,0);
});
