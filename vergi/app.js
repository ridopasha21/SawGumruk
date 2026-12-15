import { syncBandrol } from '../modules/bandrol-controls.js';
import { calculateCustomsOnly, getCustomsRate, normalizeTariff, validDate } from '../hesaplama.js';
const $ = id => document.getElementById(id);
const form = $('general-form'), date = $('general-date'), gtip = $('general-gtip');
date.value = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Istanbul'}).format(new Date());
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
  $('general-manual').hidden=!any;syncBandrol(form);$('result').hidden=true;$('message').hidden=true;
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
    const result=calculateCustomsOnly(Object.fromEntries(new FormData(form)));
    $('scope').textContent= date.value.split('-').reverse().join('.')+' · Diğer Ülkeler'+(result.tariff?' · '+result.tariff:'');
    $('unresolved').replaceChildren(...result.unresolved.map(text=>tag('li',text)));
    const lines=$('general-lines');lines.replaceChildren();
    for(const row of result.rows){
      const group=tag('div');group.className='line';
      group.append(tag('span',row.label),tag('strong',tl(row.amount)));
      const note=tag('small',(row.basis?(row.basis.includes('TL')?row.basis:tl(row.basis))+' matrah · ':'')+row.rate+' · ');
      note.className='tax-evidence';
      if(row.source||row.legalSource){
        const a=tag('a',row.authority);a.href=row.legalSource||row.source;a.rel='noopener noreferrer';note.append(a);
        if(row.start)note.append((row.verificationOnly?' · Kaynak kontrolü: ':' · Yürürlük: ')+row.start);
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
    $('result').hidden=false;
  } catch(err){$('message').textContent=err.message;$('message').hidden=false;}
});
$('general-print').addEventListener('click',()=>window.print());
