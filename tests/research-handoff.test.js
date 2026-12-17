import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readResearchHandoff,transferCode} from '../modules/research-handoff.js';

test('only twelve digit codes and a real date are transferred',()=>{
  assert.equal(transferCode('8516.32.00.00.19'),'851632000019');
  assert.deepEqual(readResearchHandoff('?gtip=851632000019&date=2026-12-18'),{gtip:'8516.32.00.00.19',date:'2026-12-18'});
  assert.equal(readResearchHandoff('?gtip=8516.32'),null);
  assert.equal(readResearchHandoff('?gtip=851632000019x'),null);
  assert.deepEqual(readResearchHandoff('?gtip=851632000019&date=2026-02-29'),{gtip:'8516.32.00.00.19',date:null});
});
