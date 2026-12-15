export const LIMIT = 1000;
export const columns = [
  ['description','Eşya cinsi'], ['model','Marka/model'], ['gtip','GTİP'],
  ['quantity','Miktar'], ['unit','Birim'], ['fob','FOB toplamı (TL)'],
  ['cif','CIF toplamı (TL)'], ['tax','Vergi toplamı (TL)'],
  ['value','Gümrüklenmiş değer (TL)'], ['source','Kıymet kaynağı']
];
export const moneyKeys = ['fob','cif','tax','value'];
export function cents(input) {
  let s = String(input ?? '').trim();
  if (!s) return null;
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(s)) s = s.replace(/\./g,'');
  s = s.replace(',','.');
  if (!/^\d{1,13}(\.\d{1,2})?$/.test(s)) throw new Error('TL tutarını kontrol edin (örnek: 1.250,50).');
  const [whole, part=''] = s.split('.');
  return BigInt(whole) * 100n + BigInt(part.padEnd(2,'0'));
}
export function asTl(amount) {
  const whole = (amount/100n).toString().replace(/\B(?=(\d{3})+(?!\d))/g,'.');
  return whole + ',' + (amount%100n).toString().padStart(2,'0');
}
// Excel’in panoya yazdığı tırnaklı TSV; hücre içi sekme/satır sonları korunur.
export function parseTsv(source) {
  if (source.length > 2_000_000) throw new Error('Yapıştırılan veri çok büyük.');
  const input = source.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');
  const table = [];
  let row=[], field='', quoted=false, closed=false;
  function fieldEnd() {row.push(field);field='';closed=false;}
  function rowEnd() {fieldEnd(); if (row.some(v=>v.trim())) table.push(row); row=[];}
  for (let i=0;i<input.length;i++) {
    const c=input[i];
    if (quoted) {
      if(c==='"' && input[i+1]==='"'){field+='"';i++;}
      else if(c==='"'){quoted=false;closed=true;}
      else field+=c;
    } else if(c==='\t') fieldEnd();
    else if(c==='\n') rowEnd();
    else if(closed) throw new Error('Yapıştırılan satırda bozuk tırnak var.');
    else if(c==='"' && field==='') quoted=true;
    else field+=c;
  }
  if(quoted) throw new Error('Yapıştırılan satırdaki tırnak kapanmamış.');
  rowEnd();
  if ((table[0]?.[0] ?? '').trim().toLocaleLowerCase('tr-TR')==='eşya cinsi') table.shift();
  if (!table.length || table.length>LIMIT) throw new Error('1–'+LIMIT+' kalem yapıştırın.');
  return table.map((r,i)=>{
    if (r.length!==columns.length) throw new Error((i+1)+'. veri satırı: 10 sütun olmalı.');
    return Object.fromEntries(columns.map(([key],j)=>[key,r[j].trim()]));
  });
}
export function validate(rows) {
  if (!Array.isArray(rows)||!rows.length||rows.length>LIMIT) throw new Error('1–'+LIMIT+' kalem girin.');
  const sums=Object.fromEntries(moneyKeys.map(k=>[k,{amount:0n,missing:0}]));
  const items=rows.map((r,i)=>{
    const num=i+1;
    const item={};
    for (const [key,label] of columns) {
      const value=String(r[key]??'').trim();
      if(value.length>300) throw new Error(num+'. kalem: '+label+' alanı en fazla 300 karakter olmalı.');
      item[key]=value;
    }
    if(!item.description || !item.unit || !/^\d{1,12}(?:[.,]\d{1,6})?$/.test(item.quantity) || Number(item.quantity.replace(',','.'))===0)
      throw new Error(num+'. kalem: Eşya cinsi, pozitif miktar ve birim gerekli.');
    if(item.gtip && !/^\d{12}$/.test(item.gtip.replace(/\./g,'')))
      throw new Error(num+'. kalem: GTİP alanı 12 haneli olmalı veya boş bırakılmalı.');
    for(const key of moneyKeys) {
      let amount; try {amount=cents(item[key]);}
      catch(err) {throw new Error(num+'. kalem · '+columns.find(x=>x[0]===key)[1]+': '+err.message);}
      if(amount===null) sums[key].missing++;
      else sums[key].amount+=amount;
      item[key]=amount;
    }
    return item;
  });
  return {items,sums};
}
