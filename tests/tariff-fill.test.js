import {test} from 'node:test';
import assert from 'node:assert/strict';
import {gtipTaxes,tariffRateFill} from '../modules/gtip-tax.js';
import {calculateItem} from '../kemt/calculate.js';

const date='2026-12-16';
const air={description:'Airwrap test',gtip:'851632000019',quantity:'1',unit:'adet'};
const base={cif:'11000',useTariff:true,taxDate:date,taxes:{trt:{amount:'0'},culture:{amount:'0'}}};
const rates=(gtip,d=date)=>gtipTaxes(gtip,d);
const rateOf=fills=>Object.fromEntries(Object.entries(fills).map(([k,v])=>[k,v.rate]));

test('Airwrap, standart ithalat açık: dört resmî oran kutuya yazılır',()=>{
  const fills=tariffRateFill(rates(air.gtip),{standardImport:true,taxes:{}});
  assert.deepEqual(rateOf(fills),{gv:'2.7',igv:'30',otvTotal:'6.7',kdv:'20'});
});

test('Airwrap, standart ithalat kapalı: hesabın uygulamayacağı ÖTV ve KDV oranı kutuya yazılmaz',()=>{
  const fills=tariffRateFill(rates(air.gtip),{standardImport:false,taxes:{}});
  assert.deepEqual(rateOf(fills),{gv:'2.7',igv:'30',otvTotal:null,kdv:null});
  assert.equal(fills.otvTotal.reason,'standart ithalat matrahı kapalı');
  assert.equal(fills.kdv.reason,'standart ithalat matrahı kapalı');
});

test('değişmez: kutuda oran görünüyorsa hesap o vergiyi uygular; görünmüyorsa uygulamaz',()=>{
  for(const standardImport of [true,false]){
    const fills=tariffRateFill(rates(air.gtip),{standardImport,taxes:{}});
    const result=calculateItem(air,{...base,standardImport},'İthalat');
    for(const key of ['gv','igv','otvTotal','kdv']){
      const applied=result.fields[key]!=='';
      assert.equal(fills[key].rate!==null,applied,key+' · standardImport='+standardImport);
    }
  }
});

test('sigara ve bira ÖTV’si bileşiktir: tek oran kutusuna yalnız nispi yüzde yazılmaz',()=>{
  for(const [gtip,extra] of [['240220900018',{exciseCount:'20',exciseRetail:'100'}],
                             ['220300010000',{exciseAbv:'5',exciseLitres:'1',exciseImportBase:'100'}]]){
    const matches=rates(gtip);
    const otv=matches.find(r=>r.kind==='ÖTV');
    assert.ok(otv&&otv.percent&&otv.minimum,gtip+' için bileşik ÖTV kaydı beklenir');
    const fills=tariffRateFill(matches,{standardImport:false,taxes:{}});
    assert.equal(fills.otvTotal.rate,null);
    assert.equal(fills.otvTotal.reason,'bileşik ÖTV');
    // Tutar yine de ayrı alanlardan, üç bileşenle hesaplanır.
    const result=calculateItem({...air,gtip},{...base,...extra},'İthalat');
    assert.notEqual(result.fields.otvTotal,'');
  }
});

test('manuel giriş (oran, matrah veya tutar) otomatik oranı ezmez; salt maktu ÖTV kutusunu boş bırakır',()=>{
  const matches=rates(air.gtip);
  for(const typed of [{rate:'5'},{base:'100'},{amount:'0'}]){
    const fills=tariffRateFill(matches,{standardImport:true,taxes:{gv:typed}});
    assert.equal(fills.gv.rate,null);
    assert.equal(fills.gv.reason,'manuel giriş');
    assert.equal(fills.igv.rate,'30');
  }
  const pure=tariffRateFill(matches,{standardImport:true,pureSpecific:true,taxes:{}});
  assert.equal(pure.otvTotal.rate,null);
  assert.equal(pure.otvTotal.reason,'salt maktu');
  assert.equal(pure.kdv.rate,'20');
});

test('kayıt yoksa oran boş kalır; kaynaklı gerçek %0 ise yazılır; bilinmeyen oran sıfır sayılmaz',()=>{
  const none=tariffRateFill(rates(air.gtip,'2027-01-01'),{standardImport:true,taxes:{}});
  for(const key of ['gv','igv','otvTotal','kdv']){
    assert.equal(none[key].rate,null,key);
    assert.equal(none[key].reason,'kayıt yok');
  }
  // 9504.50: resmî D.Ü. GV oranı %0'dır (kaynaklı). ÖTV (IV sayılı liste 95.04) ve KDV (genel oran) GİB listelerinden %20.
  const sourcedZero=tariffRateFill(rates('950450000000'),{standardImport:true,taxes:{}});
  assert.equal(sourcedZero.gv.rate,'0');
  assert.equal(sourcedZero.igv.rate,'20');
  assert.equal(sourcedZero.otvTotal.rate,'20');
  assert.equal(sourcedZero.kdv.rate,'20');
  // Dizüstü bilgisayar: ÖTV listelerde yok → kaynaklı %0 (“uygulanmaz”), standart matrah kapalıyken de yazılır.
  const laptop=tariffRateFill(rates('847130000000'),{standardImport:false,taxes:{}});
  assert.equal(laptop.otvTotal.rate,'0');
  assert.equal(laptop.otvTotal.rule.notApplicable,true);
  assert.equal(laptop.kdv.rate,null);
  assert.equal(laptop.kdv.reason,'standart ithalat matrahı kapalı');
  assert.deepEqual(tariffRateFill([],{taxes:{}}).gv,{rate:null,reason:'kayıt yok',rule:null});
});
