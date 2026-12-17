import { add, decimal as d, divideBy, fixed, max, mul } from './decimal.js';

export const EXCISE_METHOD = 'https://gib.gov.tr/mevzuat/kanun/437/madde/8016';

export function exciseAmounts({base='0',percent='0',units='0',minimum='0',packages='0',specific='0'}){
  const v=(value,label)=>Array.isArray(value)?value:d(value,label);
  const nispi=divideBy(mul(v(base,'ÖTV nispi matrahı'),d(percent,'ÖTV nispi oranı')),100);
  const asgari=mul(v(units,'ÖTV birim miktarı'),d(minimum,'Asgari maktu ÖTV'));
  const maktu=mul(v(packages,'ÖTV maktu birim miktarı'),d(specific,'Maktu ÖTV'));
  return {nispi,asgari,maktu,total:add(max(nispi,asgari),maktu)};
}

export function amountNotes({nispi,asgari,maktu}){
  return 'Nispi '+fixed(nispi)+' TL · Asgari maktu '+fixed(asgari)+' TL · Maktu '+fixed(maktu)+' TL';
}

// Only explicit units are accepted. No GTİP-prefix inference for litres, pure alcohol or package sizes.
export function exciseMeasure(unit,{quantity,litres,pure,degrees}){
  if(unit==='adet'||unit==='gram')return quantity;
  if(unit==='litre'&&litres)return litres;
  if(unit==='saf-litre'&&pure)return pure;
  if(unit==='litre-derece'&&litres&&degrees)return mul(litres,degrees);
  throw new Error('Resmî cetveldeki ÖTV hesaplama birimini seçin.');
}

export const measureLabels=Object.freeze({adet:'adet',gram:'gram',litre:'L','saf-litre':'L saf alkol','litre-derece':'L × derece'});
