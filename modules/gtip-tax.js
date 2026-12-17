import { getCustomsRate, getExciseRate, getNispiExcise, getStandardVat, normalizeTariff, validDate } from '../hesaplama.js';
import { exciseGuidance, vatGuidance } from './ithalat-otv-kdv.js';

export function gtipTaxes(code,date){
  let gtip;
  try{gtip=normalizeTariff(code);}catch{return [];}
  if(gtip?.replaceAll('.','').length!==12||!validDate(date))return [];
  const customs=['GV','İGV'].map(key=>getCustomsRate(key,gtip,date)).filter(Boolean);
  const profile=/^2402\.20\.(10\.00\.00|90\.00\.(12|18))$/.test(gtip)?'sigara':/^2203\.00\.(01|09|10)\.00\.00$/.test(gtip)?'bira':null;
  const rule=profile?getExciseRate(profile,date):null;
  const nispi=getNispiExcise(gtip,date);
  const vat=getStandardVat(gtip,date);
  return [...customs,rule?{...rule,kind:'ÖTV',method:profile}:nispi,vat].filter(Boolean);
}
// Otomatik oran verilemeyen ÖTV/KDV için resmî listeye dayalı açıklama ve (varsa) seçenekler.
export function taxGuidance(code,date){
  let gtip;
  try{gtip=normalizeTariff(code);}catch{return [];}
  if(gtip?.replaceAll('.','').length!==12||!validDate(date))return [];
  const have=new Set(gtipTaxes(gtip,date).map(r=>r.kind));
  return [['ÖTV',exciseGuidance(gtip,date)],['KDV',vatGuidance(gtip,date)]].filter(([k,g])=>g&&!have.has(k)).map(([kind,g])=>({kind,...g}));
}
const FILL_KEYS=[['gv','GV'],['igv','İGV'],['otvTotal','ÖTV'],['kdv','KDV']];
const typedValue=value=>String(value??'').trim()!=='';
// KEMT "Oran" kutusuna hangi resmî kaydın yazılabileceğini belirler. Kurallar kemt/calculate.js ile aynıdır:
// kutuda görünen oran, hesabın fiilen uygulayacağı orandır. Karar verilemeyen durumda oran null kalır;
// bilinmeyen oran asla 0 sayılmaz. Resmî kaynaklı gerçek 0 oranı ('0' metni) ise yazılır.
export function tariffRateFill(matches,{standardImport=false,pureSpecific=false,taxes={}}={}){
  return Object.fromEntries(FILL_KEYS.map(([key,kind])=>{
    const rule=matches.find(r=>r.kind===kind);
    let reason=null;
    if(!rule)reason='kayıt yok';
    else if(Object.values(taxes[key]??{}).some(typedValue))reason='manuel giriş';
    else if(key==='otvTotal'&&pureSpecific)reason='salt maktu';
    // Sigara/bira ÖTV'si nispi + asgari maktu + maktu bileşiktir; tek "Oran" kutusu yalnız nispi kısmı gösterirdi.
    else if(key==='otvTotal'&&rule.method!=='nispi')reason='bileşik ÖTV';
    // “ÖTV uygulanmaz” (%0) matrahtan bağımsızdır; standart matrah kapalıyken de yazılır.
    else if(['otvTotal','kdv'].includes(key)&&rule.method==='nispi'&&!standardImport&&!rule.notApplicable)reason='standart ithalat matrahı kapalı';
    return [key,{rate:reason?null:rule.percent,reason,rule:rule??null}];
  }));
}
export function taxRateText(rule){
  if(rule.notApplicable)return rule.kind==='ÖTV'?'uygulanmaz (ÖTV listelerinde yok)':'uygulanmaz (eklerde yok)';
  const n=s=>String(s).replace('.',',');
  return '%'+n(rule.percent)+(rule.minimum?' · asgari maktu '+n(rule.minimum)+' '+rule.unit:'')+
    (rule.specific?' · maktu '+n(rule.specific)+' '+rule.specificUnit:'');
}
export function taxPeriodText(rule){
  return rule.verificationOnly?'Doğrulanmış otomatik kullanım: '+rule.start+' – '+rule.checkedThrough+(rule.verifiedOn?' · son kontrol '+rule.verifiedOn:'') :
    'Yürürlük: '+rule.start+' · otomatik kullanım sınırı: '+rule.checkedThrough;
}
