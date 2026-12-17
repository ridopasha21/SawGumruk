import { getCustomsRate, getExciseRate, getNispiExcise, getStandardVat, normalizeTariff, validDate } from '../hesaplama.js';

export function gtipTaxes(code,date){
  let gtip;
  try{gtip=normalizeTariff(code);}catch{return [];}
  if(gtip?.replaceAll('.','').length!==12||!validDate(date))return [];
  const customs=['GV','İGV'].map(key=>getCustomsRate(key,gtip,date)).filter(Boolean);
  const profile=/^2402\.20\.(10\.00\.00|90\.00\.(12|18))$/.test(gtip)?'sigara':/^2203\.00\.(01|09|10)\.00\.00$/.test(gtip)?'bira':null;
  const rule=profile?getExciseRate(profile,date):null;
  const nispi=getNispiExcise(gtip,date);
  return [...customs,...(rule?[{...rule,kind:'ÖTV',method:profile}]:nispi?[nispi,getStandardVat(gtip,date)]:[])];
}
export function taxRateText(rule){
  const n=s=>String(s).replace('.',',');
  return '%'+n(rule.percent)+(rule.minimum?' · asgari maktu '+n(rule.minimum)+' '+rule.unit:'')+
    (rule.specific?' · maktu '+n(rule.specific)+' '+rule.specificUnit:'');
}
export function taxPeriodText(rule){
  return rule.verificationOnly?'Pilot doğrulama aralığı: '+rule.start+' – '+rule.checkedThrough :
    'Yürürlük: '+rule.start+' · otomatik kullanım sınırı: '+rule.checkedThrough;
}
