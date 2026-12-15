import { LIMIT, asTl, cents, columns, extendedColumns, moneyKeys, parseTsv, taxColumns, validate } from './model.js';
import { calculateItem } from './calculate.js';

const $=id=>document.getElementById(id);
const tag=(type,text='')=>Object.assign(document.createElement(type),{textContent:text});
let rows=[];
let showTaxes=false;
let activeRow=null;
const status=text=>$('status').textContent=text;
function resetSummary() {
  $('screen-summary').replaceChildren(tag('p','Önizlemeyi güncelleyerek tüm kalemlerin toplamını görün.'));
}
function applyFilter() {
  const query=$('filter').value.trim().toLocaleLowerCase('tr-TR');
  let visible=0;
  const rendered=$('editor').querySelectorAll('tbody tr');
  rows.forEach((row,i)=>{
    const match=!query || ['description','model','gtip'].some(key=>String(row[key] ?? '').toLocaleLowerCase('tr-TR').includes(query));
    rendered[i].hidden=!match;
    if(match) visible++;
  });
  $('sheet-count').textContent=rows.length+' kalem';
  $('filter-status').textContent=query ? visible+' / '+rows.length+' kalem görünüyor. Belgeye tümü alınır.' : '';
}
function invalidate() {
  $('document').hidden=true;
  resetSummary();
  status('Kalemler değişti. Yazdırmadan önce önizlemeyi güncelleyin.');
}
function makeHeader(table, editor=false) {
  const tr=tag('tr');
  tr.append(tag('th','No'));
  const schema=editor && showTaxes ? extendedColumns : columns;
  for(const [key,title] of schema) tr.append(tag('th',!editor&&key==='tax' ? 'Vergi toplamı ve türleri (TL)' : title));
  if(editor) tr.append(tag('th','İşlem'));
  for(const th of tr.children) th.scope='col';
  if(!editor) {
    const groups=tag('tr');groups.className='doc-groups';
    for(const [label,count] of [['Eşya kimliği',4],['Miktar',2],['Kıymet ve vergiler (TL)',4],['Dayanak',1]]) {
      const cell=tag('th',label);cell.colSpan=count;cell.scope='colgroup';groups.append(cell);
    }
    table.append(groups);
  }
  table.append(tr);
}
function editor() {
  const table=tag('table'),head=tag('thead'),body=tag('tbody');
  makeHeader(head,true);
  rows.forEach((row,i)=>{
    const tr=tag('tr');tr.append(tag('td',i+1));
    for (const [key,label] of (showTaxes ? extendedColumns : columns)) {
      const td=tag('td'), input=tag('input');
      input.value=row[key]??'';input.maxLength=300;
      input.setAttribute('aria-label',(i+1)+'. kalem '+label);
      if(moneyKeys.includes(key)||taxColumns.some(([k])=>k===key)||key==='quantity') input.inputMode='decimal';
      input.addEventListener('input',()=>{
        row[key]=input.value;
        if(row._savedCalc && key!=='source' && key!=='model') {row._calcStale=true;(row._editedKeys??=new Set()).add(key);}
        invalidate();
      });
      td.append(input);tr.append(td);
    }
    const td=tag('td'),button=tag('button','Sil'),calc=tag('button','Hesapla');
    calc.type='button';calc.setAttribute('aria-label',(i+1)+'. kalemi hesapla');
    calc.addEventListener('click',()=>openCalculator(row,i+1));
    button.type='button';button.setAttribute('aria-label',(i+1)+'. kalemi sil');
    button.addEventListener('click',()=>{rows.splice(i,1);editor();invalidate();});
    td.append(calc,button);tr.append(td);body.append(tr);
  });
  table.classList.toggle('tax-expanded',showTaxes);
  table.append(head,body);$('editor').replaceChildren(table);applyFilter();
}
function show() {
  try {
    const direction=$('direction').value;
    const stale=rows.findIndex(row=>row._savedCalc && (row._calcStale || row._calcDirection!==direction));
    if(stale>=0)throw new Error((stale+1)+'. kalemin girdisi veya işlem yönü değişti. Satırdan yeniden hesaplayın.');
    const {items,sums,byTax,unallocated}=validate(rows);
    const meta=$('metadata');meta.replaceChildren();
    const dateText=id=>$(id).value?$(id).value.split('-').reverse().join('.'):'—';
    for(const [label,value] of [['Belge no',$('doc-no').value.trim()||'—'],['Olay tarihi',dateText('event-date')],
      ['Tespit tarihi',dateText('detection-date')],['Gümrük birimi',$('office').value.trim()||'—'],['İşlem yönü',direction],['Eşya kalemi',items.length]])
      meta.append(tag('dt',label),tag('dd',value));
    const head=$('lines').tHead,body=$('lines').tBodies[0], summary=$('summary');
    const taxSummary=$('tax-summary');
    $('notes-text').textContent=$('notes').value.trim();
    $('doc-notes').hidden=!$('notes-text').textContent;
    head.replaceChildren();makeHeader(head);body.replaceChildren();summary.replaceChildren();taxSummary.replaceChildren();
    items.forEach((row,i)=>{
      const tr=tag('tr'); tr.append(tag('td',i+1));
      for(const [key] of columns) {
        const amount=moneyKeys.includes(key);
        const td=tag('td',amount ? (row[key]===null?'—':asTl(row[key])) : (row[key]||'—'));
        if(amount) td.className='amount';
        if(key==='gtip' && row.shortGtip) td.append(tag('small',' (kısa tarife no)'));
        if(key==='tax') {
          if(row.taxPartial) td.append(tag('small',' Kısmi'));
          const breakout=taxColumns.filter(([k])=>row.taxes[k]!==null && row.taxes[k]!==0n)
            .map(([k,,short])=>short+' '+asTl(row.taxes[k]));
          if(row.unallocatedTax>0n) breakout.push('Ayrılmamış '+asTl(row.unallocatedTax));
          if(row.calculated) breakout.push('Koşullu hesap');
          if(breakout.length) {
            const details=tag('small',breakout.join(' · '));
            details.className='row-tax-details';
            td.append(details);
          }
        }
        tr.append(td);
      }
      body.append(tr);
    });
    const describe=({amount,missing,entered})=> !entered ? '— (tutar girilmedi)' :
      asTl(amount)+' TL'+(missing ? ' (kısmi; '+missing+' kalem eksik)' : '');
    for(const [key,title] of columns.filter(([key])=>moneyKeys.includes(key))) {
      summary.append(tag('dt',title),tag('dd',describe(sums[key])));
    }
    for(const [key,title] of taxColumns) {
      taxSummary.append(tag('dt',title),tag('dd',describe(byTax[key])));
    }
    if(unallocated>0n) taxSummary.append(tag('dt','Türlere ayrılamayan vergi'),
      tag('dd',asTl(unallocated)+' TL'));
    $('document').hidden=false;status(items.length+' kalem tek belgeye alındı.');
    const live=summary.cloneNode(true);
    live.removeAttribute('id');
    const liveTaxes=taxSummary.cloneNode(true);
    liveTaxes.removeAttribute('id');
    const taxSection=tag('details','');
    taxSection.append(tag('summary','Vergi türleri'),liveTaxes);
    $('screen-summary').replaceChildren(live,taxSection);
    return true;
  } catch(err) { $('document').hidden=true; resetSummary(); status(err.message); return false; }
}
$('template').addEventListener('click',async()=>{
  const text=extendedColumns.map(([,label])=>label).join('\t');
  try {await navigator.clipboard.writeText(text);status('Başlıklar kopyalandı.');}
  catch { if (!$('paste').value.trim()) { $('paste').value=text; $('paste').select(); status('Seçili başlıkları kopyalayın.'); }
    else status('Pano erişimi yok. Sütun sırası düzenleme tablosunda gösteriliyor.'); }
});
$('append').addEventListener('click',()=>{
  try {
    const next=parseTsv($('paste').value);
    if(rows.length+next.length>LIMIT) throw new Error('Belgede en fazla '+LIMIT+' kalem olabilir.');
    validate(next);
    rows.push(...next);$('paste').value='';editor();show();
  } catch(err){status(err.message);}
});
$('add').addEventListener('click',()=>{
  if(rows.length>=LIMIT){status('Kalem sınırına ulaşıldı.');return;}
  rows.push({});editor();invalidate();
  $('editor').querySelector('tbody tr:last-child input')?.focus();
});
$('filter').addEventListener('input',applyFilter);
$('notes').addEventListener('input',invalidate);
$('tax-columns').addEventListener('click',()=>{
  showTaxes=!showTaxes;
  $('tax-columns').setAttribute('aria-pressed',String(showTaxes));
  $('tax-columns').textContent=showTaxes?'Vergi sütunlarını gizle':'Vergi sütunlarını aç';
  editor();
});
$('wide-table').addEventListener('click',()=>{
  const wide=document.body.classList.toggle('wide-sheet');
  $('wide-table').setAttribute('aria-pressed',String(wide));
  $('wide-table').textContent=wide?'Özeti geri aç':'Geniş tablo';
});
$('editor').addEventListener('keydown',event=>{
  if(event.key!=='Enter' || event.isComposing || event.altKey || !event.target.matches('input')) return;
  const td=event.target.closest('td');
  const step=event.shiftKey ? 'previousElementSibling' : 'nextElementSibling';
  let next=td.parentElement[step];
  while(next?.hidden) next=next[step];
  const input=next?.cells[td.cellIndex]?.querySelector('input');
  if(input){event.preventDefault();input.focus();input.select();}
});
$('preview').addEventListener('click',show);
$('print').addEventListener('click',()=>{if(show())window.print();});
for (const id of ['doc-no','office','event-date','detection-date','direction']) $(id).addEventListener('change',invalidate);
editor();


function openCalculator(row, number) {
  activeRow=row;
  const prior=row._savedCalc;
  const direction=$('direction').value;
  const form=$('row-calc');
  form.reset();
  $('calc-title').textContent='Kalem '+number+' · Hesapla';
  $('calc-item').textContent=[row.description||'Eşya cinsi girilmedi',row.quantity&&row.unit?row.quantity+' '+row.unit:'Miktar/birim girilmedi',direction].join(' · ');
  $('import-values').hidden=direction!=='İthalat';
  for(const input of $('import-values').querySelectorAll('input'))input.disabled=direction!=='İthalat';
  const rowValue=v=>{
    try { const n=cents(v); return n===null?'':(n/100n).toString()+'.'+(n%100n).toString().padStart(2,'0'); }
    catch { return ''; }
  };
  $('calc-error').hidden=true;
  form.elements.unitFob.value=row._editedKeys?.has('fob')?'':prior?.unitFob??'';
  form.elements.cif.value=row._editedKeys?.has('cif')?rowValue(row.cif):prior?.cif??rowValue(row.cif);
  form.elements.freight.value=row._editedKeys?.has('cif')?'':prior?.freight??'';
  form.elements.insurance.value=row._editedKeys?.has('cif')?'':prior?.insurance??'';
  $('all-taxes').checked=prior?.complete===true && !row._calcStale && row._calcDirection===direction;
  const taxBody=$('calc-taxes');taxBody.replaceChildren();
  for(const [key,label] of taxColumns) {
    const tr=tag('tr'), head=tag('th',label);head.scope='row';tr.append(head);
    const values=(row._editedKeys?.has(key)?null:prior?.taxes[key])??{amount:rowValue(row[key])};
    for(const [field,title] of [['amount','Doğrudan tutar'],['rate','Oran'],['base','Matrah']]) {
      const td=tag('td'), control=tag('input');
      control.name=key+'-'+field;control.type='number';control.step=field==='rate'?'any':'0.01';control.min='0';
      control.setAttribute('aria-label',label+' '+title);
      control.value=values[field]??'';td.append(control);
      if(field==='base'&&['gv','igv'].includes(key)){
        const lab=tag('label',''), box=tag('input');box.type='checkbox';box.name=key+'-useValue';
        box.checked=values.useValue===true;
        lab.className='check-label';lab.append(box,tag('span',(direction==='İthalat'?'CIF':'FOB')+' matrahını kullan'));td.append(lab);
      }
      tr.append(td);
    }
    taxBody.append(tr);
  }
  $('row-dialog').showModal();
}
$('calc-close').addEventListener('click',()=>$('row-dialog').close());
$('row-dialog').addEventListener('close',()=>{activeRow=null;});
$('row-calc').addEventListener('submit',event=>{
  event.preventDefault();
  if(!activeRow) return;
  const data=new FormData(event.currentTarget);
  const taxes=Object.fromEntries(taxColumns.map(([key])=>[key,{
    amount:data.get(key+'-amount')??'',rate:data.get(key+'-rate')??'',base:data.get(key+'-base')??'',
    useValue:data.has(key+'-useValue')
  }]));
  const request={unitFob:data.get('unitFob')??'',cif:data.get('cif')??'',freight:data.get('freight')??'',
    insurance:data.get('insurance')??'',complete:$('all-taxes').checked,taxes};
  try {
    const result=calculateItem(activeRow,request,$('direction').value);
    Object.assign(activeRow,result.fields,{_savedCalc:request,_calcDirection:result.direction,_calcStale:false,_editedKeys:null});
    $('row-dialog').close();editor();
    if(show() && !result.complete) status('Kalem hesaplandı. Vergiler eksiksiz onaylanmadığı için gümrüklenmiş değer boş bırakıldı.');
  } catch(err) {
    $('calc-error').textContent=err.message;$('calc-error').hidden=false;
  }
});
