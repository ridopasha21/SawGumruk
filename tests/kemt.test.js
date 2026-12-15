import {test} from 'node:test';
import assert from 'node:assert/strict';
import {asTl,cents,columns,parseTsv,validate} from '../kemt/model.js';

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
  assert.throws(()=>parseTsv('a\tb'),/10 sütun/);
  assert.throws(()=>parseTsv('"a'),/tırnak/);
  const [r]=parseTsv('"a\tb"\t"Marka\nModel"\t\t1\tadet\t0\t\t\t\t');
  assert.equal(r.description,'a\tb');assert.equal(r.model,'Marka\nModel');
  assert.throws(()=>validate([{...r,quantity:'0'}]),/pozitif/);
});
