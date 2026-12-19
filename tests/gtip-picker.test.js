import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gtipPrefix,gtipDisplay,suggestions} from '../modules/gtip-picker.js';
const shard = digit => JSON.parse(readFileSync(new URL('../data/tgtc/'+digit+'.json',import.meta.url)));
test('noktalı arama ve baştaki sıfır korunur',()=>{
  assert.equal(gtipPrefix(' 09.02 '),'0902');
  assert.equal(gtipDisplay('090210000000'),'0902.10.00.00.00');
  for(const x of ['8516x','1234567890123','-12','']) assert.equal(gtipPrefix(x),'');
});
test('8516.32 için aynı başlangıca sahip üç ayrı kod ve açıklama',()=>{
  const rows=suggestions(shard(8),'851632');
  assert.deepEqual(rows.map(r=>gtipDisplay(r[0])),['8516.32.00.00.11','8516.32.00.00.12','8516.32.00.00.19']);
  assert.match(rows[0][1],/Saç kıvırma/);
  assert.match(rows[2][2],/Berber/);
  assert.equal(suggestions(rows,'851632000019').length,1);
});
test('çay aramasında kısıtlaması, eksik eşleşme ve numara biçimi',()=>{
  assert.equal(suggestions(shard(0),'0',code=>code.startsWith('0902')).length,4);
  assert.equal(suggestions(shard(0),'0901',code=>code.startsWith('0902')).length,0);
  const all=Array.from({length:10},(_,i)=>shard(i)).flat();
  assert.equal(new Set(all.map(r=>r[0])).size,15768);
  assert.ok(all.every(([code,name])=>/^\d{12}$/.test(code)&&name));
});
