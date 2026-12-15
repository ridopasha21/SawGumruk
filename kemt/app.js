import { LIMIT, asTl, columns, extendedColumns, moneyKeys, parseTsv, taxColumns, validate } from './model.js';

const $=id=>document.getElementById(id);
const tag=(type,text='')=>Object.assign(document.createElement(type),{textContent:text});
let rows=[];
let showTaxes=false;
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
      input.addEventListener('input',()=>{row[key]=input.value; invalidate();});
      td.append(input);tr.append(td);
    }
    const td=tag('td'),button=tag('button','Sil');
    button.type='button';button.setAttribute('aria-label',(i+1)+'. kalemi sil');
    button.addEventListener('click',()=>{rows.splice(i,1);editor();invalidate();});
    td.append(button);tr.append(td);body.append(tr);
  });
  table.classList.toggle('tax-expanded',showTaxes);
  table.append(head,body);$('editor').replaceChildren(table);applyFilter();
}
function show() {
  try {
    const {items,sums,byTax,unallocated}=validate(rows);
    $('metadata').textContent=[items.length+' kalem',$('direction').value,
      $('event-date').value ? 'Olay: '+$('event-date').value : '',
      $('detection-date').value ? 'Tespit: '+$('detection-date').value : ''].filter(Boolean).join(' · ');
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
for (const id of ['event-date','detection-date','direction']) $(id).addEventListener('change',invalidate);
editor();
