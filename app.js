import { syncBandrol } from './modules/bandrol-controls.js';
import { calculate, getExciseRate, getCustomsRate, normalizeTariff, profiles, validDate } from './hesaplama.js';

import { PASSENGERS } from './modules/special.js';

const byId = id => document.getElementById(id);
const form = byId('form'), element = byId('profile'), date = byId('date');
let report = '';
let manualContext = '';
const create = (tag, text) => Object.assign(document.createElement(tag), {textContent:text});
const trMoney = value => {
  const [integer, decimal] = value.split('.');
  return integer.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + decimal + ' TL';
};
for(const [name,filter] of [['Sigara',([k])=>k==='sigara'],['Alkol',([,x])=>x[1].startsWith('şişe')],['Diğer tütün',([k,x])=>!['sigara','cay'].includes(k)&&!x[1].startsWith('şişe')],['Çay',([k])=>k==='cay']]){
 const group=document.createElement('optgroup');group.label=name;
 for(const [id,[label]] of Object.entries(profiles).filter(filter))group.append(new Option(label,id));
 element.append(group);
}
for(const b of document.querySelectorAll('[data-profile]'))b.addEventListener('click',()=>{element.value=b.dataset.profile;element.dispatchEvent(new Event('change',{bubbles:true}));element.focus();});
date.value = new Intl.DateTimeFormat('sv-SE', {timeZone:'Europe/Istanbul'}).format(new Date());

function displayGroup(id, shown, requireFields = false) {
  const group = byId(id);
  group.hidden = !shown;
  for (const field of group.querySelectorAll('input, select')) {
    field.disabled = !shown;
    field.required = shown && requireFields;
  }
}
function adjust() {
  const unit = profiles[element.value][1];
  const fob = byId('value-mode').value === 'fob';
  const tobacco = getExciseRate('sigara', date.value);
  const tea=element.value==='cay',cig=element.value==='sigara',alcohol=unit.startsWith('şişe');
  let selectedGtip=null;
  try{selectedGtip=normalizeTariff(byId(tea?'tea-gtip':'special-gtip').value);}catch{}
  const context = element.value + ':' + date.value + ':' + (selectedGtip||'');
  if (manualContext !== context) {
    for (const id of ['manual-gv','manual-gv-source','manual-igv','manual-igv-source']) byId(id).value = '';
    byId('manual-duties').open = false;
    const extra= form.querySelector('#finish-taxes');
    extra.open=false;
    for(const field of extra.querySelectorAll('input, select')) {
      if(field.type==='checkbox') field.checked=false;
      else field.value='';
    }
    manualContext = context;
  }
  const gtip = selectedGtip || getExciseRate(element.value, date.value)?.gtip;
  const missingGv = validDate(date.value) && !getCustomsRate('GV', gtip, date.value);
  const missingIgv = validDate(date.value) && !getCustomsRate('İGV', gtip, date.value);
  byId('manual-duties').hidden = !missingGv && !missingIgv;
  const excise=getExciseRate(element.value,date.value);
  const calculated=excise&&(element.value==='sigara'||(element.value==='bira'&&byId('excise-base').value.trim()));
  const helper=!excise&&!tea&&element.value!=='kagit';
  if(!helper)byId('special-use').checked=false;
  displayGroup('tea-fields',tea);displayGroup('special-gtip-field',!tea);
  displayGroup('cig-units',cig);
  displayGroup('cig-size',cig&&byId('cig-unit').value!=='piece',true);
  displayGroup('carton-size',cig&&byId('cig-unit').value==='carton',true);
  displayGroup('special-rules',helper);
  const assisted=helper&&byId('special-use').checked;
  displayGroup('special-values',assisted);
  displayGroup('special-fixed-group',assisted&&!alcohol);
  displayGroup('special-base-group',assisted&&alcohol);
  displayGroup('finish-otv',!calculated&&!assisted);
  const pack=element.value==='sigara'?20:50;
  byId('special-fixed-label').textContent='Maktu (TL / '+pack+' '+(unit==='adet'?'adet':'gram')+')';
  byId('special-min-label').textContent=alcohol?'Asgari maktu (TL / GTİP’e ait ölçü)':'Asgari maktu (TL / '+unit+')';
  syncBandrol(form);

  displayGroup('manual-gv-fields', missingGv);
  displayGroup('manual-igv-fields', missingIgv);
  const shownUnit=cig?({piece:'adet',pack:'paket',carton:'karton'}[byId('cig-unit').value]):unit;
  byId('quantity-label').textContent='Toplam miktar ('+shownUnit+')';
  byId('quantity').step=unit==='gram'||unit==='kg'?'any':'1';
  byId('quantity').min=unit==='gram'||unit==='kg'?'0.001':'1';
  byId('value-label').textContent = fob ? 'Toplam FOB kıymeti' : 'Kıymet (TL)';
  displayGroup('fob-fields', fob, true);
  displayGroup('fx-fields', fob && byId('currency').value !== 'TL', true);
  displayGroup('alcohol-fields', unit.startsWith('şişe'), true);
  displayGroup('retail-fields', (cig&&Boolean(tobacco))||(assisted&&!alcohol), cig&&Boolean(tobacco));
  displayGroup('beer-extra', element.value === 'bira' && Boolean(getExciseRate('bira', date.value)));
  byId('result').hidden = true;
  byId('message').hidden = true;
  byId('copy-status').textContent = '';
  report = '';
}
element.addEventListener('change', () => {
  for (const id of ['quantity','ml','abv','retail','excise-base','special-gtip','special-pct','special-min','special-fixed','special-base','special-source','special-since','tea-gtip','tea-fx','tea-fx-date','tea-fx-source']) byId(id).value = '';
  byId('special-use').checked=false;
  byId('beer-extra').open = false;
});
date.addEventListener('change', () => {
  byId('excise-base').value = '';
  byId('beer-extra').open = false;
});
form.addEventListener('input', event=>{
  if(event.target.name!=='completeTaxes') form.elements.completeTaxes.checked=false;
  adjust();
});
form.addEventListener('change', adjust);
adjust();

function render(input, result) {
  const scope = 'Vergiye esas tarih: ' + input.date + ' · Menşe varsayımı: ' + result.originColumn +
    (result.pilotGtip ? ' · ÖTV tarife satırı: ' + result.pilotGtip : '');
  byId('result-scope').textContent = scope;
  const lines = byId('lines'), unresolved = byId('unresolved');
  lines.replaceChildren();
  unresolved.replaceChildren(...result.unresolved.map(item => create('li',item)));
  const summary = ['Gümrük Muayene Asistanı - TEST', profiles[input.profile][0], scope];
  const show = (label, value) => {
    const row = create('div', '');
    row.className = 'line';
    row.append(create('span', label), create('strong', value));
    lines.append(row);
    summary.push(label + ': ' + value);
  };
  show(input.valueMode === 'fob' ? 'Gümrük kıymeti (girdilerden örnek)' : 'Girilen gümrük kıymeti', trMoney(result.customsValue));
  if (input.valueMode === 'fob' && input.currency !== 'TL') {
    show('FOB (orijinal para birimi)', input.value + ' ' + input.currency);
    show('Manuel kur (' + input.fxDate + ')', input.fx + ' TL · ' + input.fxSource);
  }
  if (result.litres !== null) {
    show('Toplam hacim', result.litres.replace('.', ',') + ' L');
    show('Saf alkol', result.pure.replace('.', ',') + ' L');
  }
  if(input.profile==='sigara')show('Toplam sigara',result.count+' adet');
  if(input.profile==='cay')show('Toplam kuru çay',result.count.replace('.',',')+' kg');
  if(result.passenger){
    const q=result.passenger;
    const info=create('p',q.within?'Ek-9 miktar sınırı içinde; muafiyet koşullarını ayrıca kontrol edin.':'Ek-9 miktar sınırını aşıyor; bu tespit tahsilat yöntemi belirlemez.');
    info.append(' Sınır: '+q.limit+' '+q.unit+(q.adult?' · 18 yaş ve üzeri.':'')+' ');
    const link=create('a','Yolcu muafiyetleri');link.href=PASSENGERS;link.rel='noopener noreferrer';info.append(link);
    lines.append(info);
  }
  for (const row of result.rows) {
    show(row.label, trMoney(row.amount));
    const when = row.manual ? 'Hesap tarihi: ' + row.manualDate : (row.verificationOnly?'Tablo kapsamı: ':'Yürürlük: ') + row.start;
    const detail = (row.basis ? 'Matrah/ölçü: ' + row.basis + ' · ' : '') + row.rate
      + ' · ' + when + (row.checkedThrough ? ' · Pilot kapsamı sonu: ' + row.checkedThrough : '') + (row.notes ? ' · ' + row.notes : '');
    const linkedSource = row.legalSource || (!row.manual && row.source);
    const source = create(linkedSource ? 'a' : 'span', row.authority);
    if (linkedSource) {
      source.href = linkedSource;
      source.rel = 'noopener noreferrer';
    }
    const evidence = create('details', '');
    evidence.className = 'tax-evidence';
    evidence.open = true;
    const fields = create('dl', '');
    const displayDecimals = value => value.replace(/(\d)\.(?=\d)/g, '$1,');
    if (row.basis) fields.append(create('dt', 'Matrah / ölçü'), create('dd', displayDecimals(row.basis)));
    fields.append(create('dt', 'Oran / maktu'), create('dd', row.rate),
      create('dt', row.manual?'Hesap tarihi':row.verificationOnly?'Tablo kapsamı başlangıcı':'Yürürlük'),
      create('dd', (row.manual ? row.manualDate : row.start).split('-').reverse().join('.')));
    if(row.checkedThrough)fields.append(create('dt','Pilot kapsamı sonu'),create('dd',row.checkedThrough.split('-').reverse().join('.')));
    const linked = create('dd', '');
    linked.append(source);
    fields.append(create('dt', row.manual && !linkedSource ? 'Girilen kaynak' : 'Dayanak'), linked);
    evidence.append(create('summary', row.label + ' · Hesap dökümü'), fields);
    if (row.notes) evidence.append(create('p', displayDecimals(row.notes)));
    lines.append(evidence);
    summary.push(detail, linkedSource ? row.authority + ': ' + linkedSource : 'Girilen kaynak: ' + row.authority);
  }
  byId('total-state').textContent = result.totals ? result.totals.label+' · Resmî tahakkuk değildir.'
    : 'Toplam ithalat vergisi ve gümrüklenmiş değer hesaplanmadı.';
  if(result.totals){
    show('Vergi toplamı (koşullu)',trMoney(result.totals.tax));
    show('Gümrüklenmiş değer (koşullu)',trMoney(result.totals.customsValueWithTax));
  }
  summary.push(byId('total-state').textContent, ...result.unresolved);
  report = summary.join('\n');
  byId('result').hidden = false;
}
form.addEventListener('submit', event => {
  event.preventDefault();
  adjust();
  try {
    const input = Object.fromEntries(new FormData(form));
    render(input, calculate(input));
  } catch (err) {
    byId('message').textContent = err.message;
    byId('message').hidden = false;
  }
});
byId('copy').addEventListener('click', async () => {
  if (!report) return;
  try {
    await navigator.clipboard.writeText(report);
    byId('copy-status').textContent = 'Sonuç kopyalandı.';
  } catch {
    const field = document.createElement('textarea');
    field.value = report;
    field.rows = 8;
    field.readOnly = true;
    byId('copy-status').replaceChildren(create('span', 'Sonucu seçip elle kopyalayabilirsiniz.'), field);
    field.select();
  }
});
byId('print').addEventListener('click', () => window.print());

