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

test('GV ve İGV oranı girildiğinde ithalatta CIF ve ihracatta FOB otomatik matrah olur',()=>{
  const a=calculateItem(item,{cif:'1000',taxes:{gv:{rate:'10'},igv:{rate:'20'}}},'İthalat');
  assert.deepEqual([a.fields.gv,a.fields.igv],['100,00','200,00']);
  const b=calculateItem({...item,fob:'500'},{taxes:{gv:{rate:'10'}}},'İhracat');
  assert.equal(b.fields.gv,'50,00');
  const estimate=calculateItem({...item,fob:'500'},{complete:true,taxes:{gv:{rate:'10'}}},'İthalat');
  assert.deepEqual([estimate.fields.gv,estimate.fields.cif,estimate.fields.value,estimate.fields.tax,estimate.provisionalBasis],['50,00','','','','FOB']);
  const exportEstimate=calculateItem(item,{cif:'800',complete:true,taxes:{gv:{rate:'10'}}},'İhracat');
  assert.deepEqual([exportEstimate.fields.gv,exportEstimate.fields.fob,exportEstimate.fields.value,exportEstimate.provisionalBasis],['80,00','','','CIF']);
});
test('İthalatta sadece FOB ile hesap, navlun ve sigorta yokluğu onaylandığında yapılır',()=>{
  const a=calculateItem({...item,fob:'500'},{zeroCosts:true,taxes:{gv:{rate:'10'}}},'İthalat');
  assert.deepEqual([a.fields.cif,a.fields.gv],['500,00','50,00']);
  assert.throws(()=>calculateItem({...item,fob:'500'},{zeroCosts:true,cif:'600'},'İthalat'),/boş bırakın/);
});

test('standart ithalatta 5.000 CIF + GV ve İGV üzerinden nispi ÖTV ve KDV matrahları',()=>{
  const x=calculateItem(item,{cif:'5000',standardImport:true,complete:true,taxes:{gv:{rate:'5'},igv:{rate:'10'},otvTotal:{rate:'30'},kdv:{rate:'20'}}},'İthalat');
  assert.deepEqual([x.fields.gv,x.fields.igv,x.fields.otvTotal,x.fields.kdv,x.fields.tax,x.fields.value],['250,00','500,00','1725,00','1495,00','3970,00','8970,00']);
  assert.deepEqual(x.audit.map(a=>a.basis),['5000,00','5000,00','5750,00','7475,00']);
});
test('bandrol önce, ÖTV sonra, KDV en son; gider matraha girer ama vergi değildir',()=>{
  const x=calculateItem(item,{cif:'1000',vatExtras:'50',standardImport:true,complete:true,
    taxes:{gv:{rate:'10'},kkdf:{amount:'50'},trt:{rate:'10'},otvTotal:{rate:'10'},kdv:{rate:'20'}}},'İthalat');
  assert.deepEqual([x.fields.trt,x.fields.otvTotal,x.fields.kdv,x.fields.tax],['120,00','132,00','290,40','692,40']);
  assert.deepEqual(x.audit.filter(t=>t.automatic).map(a=>a.basis),['1000,00','1200,00','1320,00','1452,00']);
});
test('tütünde ve ihracatta otomatik nispi zincir kapalı; mevcut manuel matrah korunur',()=>{
  assert.throws(()=>calculateItem({...item,gtip:'2402.20.90.00.18'},{cif:'1000',standardImport:true,taxes:{otvTotal:{rate:'10'}}},'İthalat'),/tütün/i);
  assert.throws(()=>calculateItem({...item,fob:'1000'},{standardImport:true},'İhracat'),/yalnız ithalat/);
  const x=calculateItem(item,{cif:'1000',standardImport:true,taxes:{otvTotal:{rate:'10',base:'1100'},kdv:{rate:'20'}}},'İthalat');
  assert.deepEqual([x.fields.otvTotal,x.fields.kdv],['110,00','222,00']);
  const y=calculateItem({...item,fob:'1000'},{standardImport:true,complete:true,taxes:{kdv:{rate:'20'}}},'İthalat');
  assert.equal(y.fields.kdv,'200,00');assert.equal(y.fields.value,'');assert.equal(y.provisionalBasis,'FOB');
});

test('Dyson Airwrap: doğrudan 11.000 TL kıymetten GV, İGV, ÖTV ve KDV ön hesabı',()=>{
  const dyson={description:'Dyson Airwrap',gtip:'851632',quantity:'1',unit:'adet'};
  const rates={gv:{rate:'2,7'},igv:{rate:'30'},otvTotal:{rate:'6,7'},kdv:{rate:'20'}};
  const x=calculateItem(dyson,{directValue:'11000',standardImport:true,complete:true,taxes:rates},'İthalat');
  assert.deepEqual(x.audit.map(a=>[a.basis,a.amount]),
    [['11000,00','297,00'],['11000,00','3300,00'],['14597,00','978,00'],['15575,00','3115,00']]);
  assert.equal(x.fields.directValue,'11000,00');
  assert.equal(x.knownTax,'7690,00');
  assert.equal(x.directTotal,'18690,00');
  assert.deepEqual([x.fields.fob,x.fields.cif,x.fields.value,x.fields.tax,x.complete,x.provisionalBasis],['','','','',false,'Kıymet']);
  assert.throws(()=>calculateItem(dyson,{directValue:'11000',cif:'11000'},'İthalat'),/birlikte/);
  assert.throws(()=>calculateItem(dyson,{directValue:'11000',standardImport:false,taxes:rates},'İthalat'),/Matrah eksik/);
});
