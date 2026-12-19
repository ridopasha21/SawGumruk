export const LIMIT = 1000;
export const columns = [
  ['description','Eşya cinsi'], ['model','Marka/model'], ['gtip','GTİP'],
  ['quantity','Miktar'], ['unit','Birim'], ['fob','FOB toplamı (TL)'],
  ['cif','CIF toplamı (TL)'], ['tax','Vergi toplamı (TL)'],
  ['value','Gümrüklenmiş değer (TL)'], ['source','Kıymet kaynağı']
];
export const moneyKeys = ['fob','cif','tax','value'];
// Each cell is an actual amount, not an amount competing in an ÖTV calculation.
export const taxColumns = [
  ['gv','Gümrük vergisi (GV)','GV'],
  ['igv','İlave gümrük vergisi (İGV)','İGV'],
  ['tkf','Toplu Konut Fonu (TKF)','TKF'],
  ['emy','Ek mali yükümlülük (EMY)','EMY'],
  ['trt','TRT bandrolü','TRT'],
  ['otvTotal','ÖTV toplamı','ÖTV'],
  ['kdv','Katma değer vergisi (KDV)','KDV'],
  ['kkdf','Kaynak Kullanımını Destekleme Fonu (KKDF)','KKDF'],
  ['tutunFon','Tütün fonu','Tütün fonu'],
  ['otherTax','Diğer vergiler / yükümlülükler','Diğer'],
  ['culture','Kültür kesintisi','Kültür kesintisi']
];
export const legacyTaxColumns=taxColumns.filter(([k])=>k!=='culture');
export const extendedColumns = [...columns, ...legacyTaxColumns];
const validationColumns=[...columns,...taxColumns];
const templateBasic=columns.filter(([key])=>key!=='source');
export const kemtTaxColumns=['gv','igv','otvTotal','kdv','trt','culture'].map(key=>taxColumns.find(([k])=>k===key));
export const templateColumns=[...templateBasic,...kemtTaxColumns];
const legacyExcise = [['otvFixed','ÖTV (maktu)'],['otvApplied','ÖTV (uygulanan nispi/asgari)']];
const legacyInputColumns = [...columns,...legacyTaxColumns.flatMap(entry=>entry[0]==='otvTotal'?legacyExcise:[entry])];
export function exciseInput(row) {
  const unified=cents(row.otvTotal);
  if(unified!==null)return {amount:unified,partial:false};
  const legacy=[cents(row.otvFixed),cents(row.otvApplied)].filter(value=>value!==null);
  return {amount:legacy.length?legacy.reduce((a,b)=>a+b,0n):null,partial:legacy.length===1};
}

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
    const schema=[templateBasic,columns,templateColumns,[...templateBasic,...legacyTaxColumns],extendedColumns,legacyInputColumns].find(entries=>entries.length===r.length);
    if (!schema) throw new Error((i+1)+'. veri satırı: 9, 10, 15, 19, 20 veya 21 sütun olmalı.');
    return Object.fromEntries(schema.map(([key],j)=>[key,r[j].trim()]));
  });
}
export function validate(rows) {
  if (!Array.isArray(rows)||!rows.length||rows.length>LIMIT) throw new Error('1–'+LIMIT+' kalem girin.');
  const afterBlanks=rows.map((row,i)=>({row,num:i+1}))
    .filter(({row})=>[...validationColumns,...legacyExcise].some(([key])=>String(row[key]??'').trim()));
  if(!afterBlanks.length) throw new Error('En az bir dolu kalem girin.');
  const subtotal = () => ({amount:0n,missing:0,entered:0});
  const sums=Object.fromEntries(moneyKeys.map(k=>[k,subtotal()]));
  const byTax=Object.fromEntries(taxColumns.map(([k])=>[k,subtotal()]));
  let unallocated=0n;
  const items=afterBlanks.map(({row:r,num})=>{
    const item={num};
    for (const [key,label] of validationColumns) {
      const value=String(r[key]??'').trim();
      if(value.length>300) throw new Error(num+'. kalem: '+label+' alanı en fazla 300 karakter olmalı.');
      item[key]=value;
    }
    if(!item.description || !item.unit || !/^\d{1,12}(?:[.,]\d{1,6})?$/.test(item.quantity) || Number(item.quantity.replace(',','.'))===0)
      throw new Error(num+'. kalem: Eşya cinsi, pozitif miktar ve birim gerekli.');
    const gtip=item.gtip.replace(/\./g,'');
    if(item.gtip && !/^(?:\d{6}|\d{8}|\d{10}|\d{12})$/.test(gtip))
      throw new Error(num+'. kalem: Tarife no 6, 8, 10 veya 12 haneli olmalı ya da boş bırakılmalı.');
    try {item.directValue=cents(r.directValue);}
    catch(err) {throw new Error(num+'. kalem · Kıymet: '+err.message);}
    item.shortGtip=Boolean(gtip && gtip.length<12);
    item.calculated=Boolean(r._savedCalc);
    item.bankDate=typeof r._bankDate==="string"?r._bankDate:"";
    const readMoney=(key,label)=>{
      try {return cents(item[key]);}
      catch(err) {throw new Error(num+'. kalem · '+label+': '+err.message);}
    };
    const addSum=(sum,amount,partial=false)=>{
      if(amount!==null) {sum.entered++;sum.amount+=amount;}
      if(amount===null || partial) sum.missing++;
    };
    for(const [key,label] of columns) {
      if(!moneyKeys.includes(key)||key==='tax') continue;
      item[key]=readMoney(key,label);
      addSum(sums[key],item[key]);
    }
    const stated=readMoney('tax','Vergi toplamı');
    let knownTax=0n, knownCount=0, knownLegacyCount=0;
    item.taxes={};
    for(const [key,label] of taxColumns) {
      let amount,partial=false;
      if(key==='otvTotal'){
        try { ({amount,partial}=exciseInput(r)); }
        catch(err) {throw new Error(num+'. kalem · ÖTV toplamı: '+err.message);}
        item.otvPartial=partial;
      } else amount=readMoney(key,label);
      item.taxes[key]=amount;
      addSum(byTax[key],amount,partial);
      if(amount!==null){knownTax+=amount;if(!partial&&kemtTaxColumns.some(([k])=>k===key))knownCount++;if(!partial&&key!=='culture')knownLegacyCount++;}
      delete item[key];
    }
    if(stated!==null && (stated<knownTax || ((knownCount===kemtTaxColumns.length||knownLegacyCount===legacyTaxColumns.length) && stated!==knownTax)))
      throw new Error(num+'. kalem: Vergi toplamı ile vergi türlerinin toplamı uyuşmuyor.');
    item.tax=stated ?? (Object.values(item.taxes).some(amount=>amount!==null) ? knownTax : null);
    item.taxPartial=stated===null && item.tax!==null && (item.calculated || (knownCount<kemtTaxColumns.length && knownLegacyCount<legacyTaxColumns.length));
    item.unallocatedTax=stated===null?0n:stated-knownTax;
    unallocated+=item.unallocatedTax;
    addSum(sums.tax,item.tax,item.taxPartial);
    return item;
  });
  return {items,sums,byTax,unallocated};
}

// Reporting only: a direct value is not automatically the statutory CIF/FOB.
export function reportTotals(items,direction) {
  const provisional={amount:0n,missing:0,entered:0};
  const basisKey=direction==='İhracat'?'fob':'cif';
  const unchecked=items.map(row=>
    row[basisKey]===null || row.directValue!==null || row.tax===null || row.taxPartial ||
    row.otvPartial || (!row.calculated && kemtTaxColumns.some(([key])=>row.taxes[key]===null)) ||
    row.unallocatedTax>0n || row.value===null || row.value!==row[basisKey]+row.tax);
  for(const row of items) {
    if(row.directValue===null || row[basisKey]!==null || row.value!==null)continue;
    if(row.tax===null){provisional.missing++;continue;}
    provisional.entered++;
    provisional.amount+=row.directValue+row.tax;
  }
  return {provisional,unchecked,firstUnchecked:unchecked.indexOf(true),basisKey};
}

export function primaryTaxes(item) {
  const taxes=item.taxes;
  return {
    gv:{amount:taxes.gv},igv:{amount:taxes.igv},
    otv:{amount:taxes.otvTotal,partial:item.otvPartial},
    kdv:{amount:taxes.kdv},trt:{amount:taxes.trt},culture:{amount:taxes.culture},tax:{amount:item.tax,partial:item.taxPartial}
  };
}
