import { asTl, cents } from '../kemt/model.js';
export const COLUMNS=[['name','Eşya cinsi'],['gtip','GTİP'],['date','Tarih'],['fob','FOB (TL)'],['cif','CIF (TL)'],['value','Kıymet (TL)']];
export const TAXES=[['GV','GV'],['İGV','İGV'],['ÖTV','ÖTV'],['KDV','KDV'],['Bandrol','TRT bandrolü'],['Diğer','Diğer']];
export const hasInput=v=>String(v??'').trim()!=='';
export function moneyInput(v){
  const n=cents(v);
  return n===null?'':(n/100n)+'.'+(n%100n).toString().padStart(2,'0');
}
export const formatMoney=v=>v===null||v===undefined?'-':asTl(v)+' TL';
export function rowAmounts(r){
  const out={};
  for(const [key] of TAXES)out[key]=cents(r?.rows.find(row=>row.key===key)?.amount);
  out.tax=cents(r?.totals?.tax);out.total=cents(r?.totals?.customsValueWithTax);
  return out;
}
export function aggregate(results){
  const aggregate={};
  for(const r of results){
    for(const [key,c] of Object.entries(rowAmounts(r))){
      if(c!==null)aggregate[key]=(aggregate[key]??0n)+c;
    }
  }
  if(results.some(r=>!r?.totals)){aggregate.tax=null;aggregate.total=null;}
  return aggregate;
}
export function readSheet(text,today){
  if(text.length>2_000_000)throw new Error('Tablo çok büyük.');
  const rows=[];let row=[],cell='',quoted=false,closed=false;
  const push=()=>{row.push(cell.trim());cell='';closed=false;};
  const end=()=>{push();if(row.some(Boolean))rows.push(row);row=[];};
  const src=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
  for(let i=0;i<src.length;i++){
    const ch=src[i];
    if(quoted){if(ch==='"'&&src[i+1]==='"'){cell+='"';i++;}else if(ch==='"'){quoted=false;closed=true;}else cell+=ch;}
    else if(ch==='\t')push();
    else if(ch==='\n')end();
    else if(ch==='"'&&!cell&&!closed)quoted=true;
    else if(closed||ch==='"')throw new Error('Excel hücresinde tırnak biçimi hatalı.');
    else cell+=ch;
  }
  if(quoted)throw new Error('Excel hücresindeki tırnak kapanmadı.');
  end();
  if(rows[0]?.[0].toLocaleLowerCase('tr-TR')==='eşya cinsi')rows.shift();
  if(!rows.length||rows.length>1000)throw new Error('1–1.000 kalem yapıştırın.');
  return rows.map((items,i)=>{
    if(items.length!==5)throw new Error((i+1)+'. satır 5 sütun olmalı.');
    const [name,gtip,d,fob,cif]=items;
    const date=d.includes('.')?d.split('.').reverse().join('-'):(d||today);
    if(name.length>150||gtip.length>20)throw new Error((i+1)+'. satırdaki eşya adı veya GTİP çok uzun.');
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)throw new Error((i+1)+'. satırdaki tarih geçersiz.');
    moneyInput(fob);moneyInput(cif);
    return {name,gtip,date,fob,cif};
  });
}
