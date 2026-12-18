import { renderExciseGuide, renderGeneralVatChoice } from '../modules/otv-guide-controls.js';
import { fromGeneral, storeRecipe } from '../modules/tax-bank.js';
import { formatMoney, moneyInput, readSheet, aggregate, rowAmounts, hasInput, COLUMNS, TAXES } from './sheet.js';
import { readResearchHandoff } from '../modules/research-handoff.js';
import { taxRateText } from '../modules/gtip-tax.js';
import { kapsamUyarisi } from '../modules/veri-kapsami.js';
import { syncBandrol } from '../modules/bandrol-controls.js';
import { calculateCustomsOnly, getCustomsRate, getNispiExcise, getStandardVat, normalizeTariff, validDate } from '../hesaplama.js';
const $ = id => document.getElementById(id);
const form = $('general-form'), date = $('general-date'), gtip = $('general-gtip');
const today = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul'}).format(new Date());
date.value=today;
let active=null,pending=null; const records=[];
let context;
const tag=(type,text='')=>Object.assign(document.createElement(type),{textContent:text});
function controls(){
  const signature=date.value + ':' + gtip.value.replace(/\./g,'').trim();
  if(context!==signature){
    for(const id of ['general-gv','general-igv','general-gv-source','general-igv-source']) $(id).value='';
    $('general-manual').open=false;
    const extra= form.querySelector('#finish-taxes');
    extra.open=false;
    for(const field of extra.querySelectorAll('input, select')) {
      if(field.type==='checkbox') field.checked=false;
      else field.value='';
    }
    context=signature;
  }
  let key=null;
  try { key=normalizeTariff(gtip.value); } catch {}
  let any=false;
  for(const [kind,id] of [['GV','general-gv-group'],['İGV','general-igv-group']]){
    const active=validDate(date.value)&&!getCustomsRate(kind,key,date.value);
    $(id).hidden=!active;
    for(const f of $(id).querySelectorAll('input'))f.disabled=!active;
    any ||= active;
  }
  const otv=getNispiExcise(key,date.value), vat=getStandardVat(key,date.value), hint=$('general-otv-hint');
  hint.replaceChildren();
  for(const r of [otv,vat].filter(Boolean)){
    const link=tag('a',r.kind+' '+taxRateText(r)+' · '+r.authority);link.href=r.source;
    hint.append(link,' · ');
  }
  if(otv||vat)hint.append('Standart ithalat matrahı açık ve ilgili satır boşsa oran otomatik uygulanır. “ÖTV uygulanmaz” her durumda %0’dır.');
  const kapsam=kapsamUyarisi(date.value);
  if(kapsam){const p=tag('p',kapsam);p.className='degisim';hint.prepend(p);}
  renderExciseGuide($('general-otv-guide'),{
    code:key,date:date.value,rate:form.elements.manualOtvRate,amount:form.elements.manualOtvAmount,
    onChoice:()=>{form.querySelector('#finish-taxes').open=true; form.elements.manualOtvRate.dispatchEvent(new Event('input',{bubbles:true}));}
  });
  renderGeneralVatChoice($('general-kdv-guide'),{
    code:key,date:date.value,record:vat,standard:form.elements.autoTaxBase.checked,
    rate:form.elements.manualKdvRate,base:form.elements.manualKdvBase,amount:form.elements.manualKdvAmount,
    onChoice:()=>form.elements.manualKdvRate.dispatchEvent(new Event('input',{bubbles:true}))
  });
  $('general-manual').hidden=!any;syncBandrol(form);$('result').hidden=true;$('message').hidden=true;pending=null;
}
form.addEventListener('input', event=>{
  if(event.target.name!=='completeTaxes') form.elements.completeTaxes.checked=false;
  controls();
});
form.addEventListener('change',controls);
controls();
function tl(amount){
  const [whole,decimal]=amount.split('.');
  return whole.replace(/\B(?=(\d{3})+(?!\d))/g,'.')+','+decimal+' TL';
}
form.addEventListener('submit',e=>{
  e.preventDefault();
  try {
    const data=Object.fromEntries(new FormData(form));
    const result=runCalculation(data,active?.key??{});
    pending={data,result};
    $('scope').textContent= date.value.split('-').reverse().join('.')+' · Diğer Ülkeler'+(result.tariff?' · '+result.tariff:'');
    $('unresolved').replaceChildren(...result.unresolved.map(text=>tag('li',text)));
    const lines=$('general-lines');lines.replaceChildren();
    for(const row of result.rows){
      const group=tag('div');group.className='line';
      group.append(tag('span',row.label),tag('strong',tl(row.amount)));
      const note=tag('small',(row.basis?(row.basis.includes('TL')?row.basis:tl(row.basis))+' matrah · ':'')+row.rate+' · ');
      note.className='tax-evidence';
      if(row.source||row.legalSource){
        const a=tag('a',row.authority);a.href=row.source||row.legalSource;a.rel='noopener noreferrer';note.append(a);
        if(row.start)note.append((row.verificationOnly?' · Tablo kapsamı: ':' · Yürürlük: ')+row.start);
        if(row.checkedThrough)note.append(' · Pilot kapsamı sonu: '+row.checkedThrough);
        if(row.manual)note.append(' · Kullanıcı girdisi');
      }else note.append('Manuel, doğrulanmadı · '+row.authority);
      if(row.notes)note.append(' · '+row.notes);
      lines.append(group,note);
    }
    $('total-state').textContent=result.totals?result.totals.label+' · Resmî tahakkuk değildir.':
      'Toplam ithalat vergisi ve gümrüklenmiş değer hesaplanmadı.';
    if(result.totals){
      for(const [label,amount] of [['Vergi toplamı (koşullu)',result.totals.tax],['Gümrüklenmiş değer (koşullu)',result.totals.customsValueWithTax]]){
        const row=tag('div');row.className='line';row.append(tag('strong',label),tag('strong',tl(amount)));lines.append(row);
      }
    }
    $('empty-summary').hidden=true;$('result').hidden=false;
  } catch(err){$('message').textContent=err.message;$('message').hidden=false;}
});


const status=text=>$('batch-status').textContent=text;
function runCalculation(data,key){
  if(hasInput(key.cif)&&hasInput(key.value))throw new Error('Kıymet ve CIF aynı kalemde ayrı ayrı kullanılmaz. Bir alanı boş bırakın.');
  const preliminary=!hasInput(key.value)&&!hasInput(key.cif)&&hasInput(key.fob)&&moneyInput(key.fob)===data.value;
  const result=calculateCustomsOnly(preliminary?{...data,completeTaxes:''}:data);
  if(preliminary){result.preliminary=true;result.unresolved.unshift('Ön hesap: FOB kullanıldı. İthalat CIF kıymeti doğrulanmadan nihai toplam gösterilmez.');}
  return result;
}
function openRow(record,index){
  active=record;pending=null;
  $('bank-name').value=record.key.name||'';$('bank-count').value='1';$('bank-status').textContent='';
  form.reset();context=null;
  date.value=record.key.date||today;gtip.value=record.key.gtip||'';
  controls();
  if(record.data)for(const [key,value] of Object.entries(record.data)){
    const input=form.elements.namedItem(key);
    if(!input||key==='date'||key==='gtip'||key==='value')continue;
    if(input.type==='checkbox')input.checked=value===input.value;else input.value=value;
  }
  const raw=record.key.value||record.key.cif||record.key.fob||'';
  try{$('general-value').value=moneyInput(raw);}catch{$('general-value').value='';}
  $('general-value').readOnly=!hasInput(record.key.value)&&!hasInput(record.key.cif)&&hasInput(record.key.fob);
  $('general-valuation-note').textContent=record.key.value?'Kıymet tablodan getirildi.':record.key.cif?'CIF, tablodan getirildi.':record.key.fob?'FOB ile ön hesap. Kesinleşmesi için tabloda CIF gir.':'Kıymeti buraya yaz veya tablodan gir.';
  $('batch-dialog-title').textContent=(index+1)+'. kalem · '+(record.key.name||'Vergi hesabı');
  $('empty-summary').hidden=false;
  controls(); $('batch-dialog').showModal();
}
function appendEvidence(target,result){
  const list=tag('ul');
  for(const row of result.rows){
    const li=tag('li',row.label+' · '+tl(row.amount)+' · '+(row.basis?'Matrah '+row.basis+' · ':'')+(row.rate||'')+' · ');
    const src=row.source||row.legalSource;
    if(src){const a=tag('a',row.authority||'Kaynak');try{const url=new URL(src);if(['https:','http:'].includes(url.protocol))a.href=url.href;}catch{}a.rel='noopener noreferrer';li.append(a);}
    else li.append('Manuel / '+(row.authority||'kaynak doğrulanmadı'));
    if(row.start)li.append((row.verificationOnly?' · Tablo kapsamı: ':' · Yürürlük: ')+row.start);
    if(row.checkedThrough)li.append(' · Pilot kapsamı sonu: '+row.checkedThrough);
    if(row.manual)li.append(' · Kullanıcı girdisi');
    list.append(li);
  }
  target.append(list);
}
function renderHeader(t,edit){
  const row=tag('tr');
  for(const label of ['No',...COLUMNS.map(x=>x[1]),...TAXES.map(x=>x[1]),'Vergi toplamı','Gümrüklenmiş değer',...(edit?['İşlem']:[])]){
    const th=tag('th',label);th.scope='col';row.append(th);
  }
  t.tHead.replaceChildren(row);
}
function updateCells(record,tr){
  const amounts=rowAmounts(record.result);
  for(const output of tr.querySelectorAll('[data-amount]'))output.textContent=formatMoney(amounts[output.dataset.amount]);
  const badge=tr.querySelector('.batch-row-status');
  badge.textContent=record.error||(!record.result?'':record.result.preliminary?'FOB ön hesabı':record.result.totals?'Koşullu sonuç':'Eksik vergi');
}
function paint(){
  const t=$('batch-table');renderHeader(t,true);
  const body=t.tBodies[0], frag=document.createDocumentFragment();
  records.forEach((rec,i)=>{
    const tr=tag('tr');tr.append(tag('td',i+1));
    for(const [key,label] of COLUMNS){
      const td=tag('td'),input=tag('input');input.value=rec.key[key]||'';
      input.setAttribute('aria-label',(i+1)+'. kalem '+label);input.maxLength=key==='name'?150:20;
      if(key==='gtip'){input.dataset.gtipPicker='';input.inputMode='decimal';}
      if(key==='date'){input.type='date';input.value=rec.key[key]||'';}
      if(['fob','cif','value'].includes(key))input.inputMode='decimal';
      input.addEventListener('input',()=>{
        rec.key[key]=input.value;rec.result=null;rec.data=null;rec.error='';
        updateCells(rec,tr);refreshSummary();
      });
      td.append(input);tr.append(td);
    }
    for(const key of [...TAXES.map(x=>x[0]),'tax','total']){
      const td=tag('td');td.className='batch-amount';td.dataset.amount=key;tr.append(td);
    }
    const action=tag('td'), edit=tag('button','Hesapla'), del=tag('button','Sil'), badge=tag('small');
    badge.className='batch-row-status';badge.style.display='block';
    edit.type=del.type='button';edit.setAttribute('aria-label',(i+1)+'. kalemi hesapla');del.setAttribute('aria-label',(i+1)+'. kalemi sil');
    edit.onclick=()=>openRow(rec,i);del.onclick=()=>{records.splice(i,1);paint();};
    action.append(edit,del,badge);tr.append(action);frag.append(tr);updateCells(rec,tr);
  });
  body.replaceChildren(frag);refreshSummary();
}
function rowUsed(rec){return !!(rec.key.name||rec.key.gtip||rec.key.fob||rec.key.cif||rec.key.value||rec.result);}
function range(){return records.map((rec,i)=>({rec,i})).filter(({rec})=>rowUsed(rec));}
function refreshSummary(){
  const selected=range();$('batch-count').textContent=selected.length+' kalem';
  const totals=aggregate(selected.map(x=>x.rec.result));
  for(const [target,note] of [['batch-summary','batch-note'],['batch-doc-summary','batch-doc-note']]){
    const dl=$(target);
    dl.replaceChildren();
    for(const [key,title] of [['fob','Girilen FOB'],['cif','Girilen CIF'],['value','Girilen kıymet'],...TAXES,['tax','Toplam vergi'],['total','Gümrüklenmiş değer']]){
      const value=['fob','cif','value'].includes(key)?sumInputs(selected,key):totals[key];
      dl.append(tag('dt',title),tag('dd',formatMoney(value)));
    }
    const pending=selected.filter(({rec})=>!rec.result?.totals).length;
    $(note).textContent=pending?pending+' kalem eksik veya ön hesap. Vergi türlerinde yalnız bulunan tutarlar toplanır; genel vergi ve gümrüklenmiş değer toplamı kesinleştirilmez.':'Toplamlar verilen girdilere bağlıdır. Boş tutar sıfır sayılmaz.';
  }
}
function sumInputs(selected,key){
  let sum=null;
  for(const {rec} of selected){
    try {const n=moneyInput(rec.key[key]);if(n)sum=(sum??0n)+BigInt(n.replace('.',''));}catch {}
  }
  return sum;
}
$('batch-add').onclick=()=>{
  if(records.length>=1000){status('En fazla 1.000 kalem eklenebilir.');return;}
  records.push({key:{date:today}});paint();$('batch-table').querySelector('tbody tr:last-child input')?.focus();
};
$('batch-import').onclick=()=>{
  try{
    const next=readSheet($('batch-paste').value,today);
    if(records.filter(rowUsed).length+next.length>1000)throw new Error('En fazla 1.000 kalem eklenebilir.');
    const used=records.filter(rowUsed);records.splice(0,records.length,...used,...next.map(key=>({key})));
    $('batch-paste').value='';paint();status(next.length+' kalem eklendi.');
  }catch(err){status(err.message);}
};
$('batch-calc').onclick=()=>{
  const selected=range();
  for(const {rec} of selected){
    rec.error='';
    if(rec.result)continue;
    try{
      const data={date:rec.key.date||today,gtip:rec.key.gtip||'',value:moneyInput(rec.key.value||rec.key.cif||rec.key.fob||'')};
      rec.result=runCalculation(data,rec.key);rec.data=data;
    }catch(e){rec.error=e.message;}
  }
  paint();status(selected.length+' kalem kontrol edildi. Eksik oran veya matrah için satırdaki Hesapla seçeneğini aç.');
};
$('batch-close').onclick=()=>$('batch-dialog').close();
$('batch-dialog').addEventListener('close',()=>{active=null;pending=null;});
$('batch-apply').onclick=()=>{
  if(!active||!pending)return;
  const {data,result}=pending;
  const usedFob=result.preliminary;
  active.key.date=data.date;active.key.gtip=data.gtip;
  if(!usedFob)active.key[hasInput(active.key.cif)?'cif':'value']=data.value;
  active.data=data;active.result=result;active.error='';
  $('batch-dialog').close();paint();
  status(usedFob?'FOB ön hesabı satıra aktarıldı.':'Kalem hesabı satıra aktarıldı.');
};
$('bank-save').onclick=()=>{
  if(!pending)return;
  try {
    storeRecipe(fromGeneral($('bank-name').value,$('bank-count').value,pending.data,pending.result));
    $('bank-status').textContent='Kaydedildi. Aynı tarayıcıda KEMTV’nin kayıtlı hesaplar listesinden ekleyebilirsin.';
  } catch (e) {$('bank-status').textContent=e.message;}
};
$('batch-print').onclick=()=>{
  const selected=range();if(!selected.length){status('Yazdırmak için en az bir kalem gir.');return;}
  const table=$('batch-document');renderHeader(table,false);
  const lines=document.createDocumentFragment(), evidence=document.createDocumentFragment();
  for(const {rec,i} of selected){
    const row=tag('tr');row.append(tag('td',i+1));
    for(const [key] of COLUMNS)row.append(tag('td',rec.key[key]||'-'));
    const amounts=rowAmounts(rec.result);
    for(const key of [...TAXES.map(x=>x[0]),'tax','total']){
      const td=tag('td',formatMoney(amounts[key]));td.className='batch-amount';row.append(td);
    }
    lines.append(row);
    if(rec.result){
      const a=tag('article');a.append(tag('h3',(i+1)+'. kalem · '+(rec.key.name||rec.key.gtip||'Eşya')));
      appendEvidence(a,rec.result);
      for(const note of rec.result.unresolved)a.append(tag('p',note));
      if(rec.result.totals)a.append(tag('p','Verilen girdilerle koşullu toplam.'));
      evidence.append(a);
    }
  }
  table.tBodies[0].replaceChildren(lines);$('batch-evidence-list').replaceChildren(evidence);
  $('batch-evidence').hidden=!$('batch-evidence-list').children.length;
  refreshSummary();window.print();
};
const research=readResearchHandoff(location.search);
records.push({key:{date:research?.date||today,gtip:research?.gtip||''}});paint();
if(research)status('Araştırmadaki GTİP ilk kaleme aktarıldı. Kıymeti ekleyip hesabı açabilirsin.');
