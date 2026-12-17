import { exciseGuidance, vatGuidance } from './ithalat-otv-kdv.js';

const selected = new WeakMap();
const format = n => n.replace('.',',');
function chooseRate(rate,value,key) {
  selected.set(rate,{value,key});
  delete rate.dataset.tariffRate;
  rate.readOnly=false;
  rate.removeAttribute('title');
  rate.value=value;
}
function clearStaleSelection(rate,key) {
  const saved = selected.get(rate);
  if(saved && saved.key !== key) {
    if(rate.value === saved.value) rate.value='';
    selected.delete(rate);
  }
  // A direct edit belongs to the user, not the dated suggestion.
  if(saved && saved.key === key && rate.value !== saved.value) selected.delete(rate);
}
export function renderExciseGuide(host, { code, date, rate, amount, disabled, onChoice }) {
  const key = String(code ?? '').replaceAll('.','') + ':' + date;
  clearStaleSelection(rate,key);
  host.replaceChildren();
  const guidance = exciseGuidance(code,date);
  if(!guidance) return;
  const p = document.createElement('p');
  const a = document.createElement('a');
  a.textContent=guidance.authority; a.href=guidance.source; a.target='_blank'; a.rel='noopener noreferrer';
  p.append(guidance.message+' ',a);
  host.append(p);
  for(const {percent,label} of guidance.choices ?? []) {
    const button = document.createElement('button');
    button.type='button';
    button.textContent=label+' · %'+format(percent);
    button.disabled=Boolean(disabled || (rate.value && rate.dataset.tariffRate!=='true' && !selected.has(rate)) || amount.value);
    button.addEventListener('click',()=>{
      chooseRate(rate,percent,key);
      onChoice();
      rate.focus();
    });
    host.append(button,' ');
  }
  if(selected.has(rate))host.append('Seçilen oran kullanıcı girişi olarak uygulanır.');
}

// KDV: kesin kayıt yoksa resmî listeye göre seçenekler (ör. tıbbi cihaz %10 / değilse %20) veya özel durum açıklaması.
// Seçim kullanıcının sınıflandırma kararıdır ve elle girilmiş oran gibi yazılır.
export function renderGeneralVatChoice(host,{code,date,record,rate,base,amount,onChoice}) {
  const key=String(code??'').replaceAll('.','')+':'+date;
  clearStaleSelection(rate,key);
  host.replaceChildren();
  if(record)return;
  const guidance=vatGuidance(code,date);
  if(!guidance)return;
  const p=document.createElement('p'), a=document.createElement('a');
  a.textContent=guidance.authority; a.href=guidance.source; a.target='_blank'; a.rel='noopener noreferrer';
  p.append(guidance.message+' ',a);
  host.append(p);
  for(const {percent,label} of guidance.choices ?? []) {
    const button=document.createElement('button');
    button.type='button';
    button.textContent=label+' · KDV %'+format(percent);
    button.disabled=Boolean(amount.value||base.value||(rate.value && rate.dataset.tariffRate!=='true' && !selected.has(rate)));
    button.addEventListener('click',()=>{ chooseRate(rate,percent,key); onChoice(); rate.focus(); });
    host.append(button,' ');
  }
  if(selected.has(rate))host.append('Seçilen oran kullanıcı girişi olarak uygulanır.');
}
