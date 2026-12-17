import { validDate } from '../hesaplama.js';

export function transferCode(raw) {
  const digits=String(raw??'').replace(/[.\s]/g,'');
  return /^\d{12}$/.test(digits)?digits:'';
}

export function readResearchHandoff(search) {
  const query=new URLSearchParams(search), gtip=transferCode(query.get('gtip'));
  if(!gtip)return null;
  const date=query.get('date');
  return {gtip:gtip.slice(0,4)+'.'+gtip.slice(4).match(/../g).join('.'),date:validDate(date)?date:null};
}
