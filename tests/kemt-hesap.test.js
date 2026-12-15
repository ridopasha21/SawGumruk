import {test} from 'node:test';
import assert from 'node:assert/strict';
import {calculateItem} from '../kemt/calculate.js';

const item={description:'Test eşyası',quantity:'2',unit:'adet'};
test('ithalatta 2 × birim FOB, navlun/sigorta, oran, kullanıcı KDV matrahı ve nihai tutar',()=>{
  const v=calculateItem(item,{unitFob:'500',freight:'30',insurance:'20',complete:true,
    taxes:{gv:{rate:'10', useValue:true},kdv:{rate:'20',base:'1155'}}},'İthalat');
  assert.deepEqual([v.fields.fob,v.fields.cif,v.fields.gv,v.fields.kdv,v.fields.tax,v.fields.value],
    ['1000,00','1050,00','105,00','231,00','336,00','1386,00']);
});
test('ihracatta CIF değil FOB kullanılır ve sıfır açık giriş olur',()=>{
  const v=calculateItem({...item,fob:'100'},{cif:'200',complete:true,taxes:{gv:{amount:'0'}}},'İhracat');
  assert.equal(v.fields.cif,'');assert.equal(v.fields.tax,'0,00');assert.equal(v.fields.value,'100,00');
});
test('eksik vergi onayı nihai tutarı engeller ve KDV matrahı uydurulmaz',()=>{
  const v=calculateItem(item,{cif:'100',taxes:{gv:{amount:'20'}}},'İthalat');
  assert.equal(v.fields.value,'');assert.equal(v.fields.tax,'');assert.equal(v.fields.gv,'20,00');
  assert.throws(()=>calculateItem(item,{cif:'100',taxes:{kdv:{rate:'20'}}},'İthalat'),/Matrah eksik/);
  assert.throws(()=>calculateItem(item,{cif:'100',taxes:{kdv:{rate:'20',useValue:true}}},'İthalat'),/açıkça/);
  assert.throws(()=>calculateItem(item,{cif:'100',complete:true},'İthalat'),/en az bir vergi/);
});
test('çift CIF girdisi ve çift vergi girdisi reddedilir',()=>{
  assert.throws(()=>calculateItem(item,{unitFob:'100',cif:'210',freight:'10',insurance:'0'},'İthalat'),/ikisini birden/);
  assert.throws(()=>calculateItem(item,{unitFob:'100',freight:'10'},'İthalat'),/FOB, navlun ve sigorta/);
  assert.throws(()=>calculateItem(item,{cif:'100',taxes:{gv:{amount:'20',rate:'20',base:'100'}}},'İthalat'),/Ya doğrudan/);
});
