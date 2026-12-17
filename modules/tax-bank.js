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
// KEMTV kalem hesabını ürün havuzuna çevirir. Kayıt, makeItem ile yeniden üretildiğinde
// aynı dört vergi tutarını vermiyorsa kabul edilmez; havuz hiçbir zaman farklı tutar üretmez.
const OTHER_KEMT_TAXES=['tkf','emy','trt','kkdf','tutunFon','otherTax','culture'];
const zeroOrBlank=v=>!text(v)||cents(v)===0n;
export function fromKemt(name, row, request, result) {
  const label=text(name);
  if(!label||label.length>120)throw new Error('Havuz için en fazla 120 karakterlik bir ürün adı yazın.');
  if(result?.direction!=='İthalat')throw new Error('Havuza yalnız ithalat yönündeki hesaplar kaydedilir.');
  if(request?.standardImport!==true)throw new Error('Havuza kaydetmek için standart ithalat matrahını açın.');
  if(result.provisionalBasis==='FOB')throw new Error('Yalnız FOB ile yapılan ön hesap havuza kaydedilmez. Kıymet veya CIF girin.');
  if(request.pureSpecific)throw new Error('Salt maktu ÖTV hesabı havuza kaydedilmez.');
  if(text(request.vatExtras)&&cents(request.vatExtras)!==0n)throw new Error('Matraha eklenen diğer giderler havuzda saklanmaz.');
  if(OTHER_KEMT_TAXES.some(key=>!zeroOrBlank(result.fields?.[key])))
    throw new Error('TRT bandrolü, kültür kesintisi veya diğer yükümlülük içeren hesaplar havuza kaydedilmez.');
  const gtip=normalizeTariff(row?.gtip);
  if(!gtip||gtip.replaceAll('.','').length!==12||/^2[24]/.test(gtip))
    throw new Error('Havuz için 12 haneli GTİP gerekli. Alkol ve tütün kaydedilmez.');
  if(!validDate(request.taxDate))throw new Error('Havuz için vergiye esas tarihi girin.');
  if(text(row.unit).toLocaleLowerCase('tr-TR')!=='adet')throw new Error('Havuzdaki ürünler adet birimiyle saklanır.');
  const qty=count(row.quantity);
  const total=cents(result.fields.directValue)??cents(result.fields.cif);
  if(total===null||total<=0n||total%qty!==0n)
    throw new Error('Kıymet adede tam kuruş olarak bölünmeli; havuzda birim kıymet saklanır.');
  const rates=Object.fromEntries(applicable.map(([kind,key])=>{
    const line=result.audit.find(a=>a.key===key);
    const rate=text(line?.rate).replace(',','.');
    if(!line||line.manual||!/^\d{1,8}(?:\.\d{1,8})?$/.test(rate))
      throw new Error(kind+': Havuz için oranla hesaplanmış bir tutar gerekli (doğrudan tutar saklanmaz).');
    return [key,{rate,source:line.rule?.source||'Kullanıcı girişi',since:line.rule?.start||''}];
  }));
  const recipe={id:crypto.randomUUID(),name:label,gtip,date:request.taxDate,unitValue:asTl(total/qty),rates};
  const check=makeItem(recipe,String(qty),recipe.date);
  const differs=applicable.filter(([,key])=>check[key]!==result.fields[key]);
  if(differs.length)throw new Error('Havuzdan yeniden hesap aynı tutarı vermiyor ('+differs.map(([k])=>k).join(', ')+'). Kayıt yapılmadı.');
  return recipe;
}
// KEMT'te Kaydet'e basıldığında çağrılır. Kalemin belgeye kaydını hiçbir durumda engellemez:
// uygun değilse veya depolama okunamıyorsa yalnız nedenini döndürür.
const sameRates=(a,b)=>applicable.every(([,key])=>a.rates[key]?.rate===b.rates?.[key]?.rate);
export function autoPool(name, row, request, result, storage=localStorage) {
  let recipe;
  try {recipe=fromKemt(name,row,request,result);}
  catch(e){return {saved:false,message:'Havuza eklenmedi: '+e.message};}
  try {
    const twin=readBank(storage).find(r=>r.name.toLocaleLowerCase('tr-TR')===recipe.name.toLocaleLowerCase('tr-TR')&&r.date===recipe.date);
    if(twin)return {saved:false,message:twin.unitValue===recipe.unitValue&&sameRates(recipe,twin)
      ?'“'+recipe.name+'” bu tarihle havuzda zaten var.'
      :'Havuzda aynı ad ve tarihli farklı bir kayıt var; eskisi korundu. Değiştirmek için eski kaydı silip kalemi yeniden kaydet.'};
    storeRecipe(recipe,storage);
  } catch(e){return {saved:false,message:'Havuza eklenmedi: '+e.message};}
  return {saved:true,recipe,message:'“'+recipe.name+'” havuza eklendi.'};
}
// Arama için: Türkçe küçük harf + ı/i farkı yok sayılır (AIRWRAP ↔ Airwrap, İPEK ↔ ipek).
const fold=v=>text(v).normalize('NFC').toLocaleLowerCase('tr-TR').replaceAll('ı','i').replace(/\s+/g,' ');
const plainTl=v=>(v/100n).toString()+'.'+(v%100n).toString().padStart(2,'0');
const trDate=d=>d.split('-').reverse().join('.');
// Eşya adı tam eşleşirse havuz kaydını seçer. Aynı adda birden çok tarih varsa vergiye esas tarihe
// ait kayıt, yoksa en yeni kayıt seçilir.
export function findRecipe(entries, name, taxDate='') {
  const key=fold(name);
  if(!key)return null;
  const same=entries.filter(r=>fold(r.name)===key);
  return same.find(r=>r.date===taxDate)??same.sort((a,b)=>b.date.localeCompare(a.date))[0]??null;
}
// Hesap formuna yazılacak değerler. Oranlar yalnız kayıtla aynı vergiye esas tarihte verilir;
// başka tarihte null döner (bilinmeyen oran sıfır sayılmaz). Bandrol ve kesinti doldurulmaz.
export function recipeFill(recipe, {quantity='', taxDate=''}={}) {
  const unit=cents(recipe?.unitValue);
  if(!recipe||unit===null||unit<=0n)throw new Error('Havuz kaydı okunamadı.');
  const qty=/^\d{1,8}$/.test(text(quantity))&&Number(quantity)>=1?text(quantity):'1';
  const date=validDate(taxDate)?taxDate:recipe.date;
  const sameDate=date===recipe.date;
  const rates=sameDate?Object.fromEntries(applicable.map(([,key])=>[key,text(recipe.rates?.[key]?.rate)])):null;
  return {gtip:recipe.gtip,unit:'adet',quantity:qty,unitValue:plainTl(unit),directValue:plainTl(unit*BigInt(qty)),taxDate:date,rates,
    note:sameDate
      ?'Havuzdan dolduruldu: “'+recipe.name+'” ('+trDate(recipe.date)+'). TRT bandrolü ve kültür kesintisini ayrıca belirt, sonra Hesapla’ya bas.'
      :'Havuz kaydı '+trDate(recipe.date)+' tarihli. Oranlar '+trDate(date)+' için doldurulmadı: doğrulanmış kayıt varsa otomatik gelir, yoksa elle gir.'};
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

const BACKUP_FORMAT='saw-gumruk-urun-arsivi';
export const BACKUP_MAX_BYTES=512*1024;
const backupKey=recipe=>recipe.name.trim().normalize('NFC').toLocaleLowerCase('tr-TR')+'\u0000'+recipe.date;
function backupRecipe(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))throw new Error('Ürün kaydı geçersiz.');
  const name=typeof raw.name==='string'?raw.name.trim().normalize('NFC'):'';
  if(!name||name.length>120||/[\u0000-\u001f\u007f]/.test(name))throw new Error('Ürün adı geçersiz.');
  const date=raw.date;
  if(!validDate(date))throw new Error('Hesap tarihi geçersiz.');
  const gtip=typeof raw.gtip==='string'?normalizeTariff(raw.gtip):null;
  if(!gtip||gtip.startsWith('24'))throw new Error('GTİP bu arşiv türüne uygun değil.');
  const value=typeof raw.unitValue==='string'?cents(raw.unitValue):null;
  if(value===null||value<=0n)throw new Error('Birim kıymet geçersiz.');
  const rates=Object.fromEntries(applicable.map(([,key])=>{
    const r=raw.rates?.[key];
    if(typeof r?.rate!=='string'||!/^\d{1,8}(?:\.\d{1,8})?$/.test(r.rate))throw new Error('Vergi oranı geçersiz: '+key+'.');
    const source=typeof r.source==='string'&&r.source.length<=300&&
      (r.source==='Kullanıcı girişi'||/^https:\/\//i.test(r.source))?r.source:'';
    const since=validDate(r.since)&&r.since<=date?r.since:'';
    return [key,{rate:r.rate,source,since}];
  }));
  return {name,gtip,date,unitValue:asTl(value),rates};
}
function validateBackupEntries(entries){
  if(!Array.isArray(entries)||entries.length>LIMIT)throw new Error('Yedek en fazla '+LIMIT+' ürün içermeli.');
  return entries.map((entry,index)=>{
    try{return backupRecipe(entry);}
    catch(e){throw new Error((index+1)+'. ürün: '+e.message);}
  });
}
export function exportBackup(storage=localStorage){
  const entries=validateBackupEntries(readBank(storage));
  if(!entries.length)throw new Error('Yedeklenecek ürün yok.');
  return JSON.stringify({format:BACKUP_FORMAT,version:1,entries},null,2);
}
export function importBackup(raw,storage=localStorage){
  if(typeof raw!=='string'||new TextEncoder().encode(raw).byteLength>BACKUP_MAX_BYTES)throw new Error('Yedek dosyası en fazla 512 KB olabilir.');
  let parsed;
  try {parsed=JSON.parse(raw.replace(/^\uFEFF/,''));}
  catch {throw new Error('Dosya geçerli bir JSON yedeği değil.');}
  if(parsed?.format!==BACKUP_FORMAT||parsed.version!==1)throw new Error('Bu dosya SAW GÜMRÜK ürün arşivi yedeği değil veya sürümü desteklenmiyor.');
  const imported=validateBackupEntries(parsed.entries);
  const current=readBank(storage);
  const seen=new Set(current.map(backupKey));
  const fresh=[];
  for(const recipe of imported){
    const key=backupKey(recipe);
    if(seen.has(key))continue;
    seen.add(key);fresh.push({...recipe,id:crypto.randomUUID()});
  }
  if(current.length+fresh.length>LIMIT)throw new Error('Arşiv sınırı '+LIMIT+' ürün. Hiçbir kayıt değiştirilmedi.');
  if(fresh.length)storage.setItem(KEY,JSON.stringify([...current,...fresh]));
  return {added:fresh.length,skipped:imported.length-fresh.length,total:current.length+fresh.length};
}
