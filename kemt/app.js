import { renderExciseGuide, renderGeneralVatChoice } from '../modules/otv-guide-controls.js';
import { validDate } from '../hesaplama.js';
import { kapsamUyarisi } from '../modules/veri-kapsami.js';
import { gtipTaxes,tariffRateFill,taxRateText,taxPeriodText } from '../modules/gtip-tax.js';
import { readDraft, saveDraft, clearDraft } from './draft.js';
import { autoPool, findRecipe, readBank, recipeFill } from '../modules/tax-bank.js';
import { mountCart } from './cart.js';
import { LIMIT, asTl, cents, columns, exciseInput, templateColumns, moneyKeys, parseTsv, primaryTaxes, kemtTaxColumns, taxColumns, validate, reportTotals } from './model.js';
import { calculateItem } from './calculate.js';
import { ULKELER, GRUP_ADLARI, ulkeBul, menseOrani, gtsDisiMetni } from '../modules/mense.js';
import { trtBandrolSatirlari, trtOlasi } from '../modules/vergi-onlem.js';
import { requiresSpecialExcise } from '../modules/ithalat-otv-kdv.js';
import { ucuncuListeBul, ucuncuListeMetni, maktuTabani } from '../modules/ucuncu-liste.js';

const $=id=>document.getElementById(id);
const tag=(type,text='')=>Object.assign(document.createElement(type),{textContent:text});
let rows=[];
let activeRow=null;
let documentDirection="İthalat";
const preferredKeys=kemtTaxColumns.map(([key])=>key);
const extraTaxFields=taxColumns.filter(([key])=>!preferredKeys.includes(key));
const directColumn=['directValue','Kıymet (TL)'];
const documentColumns=(direct,knownOnly=false)=>[...columns.slice(0,7),...(direct?[directColumn]:[]),['gv','GV'],['igv','İGV'],['otv','ÖTV'],['kdv','KDV'],['trt','TRT bandrolü'],['culture','Kültür kesintisi'],
  ['tax',knownOnly?'Hesaplanan vergiler':'Vergi toplamı'],...columns.slice(8).filter(([key])=>key!=='source')];
const editorColumns=()=>[...columns.slice(0,7),directColumn,...kemtTaxColumns,...columns.slice(7).filter(([key])=>key!=='source')];
const widths=[3,10,7,8,4,4,7,7,5,5,5,5,6,7,8,9];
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
function makeHeader(table, editor=false, direct=false, knownOnly=false) {
  const schema=editor ? editorColumns() : documentColumns(direct,knownOnly);
  const tr=tag('tr');tr.className='column-head';
  tr.append(tag('th','No'));
  for(const [,title] of schema)tr.append(tag('th',title));
  if(editor)tr.append(tag('th','İşlem'));
  for(const th of tr.children) th.scope='col';
  const groups=tag('tr');groups.className='doc-groups';
  const partitions=[['Eşya kimliği',4],['Miktar',2],['Kıymet (TL)',editor||direct?3:2],
    ['Vergiler (TL)',kemtTaxColumns.length+1],['Sonuç',editor?2:1]];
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
      if(key==='gtip'){input.dataset.gtipPicker='';input.inputMode='decimal';}
      if(key==='otvTotal'&&row[key]==null){
        try { const v=exciseInput(row); if(v.amount!==null) {input.value=asTl(v.amount); if(v.partial)input.title='Eski tablodan bir bileşen eksik.';} } catch {}
      }
      if(taxColumns.some(([k])=>k===key)||key==='tax')td.classList.add('tax-cell');
      input.setAttribute('aria-label',(i+1)+'. kalem '+label);
      if(key==='directValue'||moneyKeys.includes(key)||taxColumns.some(([k])=>k===key)||key==='quantity') input.inputMode='decimal';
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
  table.append(head,body);$('editor').replaceChildren(table);applyFilter();
}
// These fields are deliberately outside the draft and product bank.
const personEntries=$('case-person-entries');
function renderPeople() {
  const people=[...personEntries.children].map(row=>[...row.querySelectorAll('input')].map(el=>el.value.trim()))
    .filter(v=>v.some(Boolean));
  const list=$('document-people');
  list.replaceChildren(...people.map(([ad,soyad,pasaport])=>tag('li','Adı soyadı: '+([ad,soyad].filter(Boolean).join(' ')||'-')+' · Pasaport no: '+(pasaport||'-'))));
  list.hidden=!people.length;
  $('document-person-blank').hidden=Boolean(people.length);
}
$('case-person-add').addEventListener('click',()=>{
  const row=tag('div');row.className='case-person-entry';
  for(const [title,length] of [['Adı',80],['Soyadı',80],['Pasaport no',40]]){
    const label=tag('label',title);
    const input=tag('input');input.maxLength=length;input.autocomplete='off';input.spellcheck=false;
    label.append(input);row.append(label);
  }
  const remove=tag('button','Kişiyi kaldır');remove.type='button';
  remove.addEventListener('click',()=>{row.remove();renderPeople();$('case-person-add').focus();});
  row.append(remove);personEntries.append(row);row.querySelector('input').focus();
});
personEntries.addEventListener('input',()=>renderPeople());
window.addEventListener('pagehide',()=>{personEntries.replaceChildren();renderPeople();});
const belgeBasligi='Kaçak Eşyaya Mahsus Tespit Varakası';
function show({printing=false}={}) {
  // The selection affects the copy only, never stored rows or tax rules.
  try {
    const direction=documentDirection;
    const stale=rows.findIndex(row=>row._savedCalc && (row._calcStale || row._calcDirection!==direction));
    if(stale>=0)throw new Error((stale+1)+'. kalemin girdisi veya işlem yönü değişti. Satırdan yeniden hesaplayın.');
    const {items,sums,byTax,unallocated}=validate(rows);
    const {provisional,unchecked,firstUnchecked,basisKey}=reportTotals(items,direction);
    // Tek çıktı: varakanın kendisi. Eksik doğrulama yalnız ekranda uyarılır, çıktıya yazılmaz.
    $('print-check').textContent=firstUnchecked>=0
      ? items[firstUnchecked].num+'. kalemi kontrol et: '+basisKey.toUpperCase()+' ve vergilerin tamamı girilmeden gümrüklenmiş değer hesaplanmaz; çıktıda o kalemin değeri boş kalır.'
      : '';
    $('document-title').textContent=belgeBasligi;
    document.title=belgeBasligi+' · sawmua';
    renderPeople();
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
    const direct=items.some(row=>row.directValue!==null);
    const docWidths=direct?[3,9,6,8,4,4,6,6,6,4,4,4,4,6,7,8,11]:widths;
    colgroup.replaceChildren(...docWidths.map(width=>{const el=tag('col');el.style.width=width+'%';return el;}));
    head.replaceChildren();makeHeader(head,false,direct,sums.tax.missing>0);body.replaceChildren();summary.replaceChildren();taxSummary.replaceChildren();
    let anyPartial=false;
    items.forEach((row,i)=>{
      const tr=tag('tr');tr.append(tag('td',row.num));
      const taxes=primaryTaxes(row);
      for (const [key] of documentColumns(direct)) {
        const entry=taxes[key];
        const numerical=Boolean(entry)||key==='directValue'||moneyKeys.includes(key);
        // Doğrulanmamış kalemin gümrüklenmiş değeri boş (-) kalır; sıfır sayılmaz.
        const value=key==='value'&&unchecked[i]?null:entry?entry.amount:row[key];
        const td=tag('td',numerical?(value===null?'-':asTl(value)):(value||'—'));
        if(numerical) td.className='amount';
        if(key==='value')td.classList.add('customs-value');
        if(key==='gtip'&&row.shortGtip)td.append(tag('sup','†'));
        if(key==='description'&&row.bankDate)td.append(tag('small',' · Hesap kaydı '+row.bankDate.split('-').reverse().join('.')));
        if(entry?.partial)anyPartial=true;
        tr.append(td);
      }
      body.append(tr);
    });
    $('partial-legend').hidden=!anyPartial;
    $('direct-value-legend').hidden=!direct;
    $('short-code-legend').hidden=!items.some(row=>row.shortGtip);
    const extraKeys=extraTaxFields.filter(([key])=>items.some(row=>row.taxes[key]!==null&&row.taxes[key]!==0n));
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
      items.forEach(row=>{
        if(!extraKeys.some(([key])=>row.taxes[key]!==null&&row.taxes[key]!==0n) && !(showUnallocated&&row.unallocatedTax>0n))return;
        const tr=tag('tr');tr.append(tag('td',row.num));
        for(const [key] of extraKeys){const td=tag('td',row.taxes[key]===null?'-':asTl(row.taxes[key]));td.className='amount';tr.append(td);}
        if(showUnallocated){const td=tag('td',row.unallocatedTax?asTl(row.unallocatedTax):'—');td.className='amount';tr.append(td);}
        t.tBodies[0].append(tr);
      });
    }
    const describe=({amount,entered})=> !entered ? '-' : asTl(amount)+' TL';
    for(const [key,title] of columns.filter(([key])=>moneyKeys.includes(key))) {
      const label=tag('dt',key==='value'?'Toplam gümrüklenmiş değer (TL)':key==='tax'&&sums.tax.missing?'Hesaplanan vergiler (TL)':title);
      const amount=tag('dd',key==='value'&&firstUnchecked>=0?'-':describe(sums[key]));
      if(key==='value'){label.className='customs-value';amount.className='customs-value';}
      summary.append(label,amount);
    }
    if(provisional.entered||provisional.missing)summary.append(tag('dt','Kıymet + hesaplanan vergi'),tag('dd',describe(provisional)));
    for(const [key,title] of [...kemtTaxColumns,...extraKeys]) {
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
  openCalculator({},rows.length+1);
});
$('filter').addEventListener('input',applyFilter);
$('notes').addEventListener('input',invalidate);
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
$('preview').addEventListener('click',()=>show());
$('print').addEventListener('click',()=>{if(show({printing:true}))window.print();});
for (const id of ['office','event-date','detection-date']) $(id).addEventListener('change',invalidate);
editor();


let checkedCalculation=null;
function resetCalculation(message='Vergi tutarlarını görmek için Hesapla’ya bas.'){
  checkedCalculation=null;
  $('save-item').disabled=true;
  $('save-next-item').disabled=true;
  $('calc-preview').textContent=message;
  $('calc-results').hidden=true;
  $('calc-optional-resolve').hidden=true;
  $('calc-matrah-status').textContent='';
  $('calc-result-lines').replaceChildren();
  $('calc-bases').textContent='';
  $('calc-error').hidden=true;
  for(const el of $('calc-taxes').querySelectorAll('input[data-auto-basis]')){
    delete el.dataset.autoBasis;
    el.removeAttribute('title');
    el.placeholder=el.dataset.defaultValue?($('direction').value==='İthalat'?'Otomatik: CIF':'Otomatik: FOB'):'';
  }
}
const tariffFields=['mense','taxDate','exciseCount','exciseRetail','exciseLitres','exciseAbv','exciseImportBase','specificQuantity','specificUnit','specificRate','specificSince','specificSource',
  'ozelOran','ozelAsgari','ozelBirim','ozelMiktar','ozelLitre','ozelDerece','ozelMatrah','ozelPsf','ozelMaktu','ozelMaktuAdet','ozelKaynak','ozelYururluk'];
// Vergiye esas tarih boşsa kendiliğinden dolar: belge bilgilerindeki olay tarihi, yoksa bugün (İstanbul).
// Kullanıcının yazdığı veya kalemle kaydedilmiş tarih ezilmez; elle değiştirilince not kalkar.
const bugunIstanbul=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul'}).format(new Date());
function otomatikVergiTarihi(form){
  const alan=form.elements.taxDate, not=$('tax-date-note');
  delete alan.dataset.otomatik;not.textContent='';
  if(alan.value)return;
  const olay=$('event-date').value;
  alan.value=validDate(olay)?olay:bugunIstanbul();
  alan.dataset.otomatik=validDate(olay)?'olay':'bugun';
  not.textContent=validDate(olay)?'Olay tarihinden dolduruldu; farklıysa değiştir.':'Olay tarihi girilmediği için bugünün tarihi yazıldı; farklıysa değiştir.';
}
$('row-calc').elements.taxDate.addEventListener('input',e=>{delete e.target.dataset.otomatik;$('tax-date-note').textContent='';});
function openCalculator(row, number, dialogFields=null) {
  activeRow=row;
  const prior=row._savedCalc;
  const direction=documentDirection;
  const form=$('row-calc');
  form.reset();
  form.elements.manualTariff.checked=prior?.manualTariff??(prior?.useTariff===false);
  form.elements.pureSpecific.checked=prior?.pureSpecific===true;
  form.elements.ozelOtv.checked=prior?.ozelOtv===true;
  delete form.elements.ozelOtv.dataset.kullanici;delete form.elements.ozelOtv.dataset.otomatik;delete form.dataset.ozelSecim;
  if(prior?.ozelOtv===true)form.elements.ozelOtv.dataset.kullanici='true';
  delete $('standard-import').dataset.kullanici;
  for(const name of tariffFields)form.elements[name].value=prior?.[name]??'';
  otomatikVergiTarihi(form);
  if(form.elements.mense.value)menseYukle();
  for(const name of ['description','model','gtip','quantity','unit']){
    const value=String(row[name]??'');form.elements[name].value=name==='quantity'?value.replace(',','.'):value;
  }
  $('direction').value=direction;
  $('direction').closest('details').open=false;
  $('calc-title').textContent='Kalem '+number+' · Hesapla';
  updateDirectionFields();
  const rowValue=v=>{
    try { const n=cents(v); return n===null?'':(n/100n).toString()+'.'+(n%100n).toString().padStart(2,'0'); }
    catch { return ''; }
  };
  $('calc-error').hidden=true;
  form.elements.directValue.value=rowValue(row.directValue);
  form.elements.directValue.dataset.entered=String(Boolean(form.elements.directValue.value));
  $('detailed-values').open=Boolean(row.fob||row.cif||prior?.freight||prior?.insurance||prior?.zeroCosts);
  form.elements.unitFob.value=row._editedKeys?.has('fob')?'':prior?.unitFob??'';
  form.elements.totalFob.value=form.elements.unitFob.value?'':rowValue(row.fob);
  form.elements.cif.value=row._editedKeys?.has('cif')?rowValue(row.cif):prior?.cif??rowValue(row.cif);
  form.elements.freight.value=row._editedKeys?.has('cif')?'':prior?.freight??'';
  form.elements.insurance.value=row._editedKeys?.has('cif')?'':prior?.insurance??'';
  form.elements.zeroCosts.checked=!row._editedKeys?.has('cif')&&prior?.zeroCosts===true;
  form.elements.standardImport.checked=prior?.standardImport===true&&direction==='İthalat';
  form.elements.vatExtras.value=prior?.vatExtras??'';
  updateStandardFields();
  $('all-taxes').checked=prior?.complete===true && !row._calcStale && row._calcDirection===direction;
  const taxBody=$('calc-taxes');taxBody.replaceChildren();
  const hasLegacy=([key])=>[row[key],prior?.taxes[key]?.amount,prior?.taxes[key]?.rate,...['amount','rate','base'].map(field=>dialogFields?.[key+'-'+field])]
    .some(value=>String(value??'').trim()!=='' && !/^0+(?:[.,]0+)?$/.test(String(value).trim()));
  for(const [key,label] of [...kemtTaxColumns,...extraTaxFields.filter(hasLegacy)]) {
    const tr=tag('tr'), head=tag('th',key==='otvTotal'?'ÖTV':label);head.scope='row';tr.append(head);
    let existing=row[key];
    if(key==='otvTotal'&&existing==null){
      try { const v=exciseInput(row); existing=v.amount===null?'':asTl(v.amount); } catch {}
    }
    const values=(row._editedKeys?.has(key)?null:prior?.taxes[key])??{amount:rowValue(existing)};
    for(const [field,title] of [['base','Matrah'],['rate','Oran'],['amount','Doğrudan tutar']]) {
      const td=tag('td'), control=tag('input');
      control.name=key+'-'+field;control.type='number';control.step=field==='rate'?'any':'0.01';control.min='0';
      control.setAttribute('aria-label',(key==='otvTotal'?'ÖTV':label)+' '+title);
      control.value=values[field]??'';td.append(control);
      if(field==='base'&&['gv','igv'].includes(key)){
        control.dataset.defaultValue='true';control.placeholder=direction==='İthalat'?'Otomatik: CIF':'Otomatik: FOB';
      }
      if(field==='amount'&&['trt','culture'].includes(key)){
        const skip=tag('button','Uygulanmıyor: 0 TL');
        skip.type='button';
        skip.className='tax-not-applicable';
        skip.setAttribute('aria-label',label+' uygulanmıyor: 0 TL gir');
        skip.addEventListener('click',()=>{
          if(['amount','rate','base'].some(f=>form.elements[key+'-'+f].value.trim()))return;
          control.value='0';
          control.dispatchEvent(new Event('input',{bubbles:true}));
        });
        td.append(skip);
      }
      tr.append(td);
    }
    taxBody.append(tr);
  }
  resetCalculation();
  $('calc-pool').open=false;
  delete form.dataset.poolUnit;delete form.dataset.poolValue;delete form.dataset.poolFill;
  $('pool-fill-note').textContent='';
  try {
    const names=[...new Set(readBank().map(r=>r.name))].sort((a,b)=>a.localeCompare(b,'tr'));
    $('pool-names').replaceChildren(...names.map(name=>Object.assign(document.createElement('option'),{value:name})));
  } catch {$('pool-names').replaceChildren();}
  $('pool-name').placeholder='Boş bırakırsan eşya cinsi ve model kullanılır';
  if(!$('row-dialog').open)$('row-dialog').showModal();
  $('row-dialog').scrollTop=0;
  $('calc-description').focus();
  if(!dialogFields){updateDirectionFields();updateCalcPreview();}
}
$('calc-close').addEventListener('click',()=>$('row-dialog').close());
$('row-dialog').addEventListener('close',()=>{activeRow=null;});
function calcInputs() {
  const form=$('row-calc'), data=new FormData(form);
  const taxes=Object.fromEntries(taxColumns.map(([key])=>[key,{
    amount:data.get(key+'-amount')??'',rate:form.elements[key+'-rate']?.dataset.tariffRate==='true'?'':data.get(key+'-rate')??'',base:data.get(key+'-base')??''
  }]));
  return {directValue:data.get('directValue')??'',unitFob:data.get('unitFob')??'',cif:data.get('cif')??'',freight:data.get('freight')??'',
    insurance:data.get('insurance')??'',zeroCosts:data.has('zeroCosts'),standardImport:data.has('standardImport'),vatExtras:data.get('vatExtras')??'',complete:$('all-taxes').checked,taxes,gvMense:menseKural&&data.get('mense')?menseKural:null,useTariff:!data.has('manualTariff')&&validDate(data.get('taxDate')),manualTariff:data.has('manualTariff'),pureSpecific:data.has('pureSpecific'),ozelOtv:data.has('ozelOtv'),...Object.fromEntries(tariffFields.map(n=>[n,data.get(n)??'']))};
}
function readCalcRow(){
  const data=new FormData($('row-calc'));
  const candidate={...activeRow};
  for(const name of ['description','model','gtip','quantity','unit'])candidate[name]=String(data.get(name)??'').trim();
  candidate.fob=String(data.get('totalFob')??'').trim();
  if(candidate.fob&&String(data.get('unitFob')??'').trim())throw new Error('Toplam FOB veya birim FOB’dan yalnız birini girin.');
  if(!candidate.description||!candidate.unit||!/^\d{1,12}(?:\.\d{1,6})?$/.test(candidate.quantity)||Number(candidate.quantity)<=0)
    throw new Error('Eşya cinsi, pozitif miktar ve birim gerekli.');
  if(candidate.gtip&&!/^(?:\d{6}|\d{8}|\d{10}|\d{12})$/.test(candidate.gtip.replace(/\./g,'')))
    throw new Error('GTİP 6, 8, 10 veya 12 haneli olmalı ya da boş bırakılmalı.');
  return candidate;
}
const optionalNames={trt:'TRT bandrolü',culture:'Kültür kesintisi'};
function optionalBlanks(request,direction){
  if(direction!=='İthalat'||!request.standardImport||!request.useTariff)return [];
  return Object.keys(optionalNames).filter(key=>!Object.values(request.taxes[key]).some(v=>String(v).trim()));
}
function calculateWithBases(row,request,direction){
  const pending=optionalBlanks(request,direction);
  if(!pending.length)return {result:calculateItem(row,request,direction),pending};
  // Only a labelled, unsavable preview; never pass these assumed amounts to the saved calculation.
  const taxes={...request.taxes};
  for(const key of pending)taxes[key]={amount:'0'};
  return {result:calculateItem(row,{...request,complete:false,taxes},direction),pending};
}
function pendingLabel(pending){return pending.map(k=>optionalNames[k]).join(' ve ');}
function putAutoBases(result,conditional){
  for(const t of result.audit.filter(t=>t.automatic)){
    const el=$('row-calc').elements[t.key+'-base'];
    if(el){
      el.dataset.autoBasis='true';
      el.placeholder=t.basis+' TL';
      el.title=(conditional&&['otvTotal','kdv','trt'].includes(t.key)?'Koşullu matrah: ':'Otomatik matrah: ')+t.basis+' TL';
    }
  }
}
// Menşe ülkeye göre GV: 3350 tablolarının bütün sütunları (data/gumruk/ulkeler.json) yalnız ülke seçilince yüklenir.
let menseVeri=null, menseYukleme=null, menseKural=null;
function menseYukle(){
  return menseYukleme??=fetch(new URL('../data/gumruk/ulkeler.json',import.meta.url)).then(r=>{if(!r.ok)throw new Error();return r.json();})
    .then(v=>{menseVeri=v;updateCalcPreview();}).catch(()=>{menseYukleme=null;$('calc-mense-note').textContent='Ülke oranları yüklenemedi; Diğer Ülkeler oranı kullanılıyor.';});
}
function menseHesapla(code,date){
  menseKural=null;
  const form=$('row-calc'), ulke=ulkeBul(form.elements.mense.value), note=$('calc-mense-note');
  note.textContent='';
  if(!ulke)return;
  if(!menseVeri){note.textContent='Ülke oranları yükleniyor…';menseYukle();return;}
  const d=String(code??'').replace(/\D/g,'');
  if(d.length!==12||!validDate(date))return;
  const meta=menseVeri.meta;
  if(date<meta.baslangic||date>meta.bitis){note.textContent='Ülke tablosunun doğrulama penceresi dışında; GV elle doğrulanmalı.';return;}
  const m=menseOrani(menseVeri,d,ulke);
  if(!m?.GV||m.GV.oran===null){note.textContent=ulke.ad+': bu GTİP için tabloda sayısal oran yok; GV elle doğrulanmalı.';return;}
  if(m.gtsHaric){note.textContent=ulke.ad+' için GTS hariç sektörleri var ('+m.gtsHaric+'). Eşya bu sektördeyse tercih uygulanmaz; GV’yi kontrol edip elle gir.';return;}
  const grup=m.GV.gruplar.map(g=>GRUP_ADLARI[g]??g).join(', ');
  menseKural={kind:'GV',gtip:d.slice(0,4)+'.'+d.slice(4).match(/../g).join('.'),percent:m.GV.oran,source:m.kaynak,column:ulke.ad,mense:ulke.ad,
    authority:m.karar+', '+m.liste+' · '+m.sayfa+' · satır '+m.satir+' · '+ulke.ad+': '+grup+' sütunu',
    start:meta.baslangic,checkedThrough:meta.bitis,verifiedOn:meta.kontrol,verificationOnly:true,table:true,footnotes:[]};
  const du=m.GV.digerUlkeler;
  note.textContent=(m.gtsDisi?gtsDisiMetni(ulke,m.gtsDisi)+' ':'')+ulke.ad+': GV %'+m.GV.oran.replace('.',',')+' ('+grup+')'+(du!==null?' · Diğer Ülkeler %'+du.replace('.',','):'')+'. '+
    (m.GV.tercihli?'Tercihli oran yalnız geçerli dolaşım veya menşe belgesiyle (A.TR, EUR.1, EUR-MED, menşe beyanı, GTS belgesi) uygulanır; belge yoksa “Diğer Ülkeler” seç.':'Bu GTİP’te bu ülke için GV indirimi yok.')+
    (m.EMY?.oran&&Number(m.EMY.oran)>0?' Ek Mali Yükümlülük %'+m.EMY.oran.replace('.',',')+' ayrıca uygulanır; “Diğer vergiler” satırına gir.':'')+
    (m.tarimdaSutunYok?' Tarım ürünlerinde bu ülke için tabloda ayrı sütun yok; anlaşmadaki kota ve tavizleri ayrıca kontrol et.':'');
}
function updateCalcPreview() {
  if(!activeRow)return;
  $('calc-bases').textContent='';
  const form=$('row-calc'), importing=$('direction').value==='İthalat';
  renderExciseGuide($('calc-otv-guide'),{
    code:importing?form.elements.gtip.value:'', date:form.elements.taxDate.value,
    rate:form.elements['otvTotal-rate'], amount:form.elements['otvTotal-amount'],
    disabled:form.elements.pureSpecific.checked,
    onChoice:()=>form.elements['otvTotal-rate'].dispatchEvent(new Event('input',{bubbles:true}))
  });
  const code=importing?form.elements.gtip.value:'',date=form.elements.taxDate.value;
  let matches=importing&&!form.elements.manualTariff.checked?gtipTaxes(code,date):[];
  menseHesapla(importing&&!form.elements.manualTariff.checked?code:'',date);
  if(menseKural)matches=[...matches.filter(r=>r.kind!=='GV'),menseKural];
  const emyGv=matches.find(r=>r.kind==='GV'&&r.emy);
  if(emyGv&&!menseKural)$('calc-mense-note').textContent='Bu GTİP için Ek Mali Yükümlülük %'+emyGv.emy.replace('.',',')+' (Diğer Ülkeler) ayrıca uygulanır; “Diğer vergiler” satırına gir.';
  renderGeneralVatChoice($('calc-kdv-guide'),{
    code,date,record:matches.find(r=>r.kind==='KDV'),standard:form.elements.standardImport.checked,
    rate:form.elements['kdv-rate'],base:form.elements['kdv-base'],amount:form.elements['kdv-amount'],
    onChoice:()=>form.elements['kdv-rate'].dispatchEvent(new Event('input',{bubbles:true}))
  });
  const context=calcInputs();
  $('calc-tariff').hidden=!importing;
  const fills=tariffRateFill(matches,context);
  for(const key of ['gv','igv','otvTotal','kdv']){
    const field=form.elements[key+'-rate'];
    if(!field)continue;
    if(field.dataset.tariffRate==='true'){
      field.value='';
      field.readOnly=false;
      field.removeAttribute('title');
      delete field.dataset.tariffRate;
    }
    const {rate,rule}=fills[key];
    if(rate!==null){
      field.value=rate;
      field.readOnly=true;
      field.dataset.tariffRate='true';
      field.title='Tarife: '+taxRateText(rule)+' · '+taxPeriodText(rule);
    }
  }
  const kind=matches.find(r=>r.kind==='ÖTV')?.method;
  const otoNot=otomatikAlanlar(code,date,matches,importing);
  const ozelGtip=importing&&/^\d{12}$/.test(dig(code))&&requiresSpecialExcise(code)&&!['sigara','bira'].includes(kind);
  $('calc-ozel-sec').hidden=!(ozelGtip||form.elements.ozelOtv.checked);
  $('calc-ozel-fields').hidden=!form.elements.ozelOtv.checked;
  if(form.elements.ozelOtv.checked){
    const b=form.elements.ozelBirim.value, tutun=/^24/.test(dig(code));
    for(const el of $('calc-ozel-fields').querySelectorAll('[data-ozel]')){
      const t=el.dataset.ozel;
      el.hidden=t==='miktar'?!['adet','gram'].includes(b):t==='litre'?!['litre','saf-litre','litre-derece'].includes(b):t==='derece'?!['saf-litre','litre-derece'].includes(b):t==='tutun'?!tutun:t==='alkol'?tutun:false;
    }
  }
  $('calc-specific-fields').hidden=!context.pureSpecific;
  const manual=context.pureSpecific||context.ozelOtv||Object.values(context.taxes.otvTotal).some(v=>String(v).trim());
  $('calc-cig-fields').hidden=manual||kind!=='sigara';
  $('calc-beer-fields').hidden=manual||kind!=='bira';
  const note=$('calc-tariff-note');note.replaceChildren();
  if(importing&&!context.manualTariff&&!validDate(context.taxDate)){
    note.textContent='Oranların otomatik dolması için vergiye esas tarihi gir.';
  }else if(importing&&context.useTariff&&kapsamUyarisi(context.taxDate)){
    note.textContent=kapsamUyarisi(context.taxDate)+' Geçerli oranı veya tutarı elle gir; manuel giriş önceliklidir.';
  }else if(importing&&context.useTariff){
    if(!/^\d{12}$/.test(form.elements.gtip.value.trim().replaceAll('.',''))){
      note.textContent='Otomatik oran için 12 haneli GTİP gir veya listeden seç.';
    } else {
      for(const r of matches){
        const a=tag('a',r.kind+' '+taxRateText(r));a.href=r.source;a.title=r.authority;
        note.append(a,' ('+taxPeriodText(r)+') · ');
      }
      const missing=['GV','İGV','ÖTV','KDV','TRT bandrolü','Kültür kesintisi'].filter(k=>!matches.some(r=>r.kind===k));
      if(missing.length)note.append('Otomatik kayıt yok: '+missing.join(', ')+'. Geçerli tutarı gir; uygulanmıyorsa 0 yaz. Manuel giriş önceliklidir.');
      if(kind==='nispi'&&!context.standardImport)note.append(' Kaynaklı nispi ÖTV ve KDV için standart ithalat matrahını aç. Alternatif olarak oran ve matrahı elle gir.');
      if(otoNot)note.append(' '+otoNot);
      if(ozelGtip&&!context.ozelOtv)note.append(' Bu GTİP III sayılı listede (özel ÖTV). “Özel ÖTV” hesabını aç'+(ucuncuListeBul(code,date).length?'; oran ve tutarlar kayıttan dolar.':'; bu kod için kayıtlı satır yok, oran ve tutarları yürürlükteki listeden yaz.'));
    }
  }

  for(const button of $('calc-taxes').querySelectorAll('.tax-not-applicable')){
    button.disabled=[...button.closest('tr').querySelectorAll('input')].some(el=>el.value.trim());
  }
  const direction=$('direction').value, pending=optionalBlanks(context,direction);
  const resolve=$('calc-optional-resolve');
  resolve.hidden=!pending.length;
  resolve.textContent=pending.length?pendingLabel(pending)+' uygulanmıyor: 0 TL gir ve hesapla':'';
  const hint=$('calc-matrah-status');
  hint.textContent=pending.length?pendingLabel(pending)+' henüz belirlenmedi. Bu kalemler netleşene kadar matrah önizlemesi koşulludur.':'';
  try {
    const draft=readCalcRow(), preview=calculateWithBases(draft,context,direction);
    putAutoBases(preview.result,preview.pending.length>0);
    // Canlı hesap: girdiler yeterliyse sonuç kendiliğinden görünür; Hesapla’ya basmak gerekmez.
    if(preview.result.audit.some(t=>!preview.pending.includes(t.key))){
      if(!preview.pending.length)checkedCalculation={signature:hesapImzasi(draft,context,direction),result:preview.result};
      showCalculation(preview.result,preview.pending,draft,{sessiz:true});
    }
  } catch {}
}
const dig=v=>String(v??'').replace(/\D/g,'');
function hesapImzasi(draft,request,direction){
  const itemKeys=Object.fromEntries(['description','model','gtip','quantity','unit','fob'].map(key=>[key,draft[key]]));
  return JSON.stringify([itemKeys,request,direction]);
}
// GTİP'ten kendiliğinden dolan diğer alanlar: Ek Mali Yükümlülük (GV kaydı veya menşe tablosu) ve TRT bandrolü (2022/5610 listesi).
// Kullanıcı alana yazarsa değer onun olur ve bir daha ezilmez. Kayıt yoksa alan boş kalır; sıfır sayılmaz.
const OTO_ALANLAR=['emy-rate','trt-rate','trt-amount','ozelOran','ozelAsgari','ozelBirim','ozelMaktu','ozelMaktuAdet','ozelKaynak','ozelYururluk'];
function otomatikAlanlar(code,date,matches,importing){
  const form=$('row-calc'), d=dig(code);
  $('calc-trt-guide').replaceChildren();
  for(const n of OTO_ALANLAR){const f=form.elements[n];if(f?.dataset.otomatik==='true'){f.value='';f.removeAttribute('title');delete f.dataset.otomatik;}}
  $('calc-ozel-guide').replaceChildren();
  if(form.elements.ozelOtv.dataset.otomatik==='true'){form.elements.ozelOtv.checked=false;delete form.elements.ozelOtv.dataset.otomatik;}
  if(!importing||form.elements.manualTariff.checked||d.length!==12||!validDate(date)||kapsamUyarisi(date))return '';
  const bos=key=>['rate','base','amount'].every(t=>!form.elements[key+'-'+t]?.value.trim());
  const yaz=(n,v,baslik)=>{const f=form.elements[n];f.value=v;f.dataset.otomatik='true';f.title=baslik;};
  const not=[];
  const gv=matches.find(r=>r.kind==='GV');
  let emy=null;
  if(menseKural&&menseVeri){const m=menseOrani(menseVeri,d,ulkeBul(form.elements.mense.value));emy=m?.EMY?.oran??null;}
  else emy=gv?.emy??null;
  if(emy&&Number(emy)>0&&bos('emy')){yaz('emy-rate',emy,'3350 sayılı Karar, IV sayılı Liste');not.push('EMY %'+String(emy).replace('.',',')+' kayıttan dolduruldu.');}
  if(bos('trt')){
    const s=trtBandrolSatirlari(d), oranlar=[...new Set(s.map(x=>x.oran))];
    if(oranlar.length===1){yaz('trt-rate',oranlar[0],'2022/5610 sayılı Karar · '+s[0].cihaz);not.push('TRT bandrolü %'+oranlar[0].replace('.',',')+' ('+s[0].cihaz+') listeden dolduruldu; yalnız ticari ithalatta ve yayın alabilen cihazda alınır, değilse 0 yaz.');}
    else if(oranlar.length>1){
      // Aynı kod birden çok cihaz satırında: eşyaya uyan satır kullanıcı tarafından seçilir (tahmin edilmez).
      const kap=$('calc-trt-guide');
      kap.append(tag('p','TRT bandrolü: bu kod listede birden çok cihaz satırında. Eşyaya uyanı seç:'));
      for(const x of s){
        const b=tag('button',x.cihaz.split(' (')[0]+' %'+x.oran.replace('.',','));b.type='button';b.title=x.cihaz;
        b.addEventListener('click',()=>{const f=form.elements['trt-rate'];f.value=x.oran;f.title='2022/5610 sayılı Karar · '+x.cihaz;f.dispatchEvent(new Event('input',{bubbles:true}));});
        kap.append(b,' ');
      }
    }
    else if(!trtOlasi(d).length){yaz('trt-amount','0','2022/5610 sayılı Karar listesinde yok');not.push('TRT bandrolü: bu GTİP bandrol listesinde yok, 0 yazıldı.');}
  }
  // III sayılı liste (alkol, tütün): oran, asgari maktu, maktu, kaynak ve yürürlük kayıttan dolar.
  // Bira (13.12.2026'dan) ve sigara kendi yardımcılarıyla hesaplanır; birden çok satır varsa kullanıcı seçer.
  const ozel=matches.some(r=>r.kind==='ÖTV'&&['sigara','bira'].includes(r.method))?[]:ucuncuListeBul(d,date);
  const ozelYaz=x=>{
    const elle=['ozelOran','ozelAsgari','ozelBirim','ozelMaktu','ozelKaynak','ozelYururluk'].some(n=>form.elements[n].value.trim()&&form.elements[n].dataset.otomatik!=='true');
    if(elle)return false;
    if(!form.elements.ozelOtv.checked&&!form.elements.ozelOtv.dataset.kullanici){form.elements.ozelOtv.checked=true;form.elements.ozelOtv.dataset.otomatik='true';}
    const baslik=x.dayanak;
    yaz('ozelOran',x.oran,baslik);yaz('ozelAsgari',x.asgari,baslik);yaz('ozelBirim',x.birim,baslik);
    if(x.maktu){yaz('ozelMaktu',x.maktu,baslik);
      const miktar=Number(form.elements.ozelMiktar.value), taban=maktuTabani(x);
      if(miktar>0&&!(form.elements.ozelMaktuAdet.value.trim()&&form.elements.ozelMaktuAdet.dataset.otomatik!=='true'))yaz('ozelMaktuAdet',String(Math.round(miktar/taban*10000)/10000),'Maktu tutar '+taban+' '+x.maktuBirim+' başına: '+miktar+' ÷ '+taban);}
    yaz('ozelKaynak',(x.dayanak+' · '+x.gtip).slice(0,170),baslik);yaz('ozelYururluk',x.baslangic,baslik);
    return true;
  };
  const secili=ozel.length>1?ozel.find(x=>form.dataset.ozelSecim===d+':'+x.secim):null;
  const tek=ozel.length===1?ozel[0]:secili;
  if(tek&&ozelYaz(tek))not.push('Özel ÖTV (III sayılı liste '+tek.gtip+(secili?', '+tek.ad:'')+'): '+ucuncuListeMetni(tek)+' kayıttan dolduruldu'+(tek.maktu?'; maktu tutar '+maktuTabani(tek)+' '+tek.maktuBirim+' başına, ambalaj sayısı miktardan hesaplanır':'')+'.');
  if(ozel.length>1){
    const kap=$('calc-ozel-guide');
    kap.append(tag('p','Özel ÖTV: bu kod III sayılı listede birden çok satırda. Eşyaya uyanı seç:'));
    for(const x of ozel){
      const b=tag('button',x.ad.replace('Tütün yerine geçen maddelerden yapılmış ','')+' · '+ucuncuListeMetni(x));b.type='button';b.title=x.dayanak;
      if(secili===x)b.setAttribute('aria-pressed','true');
      b.addEventListener('click',()=>{form.dataset.ozelSecim=d+':'+x.secim;form.elements.gtip.dispatchEvent(new Event('input',{bubbles:true}));});
      kap.append(b,' ');
    }
  }
  return not.join(' ');
}
function documentValuePreview(result,draft){
  if(!result.fields.value)return '—';
  const activeIndex=rows.indexOf(activeRow), proposed=[...rows];
  const calculated={...draft,...result.fields,_savedCalc:true,_calcDirection:result.direction,_calcStale:false};
  if(activeIndex===-1)proposed.push(calculated);
  else proposed[activeIndex]=calculated;
  if(proposed.some(row=>row._savedCalc && (row._calcStale||row._calcDirection!==result.direction)))return '— (diğer kalemleri yeniden hesapla)';
  try {
    const {items,sums}=validate(proposed);
    return reportTotals(items,result.direction).firstUnchecked<0
      ? asTl(sums.value.amount)+' TL'
      : '— (diğer kalemlerde doğrulama eksik)';
  } catch {
    return '— (diğer kalemleri kontrol et)';
  }
}
function showCalculation(result,pending=[],draft,{sessiz=false}={}){
  const f=result.fields;
  const lines=$('calc-result-lines');lines.replaceChildren();
  for(const t of result.audit){
    if(pending.includes(t.key))continue;
    const row=tag('tr'), label=tag('th',t.short);label.scope='row';
    const rate=t.rule?taxRateText(t.rule):t.rate&&/^\d+(?:[.,]\d+)?$/.test(t.rate)?'%'+t.rate.replace('.',','):t.rate||'—';
    const amount=tag('td',t.amount+' TL');amount.className='amount';
    row.append(label,tag('td',t.basis||'—'),tag('td',rate),amount);lines.append(row);
  }
  putAutoBases(result,pending.length>0);
  const provisional=!result.complete?' (ön hesap)':'';
  // Gümrüklenmiş değer belirgin ve ayrı satırda; koşullu sonuçta (TRT/kültür belirtilmeden) değer gösterilmez.
  const calcValue=pending.length?null:f.value;
  $('calc-preview').replaceChildren(
    tag('strong','Kalemin gümrüklenmiş değeri: '+(calcValue?asTl(cents(calcValue))+' TL':'—')),
    tag('span','Belge toplam gümrüklenmiş değeri (önizleme): '+(pending.length?'—':documentValuePreview(result,draft))),
    tag('span',(pending.length?'Koşullu: '+pendingLabel(pending)+' uygulanmıyorsa. ':'')+'Vergi toplamı'+provisional+': '+result.knownTax+' TL'));
  if(result.directTotal)$('calc-preview').append(tag('span','Kıymet + hesaplanan vergi (ön hesap): '+asTl(cents(result.directTotal))+' TL'));
  $('calc-bases').textContent=[
    ...(pending.length?['Kaydetmek için '+pendingLabel(pending)+' durumunu belirt. Uygulanmıyorsa aşağıdaki düğmeyle doğrula. Uygulanıyorsa vergi satırına tutar veya matrah ve oran girip tekrar hesapla.']:[]),
    ...result.audit.filter(t=>t.notes).map(t=>t.notes),
    ...(result.missingTariff.length?['Eksik vergi kalemleri var; toplam koşulludur.']:[]),
    ...(result.provisionalBasis?['Gümrüklenmiş değer için '+(result.direction==='İthalat'?'CIF':'FOB')+' gerekli. Kullanılan kıymet: '+result.provisionalBasis+'.']:!f.value?['Vergi dökümü tamamlanmadan gümrüklenmiş değer hesaplanmaz.']:[])
  ].join(' · ');
  $('calc-results').hidden=false;
  $('save-item').disabled=pending.length>0;
  $('save-next-item').disabled=pending.length>0;
  if(!sessiz)$(pending.length?'calc-optional-resolve':'calc-preview').focus();
}
function updateDirectionFields(){
  if(!activeRow)return;
  const direction=$('direction').value,row=activeRow;
  const form=$('row-calc');
  const label=form.elements.description.value.trim(), qty=form.elements.quantity.value, unit=form.elements.unit.value.trim();
  $('calc-item').textContent=[label||'Eşya cinsi girilmedi',qty&&unit?qty+' '+unit:'Miktar/birim girilmedi',direction].join(' · ');
  $('use-verified-value-wrap').hidden=!form.elements.directValue.value||form.elements.directValue.validity.stepMismatch;
  $('use-verified-value').textContent='Doğrulanmış '+(direction==='İthalat'?'CIF':'FOB')+' olarak kullan';
  $('use-verified-value').disabled=Boolean(['totalFob','unitFob','cif','freight','insurance'].some(name=>form.elements[name].value)||form.elements.zeroCosts.checked);
  $('import-values').hidden=direction!=='İthalat';
  $('standard-import-fields').hidden=direction!=='İthalat';
  $('standard-import').disabled=direction!=='İthalat';
  updateStandardFields();
  for(const input of $('import-values').querySelectorAll('input'))input.disabled=direction!=='İthalat';
  for(const el of $('calc-taxes').querySelectorAll('input[data-default-value]'))el.placeholder=direction==='İthalat'?'Otomatik: CIF':'Otomatik: FOB';
}
function updateStandardFields(){
  const enabled=!$('standard-import').disabled&&$('standard-import').checked;
  $('standard-import-more').hidden=!enabled;
  $('row-calc').elements.vatExtras.disabled=!enabled;
}
$('standard-import').addEventListener('input',updateStandardFields);
$('row-calc').elements.directValue.addEventListener('input',()=>{
  const control=$('row-calc').elements.directValue;
  const first=Boolean(control.value)&&control.dataset.entered!=='true';
  control.dataset.entered=String(Boolean(control.value));
  if(first&&$('direction').value==='İthalat'&&!$('standard-import').dataset.kullanici)
    $('standard-import').checked=true;
});
$('use-verified-value').addEventListener('click',()=>{
  const form=$('row-calc'),f=form.elements;
  if(!activeRow||!f.directValue.value||!f.directValue.validity.valid||$('use-verified-value').disabled)return;
  const target=$('direction').value==='İthalat'?f.cif:f.totalFob;
  target.value=f.directValue.value;
  f.directValue.value='';
  f.directValue.dataset.entered='false';
  $('detailed-values').open=true;
  resetCalculation();
  updateDirectionFields();
  updateCalcPreview();
  target.focus();
});
$('direction').addEventListener('change',()=>{resetCalculation();updateDirectionFields();$('all-taxes').checked=false;updateCalcPreview();});
// Havuzdan doldurma: eşya adı havuzdaki bir kayıtla tam eşleşince GTİP, birim, kıymet ve
// (yalnız aynı vergiye esas tarihte) oranlar yazılır. Elle doldurulmuş GTİP/kıymet ezilmez.
function poolFillAllowed(form){
  const f=form.elements;
  return form.dataset.poolFill===JSON.stringify([f.gtip.value,f.directValue.value])||(!f.gtip.value.trim()&&!f.directValue.value.trim());
}
function fillFromPool(){
  const form=$('row-calc'), f=form.elements;
  if(!activeRow||$('direction').value!=='İthalat'||!poolFillAllowed(form))return;
  let recipe;
  try {recipe=findRecipe(readBank(),f.description.value,f.taxDate.value);} catch {return;}
  if(!recipe)return;
  const fill=recipeFill(recipe,{quantity:f.quantity.value,taxDate:f.taxDate.value});
  f.gtip.value=fill.gtip;f.unit.value=fill.unit;f.quantity.value=fill.quantity;f.taxDate.value=fill.taxDate;
  f.directValue.value=fill.directValue;f.directValue.dataset.entered='true';
  $('standard-import').checked=true;
  form.dataset.poolUnit=fill.unitValue;form.dataset.poolValue=fill.directValue;
  resetCalculation();updateDirectionFields();updateCalcPreview();
  if(fill.rates)for(const [key,rate] of Object.entries(fill.rates)){
    const field=f[key+'-rate'];
    if(field&&field.dataset.tariffRate!=='true'&&!field.value.trim()&&!f[key+'-amount'].value.trim()&&!f[key+'-base'].value.trim())field.value=rate;
  }
  form.dataset.poolFill=JSON.stringify([f.gtip.value,f.directValue.value]);
  updateCalcPreview();
  $('pool-fill-note').textContent=fill.note;
}
function followPoolQuantity(){
  const form=$('row-calc'), f=form.elements;
  if(!form.dataset.poolUnit||f.directValue.value!==form.dataset.poolValue||!/^\d{1,8}$/.test(f.quantity.value)||+f.quantity.value<1)return;
  const [lira,kurus]=form.dataset.poolUnit.split('.');
  const total=(BigInt(lira)*100n+BigInt(kurus))*BigInt(f.quantity.value);
  f.directValue.value=(total/100n)+'.'+String(total%100n).padStart(2,'0');
  form.dataset.poolValue=f.directValue.value;
  form.dataset.poolFill=JSON.stringify([f.gtip.value,f.directValue.value]);
}
$('calc-description').addEventListener('change',fillFromPool);
$('calc-description').addEventListener('input',fillFromPool);
$('row-calc').elements.quantity.addEventListener('input',followPoolQuantity);
// Menşe seçeneklerini doldur
{const sel=$('calc-mense');for(const u of ULKELER){const o=document.createElement('option');o.value=u.ad;o.textContent=u.ad;sel.append(o);}
 sel.addEventListener('change',()=>{if(sel.value)menseYukle();});}
$('row-calc').addEventListener('input',event=>{
  if(event.target.closest('#calc-pool'))return; // Havuz adı hesabı değiştirmez.
  if(event.target.dataset.otomatik==='true'){delete event.target.dataset.otomatik;event.target.removeAttribute('title');}
  if(event.target.name==='ozelOtv')event.target.dataset.kullanici='true';
  if(event.target.id==='standard-import')event.target.dataset.kullanici='true';
  else if($('direction').value==='İthalat'&&!$('standard-import').dataset.kullanici&&/^\d{12}$/.test(dig(event.target.form.elements.gtip.value))&&['gtip','directValue','cif','totalFob','unitFob'].includes(event.target.name))
    $('standard-import').checked=true;
  if(['gtip','taxDate','manualTariff'].includes(event.target.name))$('all-taxes').checked=false;
  resetCalculation(checkedCalculation?'Girdi değişti. Kaydetmeden önce yeniden hesapla.':undefined);
  updateDirectionFields();updateCalcPreview();
});
$('calc-optional-resolve').addEventListener('click',()=>{
  if(!activeRow)return;
  const form=$('row-calc'), pending=optionalBlanks(calcInputs(),$('direction').value);
  if(!pending.length)return;
  for(const key of pending)form.elements[key+'-amount'].value='0';
  resetCalculation();
  updateCalcPreview();
  form.requestSubmit($('calculate-item'));
});
$('row-calc').addEventListener('submit',event=>{
  event.preventDefault();
  if(!activeRow) return;
  const request=calcInputs();
  try {
    const draft=readCalcRow();
    const direction=$('direction').value;
    const itemKeys=Object.fromEntries(['description','model','gtip','quantity','unit','fob'].map(key=>[key,draft[key]]));
    const signature=JSON.stringify([itemKeys,request,direction]);
    if(!event.submitter||event.submitter.id==='calculate-item'){
      resetCalculation();
      const {result,pending}=calculateWithBases(draft,request,direction);
      updateCalcPreview();
      if(!result.audit.some(t=>!pending.includes(t.key)))throw new Error('En az bir vergi hesapla. Yalnız uygulanmadığını doğruladığın vergiye 0 gir.');
      if(!pending.length)checkedCalculation={signature,result};
      showCalculation(result,pending,draft);
      return;
    }
    if(!checkedCalculation||checkedCalculation.signature!==signature){
      resetCalculation();
      throw new Error('Kaydetmeden önce Hesapla’ya bas.');
    }
    const {result}=checkedCalculation, activeIndex=rows.indexOf(activeRow);
    if(activeIndex<0){if(rows.length>=LIMIT)throw new Error('Kalem sınırına ulaşıldı.');rows.push(activeRow);}
    documentDirection=direction;
    delete activeRow.otvFixed;delete activeRow.otvApplied;
    Object.assign(activeRow,itemKeys,result.fields,
      {_savedCalc:request,_calcDirection:documentDirection,_calcStale:false,_editedKeys:null});
    const poolName=$('pool-name').value.trim()||[draft.description,draft.model].filter(Boolean).join(' · ').slice(0,120);
    const pool=autoPool(poolName,draft,request,result);
    if(pool.saved)cartDraft.refresh();
    const at=rows.indexOf(activeRow),next=at+1;
    editor();
    if(show() && !result?.complete) status(result?.provisionalBasis
      ? result.provisionalBasis==='Kıymet'?'Kıymet üzerinden vergi ön hesabı kaydedildi. Resmî gümrüklenmiş değer hesaplanmadı.':result.provisionalBasis+' üzerinden ön hesap satıra aktarıldı. '+(result.direction==='İthalat'?'CIF':'FOB')+' eksik; gümrüklenmiş değer hesaplanmadı.'
      : 'Kalem hesaplandı. Vergiler eksiksiz onaylanmadığı için gümrüklenmiş değer boş bırakıldı.');
    status([$('status').textContent,pool.message].filter(Boolean).join(' '));
    if(event.submitter?.id==='save-next-item'&&next<LIMIT)openCalculator(rows[next]??{},next+1);
    else $('row-dialog').close();
  } catch(err) {
    updateCalcPreview();
    $('calc-error').textContent=err.message;$('calc-error').hidden=false;
  }
});


const cartDraft=mountCart(items=>{
  if(documentDirection!=='İthalat')throw new Error('Kayıtlı hesaplar yalnız ithalat yönünde kullanılabilir.');
  if(rows.length+items.length>LIMIT)throw new Error('Belgede en fazla '+LIMIT+' kalem olabilir.');
  const count=rows.length;
  rows.push(...items);
  if(!show()){
    const reason=$('status').textContent;
    rows.length=count;
    throw new Error('Sepet aktarılmadı. '+reason);
  }
  $('filter').value='';editor();
});

const draftFields=['office','event-date','detection-date','paste','notes','filter'];
let draftTimer;
function getDialogDraft(){
  if(!$('row-dialog').open||!activeRow)return null;
  const form=$('row-calc');
  return {
    row:rows.indexOf(activeRow),direction:$('direction').value,
    detailed:$('detailed-values').open,
    fields:Object.fromEntries([...form.querySelectorAll('input[name],select[name]')]
      .filter(el=>el.dataset.tariffRate!=='true')
      .map(el=>[el.name,el.type==='checkbox'?el.checked:el.value])),
    allTaxes:$('all-taxes').checked,
  };
}
function persistDraft(){
  clearTimeout(draftTimer);
  try {
    const fields=Object.fromEntries(draftFields.map(id=>[id,$(id).value]));
    const dialog=getDialogDraft(),cart=cartDraft.snapshot();
    if(!rows.length&&!dialog&&!cart.entries.length&&!Object.values(fields).some(Boolean)){
      clearDraft();$('draft-status').textContent='Belge bu sekmede otomatik saklanır.';return;
    }
    saveDraft({
      rows,direction:documentDirection,bankOpen:$('tax-bank').open,
      noteOpen:$('notes').closest('details').open,
      fields,dialog,cart
    });
    $('draft-status').textContent='Belge bu sekmede kaydedildi.';
  } catch(e){
    $('draft-status').textContent='Belge kaydedilemedi. Bu sekmeyi yenilemeden önce yazdır.';
  }
}
function queueDraft(){
  clearTimeout(draftTimer);
  draftTimer=setTimeout(persistDraft,200);
}
function restoreDraft(){
  try {
    const draft=readDraft();
    if(!draft)return;
    rows=draft.rows;
    documentDirection=draft.direction==='İhracat'?'İhracat':'İthalat';
    for(const id of draftFields)if(typeof draft.fields[id]==='string')$(id).value=draft.fields[id];
    $('tax-bank').open=Boolean(draft.bankOpen);
    $('notes').closest('details').open=Boolean(draft.noteOpen);
    cartDraft.restore(draft.cart);
    editor();
    if(rows.length)show();
    if(draft.dialog){
      const i=draft.dialog.row, form=$('row-calc');
      if(i===-1||Number.isInteger(i)&&rows[i]){
        openCalculator(i===-1?{}:rows[i],i===-1?rows.length+1:i+1,draft.dialog.fields);
        for(const el of form.querySelectorAll('input[name],select[name]')){
          const value=draft.dialog.fields?.[el.name];
          if(el.type==='checkbox'){if(typeof value==='boolean')el.checked=value;}
          else if(typeof value==='string')el.value=value;
        }
        $('direction').value=draft.dialog.direction==='İhracat'?'İhracat':'İthalat';
        $('all-taxes').checked=Boolean(draft.dialog.allTaxes);
        $('detailed-values').open=Boolean(draft.dialog.detailed);
        form.elements.directValue.dataset.entered=String(Boolean(form.elements.directValue.value));
        updateDirectionFields();
        updateCalcPreview();
      }
    }
    $('draft-status').textContent='Belge bu sekmede geri yüklendi.';
  } catch(e){$('draft-status').textContent='Bu sekmedeki belge açılamadı. Yeni bir belgeyle devam edebilirsin.';}
}
restoreDraft();
for(const event of ['input','change','submit','click']){
  // Save after row, dialog and cart event handlers have updated application state.
  $('workspace').addEventListener(event,queueDraft);
}
$('row-dialog').addEventListener('close',queueDraft);
window.addEventListener('pagehide',persistDraft);
$('draft-clear').addEventListener('click',()=>{
  if(!window.confirm('Bu sekmedeki belge taslağı ve sepet temizlensin mi? Kayıtlı ürünler silinmez.'))return;
  if($('row-dialog').open)$('row-dialog').close();
  activeRow=null;rows=[];documentDirection='İthalat';
  for(const id of draftFields)$(id).value='';
  personEntries.replaceChildren();renderPeople();
  cartDraft.restore(null);
  try{clearDraft();}catch {}
  editor();invalidate();
  $('draft-status').textContent='Belge temizlendi. Kayıtlı ürünler duruyor.';
});
