import { CUSTOMS_RATES, EXCISE_RATES, LAST_CHECKED, OTHER_COUNTRIES } from './data/rates.js';
import { add, decimal as d, divideBy, fixed, max, mul } from './modules/decimal.js';

export const profiles = Object.freeze({
  sigara: ['Tütün içeren sigara', 'adet'],
  bira: ['Malttan üretilen bira', 'şişe/kutu'],
  viski: ['Viski', 'şişe'], raki: ['Rakı', 'şişe'], votka: ['Votka', 'şişe'],
  cin: ['Cin', 'şişe'], rom: ['Rom', 'şişe'], tekila: ['Tekila', 'şişe'],
  konyak: ['Konyak', 'şişe'], brendi: ['Brendi', 'şişe'], likor: ['Likör', 'şişe'],
  sarap: ['Şarap', 'şişe'], kopuklu: ['Köpüklü şarap', 'şişe'],
  fermente: ['Diğer fermente içki', 'şişe'], damitilmis: ['Diğer damıtılmış içki', 'şişe'],
  puro: ['Puro', 'gram'], sigarillo: ['Sigarillo', 'gram'], nargile: ['Nargile tütünü', 'gram'],
  sarmalik: ['Sarmalık tütün', 'gram'], pipo: ['Pipo tütünü', 'gram'],
  enfiye: ['Enfiye', 'gram'], cigneme: ['Çiğneme tütünü', 'gram'],
  makaron: ['Makaron', 'adet'], kagit: ['Yaprak sigara kâğıdı', 'adet'],
  digerTutun: ['Diğer tütün mamulü', 'gram'],
});

export function validDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '')) return false;
  const parsed = new Date(date + 'T00:00:00Z');
  return Number.isFinite(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === date;
}
const inEffect = (rule, date) => date >= rule.start && (!rule.end || date <= rule.end);
export function getExciseRate(profile, date) {
  if (!validDate(date) || date > LAST_CHECKED) return null;
  const matches = EXCISE_RATES.filter(rule => rule.profile === profile && inEffect(rule, date));
  return matches.length === 1 ? matches[0] : null;
}
export function getCustomsRate(kind, gtip, date, rules = CUSTOMS_RATES) {
  if (!['GV','İGV'].includes(kind) || !gtip || !validDate(date) || date > LAST_CHECKED) return null;
  const matches = rules.filter(r => r.kind === kind && r.gtip === gtip &&
    r.column === OTHER_COUNTRIES && r.source && inEffect(r, date));
  // No preferential column, ambiguous data, or implicit 0%.
  return matches.length === 1 ? matches[0] : null;
}
export function calculate(input, customsRules = CUSTOMS_RATES) {
  const { profile, date, currency = 'TL' } = input;
  if (!Object.hasOwn(profiles, profile)) throw new Error('Eşya türünü seçin.');
  if (!validDate(date)) throw new Error('Geçerli bir vergiye esas tarih girin.');
  if (!['TL', 'USD', 'EUR', 'GBP'].includes(currency)) throw new Error('Para birimini kontrol edin.');
  const unit = profiles[profile][1];
  const quantity = d(input.quantity, 'Miktar', {positive:true, integer:unit !== 'gram'});
  let customsValue;
  if (input.valueMode === 'fob') {
    const rate = currency === 'TL' ? d('1') : d(input.fx, 'Döviz kuru', {positive:true});
    if (currency !== 'TL' && (!validDate(input.fxDate) || !input.fxSource?.trim()))
      throw new Error('Manuel kur için kaynak ve tarih girin.');
    customsValue = add(add(mul(d(input.value, 'FOB kıymeti', {positive:true}), rate),
      d(input.freight, 'Navlun')), d(input.insurance, 'Sigorta'));
    customsValue = add(customsValue, d(input.adjustments, 'Kıymete eklenecek diğer unsurlar'));
  } else {
    customsValue = d(input.value, 'Gümrük kıymeti (TL)', {positive:true});
  }
  const rows = [];
  const unresolved = [];
  let litres, pure, degrees;
  if (unit.startsWith('şişe')) {
    const ml = d(input.ml, 'Kap hacmi', {positive:true});
    degrees = d(input.abv, 'Alkol derecesi', {positive:true});
    if (degrees[0] > 100n * degrees[1]) throw new Error('Alkol derecesi %100’ü aşamaz.');
    litres = divideBy(mul(quantity, ml), 1000);
    pure = divideBy(mul(litres, degrees), 100);
  }
  const rule = getExciseRate(profile, date);
  for (const kind of ['GV', 'İGV']) {
    const tariff = getCustomsRate(kind, rule?.gtip, date, customsRules);
    const manualKey = kind === 'GV' ? 'manualGv' : 'manualIgv';
    const manualText = String(input[manualKey] ?? '').trim();
    if (tariff) {
      rows.push({label:kind, amount:fixed(divideBy(mul(customsValue, d(tariff.percent)), 100)),
        basis:fixed(customsValue), rate:'%' + tariff.percent, ...sourceInfo(tariff)});
    } else if (manualText) {
      const manualRate = d(manualText, kind + ' manuel oranı');
      const note = String(input[kind === 'GV' ? 'manualGvSource' : 'manualIgvSource'] ?? '').trim().slice(0,200);
      rows.push({label:kind + ' (manuel)', amount:fixed(divideBy(mul(customsValue, manualRate), 100)),
        basis:fixed(customsValue), rate:'%' + manualText.replace('.',','),
        authority:note || 'Kaynak belirtilmedi', source:null,
        manual:true, manualDate:date, notes:'Kullanıcı girişi. Resmî oran ve yürürlük doğrulanmadı.'});
    } else {
      unresolved.push(kind + ': “Diğer Ülkeler” için doğrulanmış oran veya manuel giriş yok.');
    }
  }
  if (!rule) unresolved.push('ÖTV: Bu eşya veya tarih için doğrulanmış tarife kaydı bulunamadı.');
  else if (profile === 'sigara') {
    const retail = d(input.retail, 'Toplam perakende satış fiyatı', {positive:true});
    const minimum = mul(quantity, d(rule.minimum));
    const proportional = divideBy(mul(retail, d(rule.percent)), 100);
    const specific = mul(divideBy(quantity, rule.packageSize), d(rule.specific));
    rows.push({label:'ÖTV (pilot)', amount:fixed(add(max(minimum, proportional), specific)),
      basis:fixed(retail) + ' TL toplam PSF', rate:rateLabel(rule),
      notes:'Nispi: ' + fixed(proportional) + ' TL · Asgari: ' + fixed(minimum) + ' TL · Maktu: ' + fixed(specific) + ' TL',
      ...sourceInfo(rule)});
  } else if (profile === 'bira') {
    const minimum = mul(mul(litres, degrees), d(rule.minimum));
    if (!input.exciseBase?.trim()) {
      rows.push({label:'ÖTV alt sınırı (nihai tutar değil)', amount:fixed(minimum),
        basis:fixed(litres,4) + ' L × ' + fixed(degrees,4) + ' derece', rate:rateLabel(rule), ...sourceInfo(rule)});
      unresolved.push('Bira nihai ÖTV’si: Nispi karşılaştırma için ÖTV hariç yasal ithalat KDV matrahı gerekli.');
    } else {
      const basis = d(input.exciseBase, 'ÖTV hariç yasal ithalat KDV matrahı', {positive:true});
      if (basis[0] * customsValue[1] < customsValue[0] * basis[1])
        throw new Error('Bu pilotta girilen matrah gümrük kıymetinden küçük olamaz.');
      const proportional = divideBy(mul(basis, d(rule.percent)), 100);
      rows.push({label:'ÖTV (beyan edilen matrahla koşullu)', amount:fixed(max(minimum, proportional)),
        basis:fixed(basis) + ' TL (kullanıcı girişi)', rate:rateLabel(rule),
        notes:'Nispi: ' + fixed(proportional) + ' TL · Asgari: ' + fixed(minimum) + ' TL', ...sourceInfo(rule)});
    }
  }
  unresolved.push('KDV, KKDF, fon ve diğer yükümlülüklerin işlem kapsamı/matrahı bu pilotta doğrulanmıyor.');
  return { customsValue:fixed(customsValue), litres:litres ? fixed(litres,4) : null,
    pure:pure ? fixed(pure,4) : null, rows, unresolved, originColumn:OTHER_COUNTRIES,
    pilotGtip:rule?.gtip ?? null, totals:null };
}

const sourceInfo = rule => ({ start:rule.start, authority:rule.authority, source:rule.source });
const rateLabel = rule => ['%' + rule.percent, rule.minimum.replace('.', ',') + ' ' + rule.unit,
  rule.specific ? rule.specific.replace('.', ',') + ' ' + rule.specificUnit : null].filter(Boolean).join(' · ');
