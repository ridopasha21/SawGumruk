import {test} from 'node:test';
import assert from 'node:assert/strict';
import {aggregate, readSheet, rowAmounts, formatMoney} from '../vergi/sheet.js';
test('Genel vergi tablosu 1000 kalem, Excel tırnakları ve tarihleri okur',()=>{
 const list=Array.from({length:1000},()=>'"Kurgusal\türün"\t\t15.12.2026\t1.200,00\t1.250,00').join('\n');
 const rows=readSheet('Eşya cinsi\tGTİP\tTarih\tFOB\tCIF\n'+list,'2026-12-15');
 assert.equal(rows.length,1000);
 assert.equal(rows[0].name,'Kurgusal\türün');
 assert.equal(rows[0].date,'2026-12-15');
 assert.throws(()=>readSheet('X\t\t31.02.2026\t0\t5','2026-12-15'),/tarih/);
});
test('Vergi dökümü boş ve sıfırı ayırır, eksikte dosya toplamı saklıdır',()=>{
 const r={rows:[{key:'GV',amount:'0.00'},{key:'İGV',amount:'20.15'}],totals:{tax:'20.15',customsValueWithTax:'120.15'}};
 assert.equal(formatMoney(rowAmounts(r).GV),'0,00 TL');
 assert.equal(formatMoney(rowAmounts(r).ÖTV),'-');
 assert.equal(aggregate([r,null]).tax,null);
 assert.equal(aggregate([r,null]).İGV,2015n);
 assert.equal(aggregate([r,r]).total,24030n);
});
