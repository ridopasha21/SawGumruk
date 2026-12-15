import { LIMIT, asTl, columns, moneyKeys, parseTsv, validate } from './model.js';

const $=id=>document.getElementById(id);
const tag=(type,text='')=>Object.assign(document.createElement(type),{textContent:text});
let rows=[];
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
  for(const [,title] of columns) tr.append(tag('th',title));
  if(editor) tr.append(tag('th','İşlem'));
  for(const th of tr.children) th.scope='col';
  table.append(tr);
}
function editor() {
  const table=tag('table'),head=tag('thead'),body=tag('tbody');
  makeHeader(head,true);
  rows.forEach((row,i)=>{
    const tr=tag('tr');tr.append(tag('td',i+1));
    for (const [key,label] of columns) {
      const td=tag('td'), input=tag('input');
      input.value=row[key]??'';input.maxLength=300;
      input.setAttribute('aria-label',(i+1)+'. kalem '+label);
      if(moneyKeys.includes(key)||key==='quantity') input.inputMode='decimal';
      input.addEventListener('input',()=>{row[key]=input.value; invalidate();});
      td.append(input);tr.append(td);
    }
    const td=tag('td'),button=tag('button','Sil');
    button.type='button';button.setAttribute('aria-label',(i+1)+'. kalemi sil');
    button.addEventListener('click',()=>{rows.splice(i,1);editor();invalidate();});
    td.append(button);tr.append(td);body.append(tr);
  });
  table.append(head,body);$('editor').replaceChildren(table);applyFilter();
}
function show() {
  try {
    const {items,sums}=validate(rows);
    $('metadata').textContent=[items.length+' kalem',$('direction').value,
      $('event-date').value ? 'Olay: '+$('event-date').value : '',
      $('detection-date').value ? 'Tespit: '+$('detection-date').value : ''].filter(Boolean).join(' · ');
    const head=$('lines').tHead,body=$('lines').tBodies[0], summary=$('summary');
    head.replaceChildren();makeHeader(head);body.replaceChildren();summary.replaceChildren();
    items.forEach((row,i)=>{
      const tr=tag('tr'); tr.append(tag('td',i+1));
      for(const [key] of columns) {
        const amount=moneyKeys.includes(key);
        const td=tag('td',amount ? (row[key]===null?'—':asTl(row[key])) : (row[key]||'—'));
        if(amount) td.className='amount';
        tr.append(td);
      }
      body.append(tr);
    });
    for(const [key,title] of columns.filter(([key])=>moneyKeys.includes(key))) {
      const {amount,missing}=sums[key];
      const desc=missing===items.length ? '— (tutar girilmedi)' :
        asTl(amount)+' TL'+(missing ? ' (kısmi toplam; '+missing+' kalem eksik)' : '');
      summary.append(tag('dt',title),tag('dd',desc));
    }
    $('document').hidden=false;status(items.length+' kalem tek belgeye alındı.');
    const live=tag('dl');
    for (const child of summary.children) live.append(child.cloneNode(true));
    $('screen-summary').replaceChildren(live);
    return true;
  } catch(err) { $('document').hidden=true; resetSummary(); status(err.message); return false; }
}
$('template').addEventListener('click',async()=>{
  const text=columns.map(([,label])=>label).join('\t');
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
