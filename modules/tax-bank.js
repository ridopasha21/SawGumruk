import { cents, asTl } from '../kemt/model.js';
import { calculateItem } from '../kemt/calculate.js';
import { normalizeTariff, validDate } from '../hesaplama.js';

const KEY='saw-gumruk-tax-recipes-v1', LIMIT=250;
const applicable=[['GV','gv'],['İGV','igv'],['ÖTV','otvTotal'],['KDV','kdv']];
const text=v=>String(v??'').trim();
const count=v=>{
  const s=text(v);
  if(!/^\d{1,8}$/.test(s)||+s<1)throw new Error('Adet pozitif tam sayı olmalı.');
  return BigInt(s);
};
export const todayTR=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul'}).format(new Date());
export function fromGeneral(name, quantity, input, result) {
  const label=text(name);
  if(!label||label.length>120)throw new Error('En fazla 120 karakterlik bir ürün adı yazın.');
  if(!result?.totals||result.preliminary||input.autoTaxBase!=='yes'||input.bandrolMode!=='none'
     ||text(input.taxBaseExtras)&&cents(input.taxBaseExtras)!==0n
     ||result.rows.find(r=>r.key==='Diğer')?.amount!=='0.00')
    throw new Error('Bu sürüm yalnız tamamlanmış, bandrolsüz ve ilave yükümlülüğü olmayan standart nispi hesapları saklar.');
  if(['manualOtvBase','manualKdvBase','manualOtvAmount','manualKdvAmount'].some(k=>text(input[k])))
    throw new Error('Manuel özel matrah veya doğrudan vergi tutarı adede göre otomatik çoğaltılmaz.');
  const gtip=normalizeTariff(input.gtip);
  if(!gtip||!validDate(input.date)||gtip.startsWith('24'))throw new Error('Standart eşya GTİP’i ve vergiye esas tarih gerekli.');
  const rates=Object.fromEntries(applicable.map(([name,key])=>{
    const line=result.rows.find(r=>r.key===name);
    const m=line?.rate.match(/^%(\d+(?:[.,]\d+)?)$/);
    if(!m)throw new Error('Bu vergi hesabında adede göre tekrarlanabilir dört oran bulunamadı.');
    return [key,{rate:m[1].replace(',','.'),source:line.manual?'Kullanıcı girişi':line.source||'',since:line.manual?'':line.start||''}];
  }));
  const amount=cents(input.value), qty=count(quantity);
  if(amount===null||amount<=0n||amount%qty!==0n)
     throw new Error('Kıymet adede tam kuruş olarak bölünmeli; arşivde birim kıymet saklanır.');
  return {id:crypto.randomUUID(),name:label,gtip,date:input.date,unitValue:asTl(amount/qty),rates};
}
export function readBank(storage=localStorage) {
  const raw=storage.getItem(KEY);
  const entries=raw?JSON.parse(raw):[];
  if(!Array.isArray(entries)||entries.length>LIMIT)throw new Error('Kayıtlı hesaplar okunamadı.');
  return entries;
}
export function storeRecipe(recipe, storage=localStorage) {
  const rows=readBank(storage);
  const existing=rows.findIndex(r=>r.name.toLocaleLowerCase('tr-TR')===recipe.name.toLocaleLowerCase('tr-TR')&&r.date===recipe.date);
  if(existing>=0)throw new Error('Bu ürün ve tarih zaten kayıtlı. Değiştirmek için KEMTV listesinden eski kaydı silin.');
  if(rows.length>=LIMIT)throw new Error('Kayıt sınırı (250) doldu.');
  storage.setItem(KEY,JSON.stringify([...rows,recipe]));
}
export function removeRecipe(id,storage=localStorage) {
  storage.setItem(KEY,JSON.stringify(readBank(storage).filter(r=>r.id!==id)));
}
export function makeItem(recipe, quantity, date) {
  if(!recipe)throw new Error('Kayıtlı ürünü seçin.');
  if(!validDate(date)||recipe.date!==date)throw new Error('Bu kayıt seçilen hesap tarihine ait değil. Yeni tarih için oran ve birim kıymeti kontrol edip hesabı yeniden kaydedin.');
  const qty=count(quantity);
  const value=cents(recipe.unitValue);
  if(value===null||value<=0n)throw new Error('Kayıtlı birim kıymet geçersiz.');
  const row={description:recipe.name,gtip:normalizeTariff(recipe.gtip),quantity:String(qty),unit:'adet'};
  const taxes=Object.fromEntries(applicable.map(([,key])=>{
    const rate=text(recipe.rates?.[key]?.rate);
    if(!/^\d{1,8}(?:\.\d{1,8})?$/.test(rate))throw new Error('Kayıtlı oran geçersiz.');
    return [key,{rate}];
  }));
  const request={directValue:asTl(value*qty).replaceAll('.','').replace(',','.'),standardImport:true,complete:true,taxes};
  const result=calculateItem(row,request,'İthalat');
  return {...row,...result.fields,_savedCalc:request,_calcDirection:'İthalat',_bankDate:date};
}
