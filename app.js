import { syncBandrol } from './modules/bandrol-controls.js';
import { calculate, getExciseRate, getCustomsRate, profiles, validDate } from './hesaplama.js';

const byId = id => document.getElementById(id);
const form = byId('form'), element = byId('profile'), date = byId('date');
let report = '';
let manualContext = '';
const create = (tag, text) => Object.assign(document.createElement(tag), {textContent:text});
const trMoney = value => {
  const [integer, decimal] = value.split('.');
  return integer.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + decimal + ' TL';
};
for (const [id, [label]] of Object.entries(profiles)) element.add(new Option(label, id));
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
  const context = element.value + ':' + date.value;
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
  const gtip = getExciseRate(element.value, date.value)?.gtip;
  const missingGv = validDate(date.value) && !getCustomsRate('GV', gtip, date.value);
  const missingIgv = validDate(date.value) && !getCustomsRate('İGV', gtip, date.value);
  byId('manual-duties').hidden = !missingGv && !missingIgv;
  const excise=getExciseRate(element.value,date.value);
  const calculated=excise&&(element.value==='sigara'||(element.value==='bira'&&byId('excise-base').value.trim()));
  displayGroup('finish-otv',!calculated);
  syncBandrol(form);

  displayGroup('manual-gv-fields', missingGv);
  displayGroup('manual-igv-fields', missingIgv);
  byId('quantity-label').textContent = 'Toplam miktar (' + unit + ')';
  byId('quantity').step = unit === 'gram' ? 'any' : '1';
  byId('quantity').min = unit === 'gram' ? '0.001' : '1';
  byId('value-label').textContent = fob ? 'Toplam FOB kıymeti' : 'Toplam gümrük kıymeti (TL)';
  displayGroup('fob-fields', fob, true);
  displayGroup('fx-fields', fob && byId('currency').value !== 'TL', true);
  displayGroup('alcohol-fields', unit.startsWith('şişe'), true);
  displayGroup('retail-fields', element.value === 'sigara' && Boolean(tobacco), true);
  displayGroup('beer-extra', element.value === 'bira' && Boolean(getExciseRate('bira', date.value)));
  byId('result').hidden = true;
  byId('message').hidden = true;
  byId('copy-status').textContent = '';
  report = '';
}
element.addEventListener('change', () => {
  for (const id of ['quantity', 'ml', 'abv', 'retail', 'excise-base']) byId(id).value = '';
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
  for (const row of result.rows) {
    show(row.label, trMoney(row.amount));
    const when = row.manual ? 'Hesap tarihi: ' + row.manualDate : (row.verificationOnly?'Kaynak kontrolü: ':'Yürürlük: ') + row.start;
    const detail = (row.basis ? 'Matrah/ölçü: ' + row.basis + ' · ' : '') + row.rate
      + ' · ' + when + (row.notes ? ' · ' + row.notes : '');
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
      create('dt', row.manual?'Hesap tarihi':row.verificationOnly?'Kaynak kontrolü':'Yürürlük'),
      create('dd', (row.manual ? row.manualDate : row.start).split('-').reverse().join('.')));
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
