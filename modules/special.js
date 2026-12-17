import { exciseAmounts, amountNotes, exciseMeasure, measureLabels } from './excise.js';
import { decimal as d, divideBy, fixed, mul } from './decimal.js';

export const TEA_SOURCE='https://ticaret.gov.tr/data/68d2951f13b876c2509a480b/rejim%202026%20%2827-08-2026%29.zip';
// 17.12.2026: 3350 konsolide I sayılı Liste 9. fasıl satır 12–15 ve dipnot 3–8 ile doğrulandı (bkz. data/rates.js).
export const TEA_WINDOW=Object.freeze({start:'2026-08-27',checkedThrough:'2026-12-31',verifiedOn:'2026-12-17'});
export const OTV_UNITS='https://gib.gov.tr/mevzuat/kanun/437/madde/8010';
export const OTV_METHOD='https://gib.gov.tr/mevzuat/kanun/437/madde/8016';
export const PASSENGERS='https://ticaret.gov.tr/gumruk-islemleri/sikca-sorulan-sorular/bireysel/yolcu-muafiyetleri';
export const TEA_ROWS=Object.freeze([["0902.10.00.00.00",12,"3","8686"],["0902.20.00.00.00",13,"4","4712"],["0902.30.00.00.00",14,"5, 7","10125"],["0902.40.00.00.00",15,"5, 8","3620"]].map(([gtip,row,note,emy])=>Object.freeze({gtip,row,note,emy})));
const present=v=>String(v??'').trim()!=='';
export function specialQuantity(input,profile,unit){
 const qty=d(input.quantity,'Miktar',{positive:true,integer:unit==='adet'||unit.startsWith('şişe')});
 if(profile!=='sigara'||!['pack','carton'].includes(input.cigUnit))return qty;
 const perPack=d(input.cigPerPack,'Paketteki sigara adedi',{positive:true,integer:true});
 return input.cigUnit==='pack'?mul(qty,perPack):mul(mul(qty,perPack),d(input.cigPacks,'Kartondaki paket adedi',{positive:true,integer:true}));
}
export function teaLevy({date,teaFx,teaFxDate,teaGtip,teaFxSource},kg){
 const rule=TEA_ROWS.find(r=>r.gtip===teaGtip);
 if(!rule||!date||date<TEA_WINDOW.start||date>TEA_WINDOW.checkedThrough||!present(teaFx))return null;
 if(!/^\d{4}-\d{2}-\d{2}$/.test(teaFxDate??'')||teaFxDate>date||new Date(teaFxDate).toISOString().slice(0,10)!==teaFxDate||!present(teaFxSource))
   throw new Error('Çay EMY için geçerli TCMB kur tarihi ve kaynak notu gerekli.');
 const usd=divideBy(mul(kg,d(rule.emy)),1000);
 const rate=d(teaFx,'USD/TL kuru',{positive:true});
 return {amount:fixed(mul(usd,rate)),basis:fixed(kg,4)+' kg',rate:rule.emy+' USD/ton',
  ...TEA_WINDOW,verificationOnly:true,authority:'3350 sayılı Karar, I sayılı Liste · 9. Fasıl · satır '+rule.row+' · dipnot '+rule.note,
  source:TEA_SOURCE,notes:fixed(usd)+' USD × '+teaFx+' TL · '+teaFxDate+' · '+String(teaFxSource).slice(0,160)};
}
export function confirmedExcise(input,{profile,quantity,litres,pure,degrees,customsValue,gtip}){
 if(input.useSpecialOtv!=='yes')return null;
 if(profile==='cay'||profile==='kagit')throw new Error('Bu tür için III sayılı liste yardımcı hesabı çalıştırılmaz.');
 if(!input.specialGtip||!gtip||gtip.replace(/\./g,'').length!==12)throw new Error('Yardımcı ÖTV hesabı için doğrulanmış 12 haneli GTİP girin.');
 const alcohol=!!litres;
 if(alcohol&&!/^(2203|2204|2205|2206|2207|2208)\./.test(gtip) || !alcohol&&!/^24(01|02|03)\./.test(gtip))
  throw new Error('GTİP, seçilen alkol/tütün grubuyla uyuşmuyor.');
 if(!present(input.specialPct)||!present(input.specialMin)||!present(input.specialSource)||!present(input.specialSince))
  throw new Error('Nispi oranı, asgari maktu tutarı, kaynak ve yürürlük tarihini girin. Sıfırsa 0 yazın.');
 const start=input.specialSince;
 if(!/^\d{4}-\d{2}-\d{2}$/.test(start)||start>input.date||new Date(start).toISOString().slice(0,10)!==start)
  throw new Error('Girilen ÖTV yürürlük tarihi vergiye esas tarihten sonra olamaz.');
 const pct=d(input.specialPct,'ÖTV nispi oranı'), min=d(input.specialMin,'Asgari maktu ÖTV');
 const unit=input.specialUnit;
 if(!(alcohol?['litre','saf-litre','litre-derece']:profile==='sigara'||profile==='makaron'?['adet']:['gram']).includes(unit))
   throw new Error('Asgari maktu ÖTV için resmî listedeki ölçü birimini seçin.');
 const units=exciseMeasure(unit,{quantity,litres,pure,degrees});
 let specific='0',packs='0';
 if(!alcohol){
   if(!present(input.specialFixed))throw new Error('Tütün için maktu tutarı girin (yoksa 0).');
   specific=input.specialFixed;
   if(d(specific,'Maktu ÖTV')[0]>0n){
     packs=divideBy(quantity,profile==='sigara'?20:50);
   }
 }
 const zeroPct=pct[0]===0n;
 const base=zeroPct?d('0'):d(alcohol?input.specialBase:input.retail,alcohol?'ÖTV hariç ithalat KDV matrahı':'Toplam perakende satış fiyatı',{positive:true});
 if(alcohol&&!zeroPct&&base[0]*customsValue[1]<customsValue[0]*base[1])
   throw new Error('Bu pilotta ÖTV matrahı gümrük kıymetinden küçük olamaz.');
 const amounts=exciseAmounts({base,percent:input.specialPct,units,minimum:input.specialMin,packages:packs,specific});
 return {key:'ÖTV',label:'ÖTV (kullanıcı doğrulamasıyla)',amount:fixed(amounts.total),
  basis:(zeroPct?'':fixed(base)+' TL '+(alcohol?'ÖTV hariç KDV matrahı':'toplam PSF')+' · ')+fixed(units,4)+' '+measureLabels[unit],
  rate:'%'+input.specialPct+' · '+input.specialMin+' TL/'+measureLabels[unit]+(specific!=='0'?' · '+specific+' TL/ambalaj':''),
  manual:true,manualDate:input.date,start,authority:'4760 sayılı Kanun m.11–12',legalSource:OTV_UNITS,
  notes:'Oran kaynağı (kullanıcı girişi): '+String(input.specialSource).slice(0,170)+' · yürürlük: '+start+' · '+amountNotes(amounts)};

}
export function passengerInfo(profile,{quantity,litres,degrees}){
 if(profile==='cay'||profile==='sigara'||profile==='sarmalik'||profile==='pipo'){
  const [limit,unit]=profile==='cay'?['1','kg']:profile==='sigara'?['600','adet']:['250','gram'];
  return {limit,unit,amount:fixed(quantity,3),within:quantity[0]<=BigInt(limit)*quantity[1],adult:profile!=='cay'};
 }
 if(litres&&degrees){
  const limit=degrees[0]>22n*degrees[1]?'1':'2';
  return {limit,unit:'L',amount:fixed(litres,4),within:litres[0]<=BigInt(limit)*litres[1],adult:true};
 }
 return null;
}

