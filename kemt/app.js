import { LIMIT, asTl, cents, columns, exciseInput, templateColumns, moneyKeys, parseTsv, primaryTaxes, taxColumns, validate } from './model.js';
import { calculateItem } from './calculate.js';

const $=id=>document.getElementById(id);
const tag=(type,text='')=>Object.assign(document.createElement(type),{textContent:text});
let rows=[];
let showTaxes=false;
let activeRow=null;
let documentDirection="İthalat";
const preferredKeys=['gv','igv','otvTotal','kdv'];
const coreTaxFields=preferredKeys.map(key=>taxColumns.find(([k])=>k===key));
const extraTaxFields=taxColumns.filter(([key])=>!preferredKeys.includes(key));
const documentColumns=[...columns.slice(0,7),['gv','GV'],['igv','İGV'],['otv','ÖTV'],['kdv','KDV'],
  ['tax','Vergi toplamı'],...columns.slice(8).filter(([key])=>key!=='source')];
const editorColumns=()=>[...columns.slice(0,7),...coreTaxFields,...(showTaxes?extraTaxFields:[]),...columns.slice(7).filter(([key])=>key!=='source')];
const widths=[3,12,8,8,5,4,8,8,6,6,6,6,9,11];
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
  const schema=editor ? editorColumns() : documentColumns;
  const tr=tag('tr');tr.className='column-head';
  tr.append(tag('th','No'));
  for(const [,title] of schema)tr.append(tag('th',title));
  if(editor)tr.append(tag('th','İşlem'));
  for(const th of tr.children) th.scope='col';
  const groups=tag('tr');groups.className='doc-groups';
  const partitions=[['Eşya kimliği',4],['Miktar',2],['Kıymet (TL)',2],
    ['Vergiler (TL)',editor?5+(showTaxes?extraTaxFields.length:0):5],['Sonuç',editor?2:1]];
  for(const [label,count] of partitions) {
    const cell=tag('th',label);cell.colSpan=count;cell.scope='colgroup';groups.append(cell);
  }
  table.append(groups,tr);
}
function editor() {
  const table=tag('table'),head=tag('thead'),body=tag('tbody');
  makeHeader(head,true);
  rows.forEach((row,i)=>{
    const tr=tag('tr');tr.append(tag('td',i+1));
    for (const [key,label] of editorColumns()) {
      const td=tag('td'), input=tag('input');
      input.value=row[key]??'';input.maxLength=300;
      if(key==='otvTotal'&&row[key]==null){
        try { const v=exciseInput(row); if(v.amount!==null) {input.value=asTl(v.amount); if(v.partial)input.title='Eski tablodan bir bileşen eksik.';} } catch {}
      }
      if(taxColumns.some(([k])=>k===key)||key==='tax')td.classList.add('tax-cell');
      input.setAttribute('aria-label',(i+1)+'. kalem '+label);
      if(moneyKeys.includes(key)||taxColumns.some(([k])=>k===key)||key==='quantity') input.inputMode='decimal';
      input.addEventListener('input',()=>{
        row[key]=input.value;
        if(key==='otvTotal'){delete row.otvFixed;delete row.otvApplied;}
        if(row._savedCalc && key!=='model') {row._calcStale=true;(row._editedKeys??=new Set()).add(key);}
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
    const direction=documentDirection;
    const stale=rows.findIndex(row=>row._savedCalc && (row._calcStale || row._calcDirection!==direction));
    if(stale>=0)throw new Error((stale+1)+'. kalemin girdisi veya işlem yönü değişti. Satırdan yeniden hesaplayın.');
    const {items,sums,byTax,unallocated}=validate(rows);
    const meta=$('metadata');meta.replaceChildren();
    const dateText=id=>$(id).value?$(id).value.split('-').reverse().join('.'):'—';
    for(const [label,value] of [['Olay tarihi',dateText('event-date')],
      ['Tespit tarihi',dateText('detection-date')],['Gümrük birimi',$('office').value.trim()||'—'],['Eşya kalemi',items.length]])
      meta.append(tag('dt',label),tag('dd',value));
    const head=$('lines').tHead,body=$('lines').tBodies[0], summary=$('summary');
    const taxSummary=$('tax-summary');
    $('notes-text').textContent=$('notes').value.trim();
    $('doc-notes').hidden=!$('notes-text').textContent;
    const colgroup=$('lines').querySelector('colgroup');
    colgroup.replaceChildren(...widths.map(width=>{const el=tag('col');el.style.width=width+'%';return el;}));
    head.replaceChildren();makeHeader(head);body.replaceChildren();summary.replaceChildren();taxSummary.replaceChildren();
    let anyPartial=false;
    items.forEach((row,i)=>{
      const tr=tag('tr');tr.append(tag('td',i+1));
      const taxes=primaryTaxes(row);
      for (const [key] of documentColumns) {
        const entry=taxes[key];
        const numerical=Boolean(entry)||moneyKeys.includes(key);
        const value=entry?entry.amount:row[key];
        const td=tag('td',numerical?(value===null?'—':asTl(value)):(value||'—'));
        if(numerical) td.className='amount';
        if(key==='gtip'&&row.shortGtip)td.append(tag('sup','†'));
        if(entry?.partial){td.append(tag('small','*'));anyPartial=true;}
        if(key==='tax'&&row.calculated)td.append(tag('small',' · koşullu'));
        tr.append(td);
      }
      body.append(tr);
    });
    $('partial-legend').hidden=!anyPartial;
    $('short-code-legend').hidden=!items.some(row=>row.shortGtip);
    const extraKeys=taxColumns.filter(([key])=>!['gv','igv','kdv','otvTotal'].includes(key) &&
      items.some(row=>row.taxes[key]!==null&&row.taxes[key]!==0n));
    const showUnallocated=unallocated>0n;
    $('tax-appendix').hidden=extraKeys.length===0&&!showUnallocated;
    if(!$('tax-appendix').hidden) {
      const t=$('tax-appendix-table');
      const eh=tag('tr');
      eh.append(tag('th','Kalem no'));
      for(const [,label] of extraKeys)eh.append(tag('th',label));
      if(showUnallocated)eh.append(tag('th','Türlere ayrılmamış'));
      for(const th of eh.children)th.scope='col';
      t.tHead.replaceChildren(eh);t.tBodies[0].replaceChildren();
      items.forEach((row,i)=>{
        if(!extraKeys.some(([key])=>row.taxes[key]!==null&&row.taxes[key]!==0n) && !(showUnallocated&&row.unallocatedTax>0n))return;
        const tr=tag('tr');tr.append(tag('td',i+1));
        for(const [key] of extraKeys){const td=tag('td',row.taxes[key]===null?'—':asTl(row.taxes[key]));td.className='amount';tr.append(td);}
        if(showUnallocated){const td=tag('td',row.unallocatedTax?asTl(row.unallocatedTax):'—');td.className='amount';tr.append(td);}
        t.tBodies[0].append(tr);
      });
    }
    const describe=({amount,missing,entered})=> !entered ? '-' :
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
  const text=templateColumns.map(([,label])=>label).join('\t');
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
  $('tax-columns').textContent=showTaxes?'Ek vergi sütunlarını gizle':'Ek vergi sütunlarını aç';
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
for (const id of ['office','event-date','detection-date']) $(id).addEventListener('change',invalidate);
editor();


function openCalculator(row, number) {
  activeRow=row;
  const prior=row._savedCalc;
  const direction=documentDirection;
  const form=$('row-calc');
  form.reset();
  $('direction').value=direction;
  $('direction').closest('details').open=false;
  $('calc-title').textContent='Kalem '+number+' · Hesapla';
  updateDirectionFields();
  const rowValue=v=>{
    try { const n=cents(v); return n===null?'':(n/100n).toString()+'.'+(n%100n).toString().padStart(2,'0'); }
    catch { return ''; }
  };
  $('calc-error').hidden=true;
  form.elements.unitFob.value=row._editedKeys?.has('fob')?'':prior?.unitFob??'';
  form.elements.cif.value=row._editedKeys?.has('cif')?rowValue(row.cif):prior?.cif??rowValue(row.cif);
  form.elements.freight.value=row._editedKeys?.has('cif')?'':prior?.freight??'';
  form.elements.insurance.value=row._editedKeys?.has('cif')?'':prior?.insurance??'';
  form.elements.zeroCosts.checked=!row._editedKeys?.has('cif')&&prior?.zeroCosts===true;
  $('all-taxes').checked=prior?.complete===true && !row._calcStale && row._calcDirection===direction;
  const taxBody=$('calc-taxes');taxBody.replaceChildren();
  for(const [key,label] of taxColumns) {
    const tr=tag('tr'), head=tag('th',label);head.scope='row';tr.append(head);
    let existing=row[key];
    if(key==='otvTotal'&&existing==null){
      try { const v=exciseInput(row); existing=v.amount===null?'':asTl(v.amount); } catch {}
    }
    const values=(row._editedKeys?.has(key)?null:prior?.taxes[key])??{amount:rowValue(existing)};
    for(const [field,title] of [['base','Matrah'],['rate','Oran'],['amount','Doğrudan tutar']]) {
      const td=tag('td'), control=tag('input');
      control.name=key+'-'+field;control.type='number';control.step=field==='rate'?'any':'0.01';control.min='0';
      control.setAttribute('aria-label',label+' '+title);
      control.value=values[field]??'';td.append(control);
      if(field==='base'&&['gv','igv'].includes(key)){
        control.dataset.defaultValue='true';control.placeholder=direction==='İthalat'?'Otomatik: CIF':'Otomatik: FOB';
      }
      tr.append(td);
    }
    taxBody.append(tr);
  }
  $('row-dialog').showModal();
  updateCalcPreview();
}
$('calc-close').addEventListener('click',()=>$('row-dialog').close());
$('row-dialog').addEventListener('close',()=>{activeRow=null;});
function calcInputs() {
  const data=new FormData($('row-calc'));
  const taxes=Object.fromEntries(taxColumns.map(([key])=>[key,{
    amount:data.get(key+'-amount')??'',rate:data.get(key+'-rate')??'',base:data.get(key+'-base')??''
  }]));
  return {unitFob:data.get('unitFob')??'',cif:data.get('cif')??'',freight:data.get('freight')??'',
    insurance:data.get('insurance')??'',zeroCosts:data.has('zeroCosts'),complete:$('all-taxes').checked,taxes};
}
function updateCalcPreview() {
  if(!activeRow)return;
  try {
    const result=calculateItem(activeRow,calcInputs(),$('direction').value), f=result.fields;
    $('calc-preview').textContent='FOB '+(f.fob||'—')+' · CIF '+(f.cif||'—')+
      ' · Vergi '+(result.knownTax||'—')+' · Gümrüklenmiş değer '+(f.value||'—')+' (TL)'+
      (result.provisionalBasis?' · '+result.provisionalBasis+' üzerinden ön hesap. '+(result.direction==='İthalat'?'CIF':'FOB')+' eksik.':'');
  } catch {
    $('calc-preview').textContent='Kıymet ve vergi girdikçe ön hesap burada görünür. Eksik girdiler sıfır sayılmaz.';
  }
}
function updateDirectionFields(){
  if(!activeRow)return;
  const direction=$('direction').value,row=activeRow;
  $('calc-item').textContent=[row.description||'Eşya cinsi girilmedi',row.quantity&&row.unit?row.quantity+' '+row.unit:'Miktar/birim girilmedi',direction].join(' · ');
  $('import-values').hidden=direction!=='İthalat';
  for(const input of $('import-values').querySelectorAll('input'))input.disabled=direction!=='İthalat';
  for(const el of $('calc-taxes').querySelectorAll('input[data-default-value]'))el.placeholder=direction==='İthalat'?'Otomatik: CIF':'Otomatik: FOB';
}
$('direction').addEventListener('change',()=>{updateDirectionFields();$('all-taxes').checked=false;updateCalcPreview();});
$('row-calc').addEventListener('input',updateCalcPreview);
$('row-calc').addEventListener('submit',event=>{
  event.preventDefault();
  if(!activeRow) return;
  const request=calcInputs();
  try {
    const result=calculateItem(activeRow,request,$('direction').value);
    documentDirection=result.direction;
    delete activeRow.otvFixed;delete activeRow.otvApplied;
    Object.assign(activeRow,result.fields,{_savedCalc:request,_calcDirection:result.direction,_calcStale:false,_editedKeys:null});
    $('row-dialog').close();editor();
    if(show() && !result.complete) status(result.provisionalBasis
      ? result.provisionalBasis+' üzerinden ön hesap satıra aktarıldı. '+(result.direction==='İthalat'?'CIF':'FOB')+' eksik; gümrüklenmiş değer hesaplanmadı.'
      : 'Kalem hesaplandı. Vergiler eksiksiz onaylanmadığı için gümrüklenmiş değer boş bırakıldı.');
  } catch(err) {
    $('calc-error').textContent=err.message;$('calc-error').hidden=false;
  }
});
