import { exciseAmounts, amountNotes } from './modules/excise.js';
import { CUSTOMS_RATES, EXCISE_RATES, OTHER_COUNTRIES, AIRWRAP_RULE, AIRWRAP_VAT } from './data/rates.js';
import { TEA_ROWS, teaLevy, confirmedExcise, passengerInfo, specialQuantity } from './modules/special.js';
import { add, decimal as d, divideBy, fixed, max, mul } from './modules/decimal.js';
import { reviewedImportRate, requiresSpecialExcise } from './modules/ithalat-otv-kdv.js';
import { tabloOrani } from './modules/gumruk-tablosu.js';

export const profiles = Object.freeze({
  sigara: ['Tütün içeren sigara', 'adet'],
  cay: ['Kuru çay (09.02)', 'kg'],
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
const inEffect = (rule, date) => date >= rule.start && (!rule.end || date <= rule.end) &&
  (!rule.checkedThrough || date <= rule.checkedThrough);
export function getExciseRate(profile, date) {
  if (!validDate(date)) return null;
  const matches = EXCISE_RATES.filter(rule => rule.profile === profile && inEffect(rule, date));
  return matches.length === 1 ? matches[0] : null;
}
export function getCustomsRate(kind, gtip, date, rules = CUSTOMS_RATES) {
  if (!['GV','İGV'].includes(kind) || !gtip || !validDate(date)) return null;
  const matches = rules.filter(r => r.kind === kind && r.gtip === gtip &&
    r.column === OTHER_COUNTRIES && r.source && inEffect(r, date));
  // No preferential column, ambiguous data, or implicit 0%.
  if (matches.length === 1) return matches[0];
  // Elle doğrulanmış kayıt yoksa resmî konsolide tablo (yalnız varsayılan kayıtlarla; testlerin özel kuralları tabloyu kullanmaz).
  return rules === CUSTOMS_RATES && matches.length === 0 ? tabloOrani(kind, gtip, date) : null;
}
export function calculate(input, customsRules = CUSTOMS_RATES) {
  const { profile, date, currency = 'TL' } = input;
  if (!Object.hasOwn(profiles, profile)) throw new Error('Eşya türünü seçin.');
  if (!validDate(date)) throw new Error('Geçerli bir vergiye esas tarih girin.');
  if (!['TL', 'USD', 'EUR', 'GBP'].includes(currency)) throw new Error('Para birimini kontrol edin.');
  const unit = profiles[profile][1];
  const quantity = specialQuantity(input,profile,unit);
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
  let litres, pure, degrees, exciseFloor=null;
  if (unit.startsWith('şişe')) {
    const ml = d(input.ml, 'Kap hacmi', {positive:true});
    degrees = d(input.abv, 'Alkol derecesi', {positive:true});
    if (degrees[0] > 100n * degrees[1]) throw new Error('Alkol derecesi %100’ü aşamaz.');
    litres = divideBy(mul(quantity, ml), 1000);
    pure = divideBy(mul(litres, degrees), 100);
  }
  const rule = getExciseRate(profile, date);
  const enteredGtip=normalizeTariff(profile==='cay'?input.teaGtip:input.specialGtip);
  if(profile==='cay'&&enteredGtip&&!TEA_ROWS.some(r=>r.gtip===enteredGtip))throw new Error('Kuru çay için doğrulanmış 09.02 alt satırını seçin.');
  if(rule&&enteredGtip&&!enteredGtip.startsWith(rule.gtip))throw new Error('Girilen GTİP, doğrulanmış eşya grubuyla uyuşmuyor.');
  const duties = customsLines(input, enteredGtip||rule?.gtip, date, customsValue, customsRules);
  rows.push(...duties.rows);
  unresolved.push(...duties.unresolved);
  if (!rule) {
    const manual=confirmedExcise(input,{profile,quantity,litres,pure,degrees,customsValue,gtip:enteredGtip});
    if(manual)rows.push(manual);
    else {
      const expired=latestCoverage(EXCISE_RATES.filter(r=>r.profile===profile),date);
      unresolved.push(expired ? 'ÖTV: Pilot kapsamı '+expired+' tarihinde bitiyor. Bu işlem tarihinin tutarını kaynaktan doğrulayarak girin.'
        : 'ÖTV: Bu eşya veya tarih için doğrulanmış tarife kaydı bulunamadı.');
    }
  }
  else if (profile === 'sigara') {
    const retail = d(input.retail, 'Toplam perakende satış fiyatı', {positive:true});
    const amounts = exciseAmounts({base:retail,percent:rule.percent,units:quantity,minimum:rule.minimum,
      packages:divideBy(quantity,rule.packageSize),specific:rule.specific});
    rows.push({key:'ÖTV',label:'ÖTV (pilot)', amount:fixed(amounts.total),
      basis:fixed(retail) + ' TL toplam PSF', rate:rateLabel(rule), notes:amountNotes(amounts),
      ...sourceInfo(rule)});
  } else if (profile === 'bira') {
    const minimum = mul(mul(litres, degrees), d(rule.minimum));
    exciseFloor = minimum;
    if (!input.exciseBase?.trim()) {
      rows.push({label:'ÖTV alt sınırı (nihai tutar değil)', amount:fixed(minimum),
        basis:fixed(litres,4) + ' L × ' + fixed(degrees,4) + ' derece', rate:rateLabel(rule), ...sourceInfo(rule)});
      unresolved.push('Bira nihai ÖTV’si: Nispi karşılaştırma için ÖTV hariç yasal ithalat KDV matrahı gerekli.');
    } else {
      const basis = d(input.exciseBase, 'ÖTV hariç yasal ithalat KDV matrahı', {positive:true});
      if (basis[0] * customsValue[1] < customsValue[0] * basis[1])
        throw new Error('Bu pilotta girilen matrah gümrük kıymetinden küçük olamaz.');
      const amounts=exciseAmounts({base:basis,percent:rule.percent,units:mul(litres,degrees),minimum:rule.minimum});
      rows.push({key:'ÖTV',label:'ÖTV (beyan edilen matrahla koşullu)', amount:fixed(amounts.total),
        basis:fixed(basis) + ' TL (kullanıcı girişi)', rate:rateLabel(rule),
        notes:amountNotes(amounts), ...sourceInfo(rule)});
    }
  }
  let taxInput=input;
  if(profile==='cay'){
    const levy=teaLevy(input,quantity);
    if(levy){
      if(input.otherEmy?.trim()||input.otherTaxAmount?.trim())throw new Error('Otomatik çay EMY’si açıkken EMY veya tek toplamı tekrar girmeyin.');
      rows.push({label:'Çay EMY (diğer yükümlülüklere dahil)',...levy});
      taxInput={...input,otherEmy:levy.amount};
    } else if(!input.otherEmy?.trim()&&!input.otherTaxAmount?.trim()){
      unresolved.push('Çay EMY: GTİP, hesap tarihi ve USD/TL kuru doğrulanmadı. Geçerli tutarı ayrıca girin.');
      taxInput={...input,completeTaxes:''};
    }
  }
  const totals = finishTaxes(taxInput, customsValue, rows, unresolved, exciseFloor, date,{nispi:false});
  return { customsValue:fixed(customsValue), litres:litres ? fixed(litres,4) : null,
    pure:pure ? fixed(pure,4) : null, rows, unresolved, originColumn:OTHER_COUNTRIES,
    passenger:passengerInfo(profile,{quantity,litres,degrees}), count:fixed(quantity,unit==='kg'||unit==='gram'?3:0),
    pilotGtip:enteredGtip||rule?.gtip||null, totals };
}

const sourceInfo = rule => ({ start:rule.start, checkedThrough:rule.checkedThrough, authority:rule.authority, source:rule.source, verificationOnly:rule.verificationOnly===true });
const rateLabel = rule => ['%' + rule.percent, rule.minimum.replace('.', ',') + ' ' + rule.unit,
  rule.specific ? rule.specific.replace('.', ',') + ' ' + rule.specificUnit : null].filter(Boolean).join(' · ');

function latestCoverage(rules,date) {
  const last = rules.map(r=>r.checkedThrough).filter(Boolean).sort().at(-1);
  return last && last < date ? last : null;
}

function customsLines(input, gtip, date, customsValue, customsRules) {
  const rows = [], unresolved = [];
  for (const kind of ['GV', 'İGV']) {
    const tariff = getCustomsRate(kind, gtip, date, customsRules);
    const manualKey = kind === 'GV' ? 'manualGv' : 'manualIgv';
    const manualText = String(input[manualKey] ?? '').trim();
    if (tariff) {
      rows.push({key:kind,label:kind, amount:fixed(divideBy(mul(customsValue, d(tariff.percent)), 100)),
        basis:fixed(customsValue), rate:'%' + tariff.percent, ...sourceInfo(tariff),
        notes:tariff.notApplicable?'3351 eklerinde yer almadığı için İGV uygulanmaz.':
          tariff.verificationOnly?(kind==='İGV'?'D.Ü. tablo oranıyla ön hesap. Tercihli menşe, muafiyet ve İGV tavanı ayrıca kontrol edilmeli.':'D.Ü. tablo oranıyla ön hesap. Tercihli işlem veya muafiyet ayrıca kontrol edilmeli.')+
          (tariff.footnotes?.length?' Dipnot: '+tariff.footnotes.map(f=>'('+f.no+') '+f.metin).join(' '):''):undefined});
    } else if (manualText) {
      const manualRate = d(manualText, kind + ' manuel oranı');
      const note = String(input[kind === 'GV' ? 'manualGvSource' : 'manualIgvSource'] ?? '').trim().slice(0,200);
      rows.push({key:kind,label:kind + ' (manuel)', amount:fixed(divideBy(mul(customsValue, manualRate), 100)),
        basis:fixed(customsValue), rate:'%' + manualText.replace('.',','),
        authority:note || 'Kaynak belirtilmedi', source:null,
        manual:true, manualDate:date, notes:'Kullanıcı girişi. Resmî oran ve yürürlük doğrulanmadı.'});
    } else {
      const expired=latestCoverage(customsRules.filter(r=>r.kind===kind&&r.gtip===gtip&&r.column===OTHER_COUNTRIES),date);
      unresolved.push(expired ? kind+': “Diğer Ülkeler” tablosu '+expired+' tarihine kadar kontrol edildi. Bu tarih için oranı kaynaktan doğrulayıp manuel girin.'
        : kind+': “Diğer Ülkeler” için doğrulanmış oran veya manuel giriş yok.');
    }
  }
  return { rows, unresolved };
}

export function normalizeTariff(input) {
  const original = String(input ?? '').trim();
  const digits = original.replace(/\./g,'');
  if(original && !/^(?:\d{6}|\d{8}|\d{10}|\d{12})$/.test(digits))
    throw new Error('GTİP alanı boş veya 6, 8, 10, 12 haneli olabilir.');
  return digits ? digits.slice(0,4)+'.'+digits.slice(4).match(/.{2}/g).join('.') : null;
}

export function getNispiExcise(gtip,date){
  if(validDate(date)){
    const reviewed=reviewedImportRate('ÖTV',gtip,date);
    if(reviewed)return reviewed;
  }
  return validDate(date)&&/^8516\.32\.00\.00\.(11|12|19)$/.test(gtip??'')&&inEffect(AIRWRAP_RULE,date)?AIRWRAP_RULE:null;
}
export function getStandardVat(gtip,date){
  if(!validDate(date))return null;
  const reviewed=reviewedImportRate('KDV',gtip,date);
  if(reviewed)return reviewed;
  return /^8516\.32\.00\.00\.(11|12|19)$/.test(gtip??'')&&inEffect(AIRWRAP_RULE,date)?AIRWRAP_VAT:null;
}
export function calculateCustomsOnly(input, customsRules = CUSTOMS_RATES) {
  const { date } = input;
  if (!validDate(date)) throw new Error('Geçerli bir vergiye esas tarih girin.');
  const tariffKey = normalizeTariff(input.gtip);
  const value = d(input.value, 'Gümrük kıymeti', {positive:true});
  const {rows,unresolved}=customsLines(input, tariffKey, date, value, customsRules);
  const sourced=[];
  const prepared={...input};
  for(const [key,prefix,official] of [['ÖTV','manualOtv',getNispiExcise(tariffKey,date)],['KDV','manualKdv',getStandardVat(tariffKey,date)]]){
    if(!official||input.autoTaxBase!=='yes'||['Rate','Amount','Base'].some(f=>hasValue(input[prefix+f])))continue;
    prepared[prefix+'Rate']=official.percent;
    sourced.push([key,official]);
  }
  const totals=finishTaxes(prepared,value,rows,unresolved,null,date,{nispi:!requiresSpecialExcise(tariffKey)});
  for(const [key,official] of sourced){
    const line=rows.find(r=>r.key===key);
    if(line)Object.assign(line,sourceInfo(official),{label:key+' (tarifeden, nispi)',manual:false});
  }
  return { customsValue:fixed(value), tariff:tariffKey, rows, unresolved, totals };
}


const hasValue=value=>String(value??'').trim()!=='';
function manualTax(input,key,prefix,date,floor=null){
  const [amount,base,rate]=[input[prefix+'Amount'],input[prefix+'Base'],input[prefix+'Rate']];
  const direct=hasValue(amount), byRate=hasValue(base)||hasValue(rate);
  if(!direct&&!byRate)return null;
  if(direct&&byRate)throw new Error(key+': TL tutarı veya oran + matrah seçeneklerinden yalnız birini girin.');
  if(byRate&&(!hasValue(base)||!hasValue(rate)))throw new Error(key+': Oran ve matrahı birlikte girin.');
  const value=direct?d(amount,key+' tutarı'):divideBy(mul(d(base,key+' matrahı'),d(rate,key+' oranı')),100);
  if(floor && fixed(max(floor,value))!==fixed(value))throw new Error(key+': Manuel tutar doğrulanmış asgari tutardan düşük olamaz.');
  return {key,label:key+' (manuel)',amount:fixed(value),basis:byRate?fixed(d(base,key+' matrahı'))+' TL':null,
    rate:byRate?'%'+String(rate).trim().replace('.',','):'Doğrudan tutar',
    manual:true,manualDate:date,authority:'Kullanıcı girişi',source:null,
    notes:'Uygulanabilirlik, tutar ve yasal matrah resmen doğrulanmadı.'};
}
export const VAT_IMPORT_LAW = 'https://www.gib.gov.tr/mevzuat/kanun/436';
export const EXCISE_BASE_LAW = 'https://gib.gov.tr/mevzuat/kanun/437/madde/8010';
export const BANDROL_LAW = 'https://www.trt.net.tr/bandrol/mevzuat/3093-sayili-turkiye-radyo-televizyon-kurumu-gelirleri-kanunu';
export const BANDROL_ORDER = 'https://ticaret.gov.tr/data/5d483f6c13b8762b40ceaeec/b236eb641bd35273c091b4e13e04bba7.pdf';

export function commercialBandrol(input, date) {
  const mode=input.bandrolMode;
  if(mode==='none') {
    if(hasValue(input.bandrolRate))throw new Error('Bandrol uygulanmıyor seçildiyse bandrol oranı girilmemeli.');
    return {key:'Bandrol',label:'TRT bandrolü (uygulanmıyor)',amount:'0.00',rate:'Kullanıcının kapsam seçimi',
      manual:true,manualDate:date,authority:'3093 sayılı Kanun m.4/a',legalSource:BANDROL_LAW,
      notes:'Bandrol uygulanmadığı kullanıcı tarafından belirtildi.'};
  }
  if(mode!=='rated') return null;
  const basis=d(input.bandrolBase,'ÖTV ve bandrol hariç KDV başlangıç matrahı');
  const rate=d(input.bandrolRate,'Ticari TRT bandrol oranı');
  if(rate[0]>100n*rate[1])throw new Error('Bandrol oranı %100’ü aşamaz.');
  return {key:'Bandrol',label:'TRT bandrolü (ticari)',amount:fixed(divideBy(mul(basis,rate),100)),
    basis:fixed(basis)+' TL (ÖTV ve bandrol hariç)',rate:'%'+String(input.bandrolRate).trim().replace('.',','),
    manual:true,manualDate:date,authority:'3093 m.4/a ve Genelge 2015/13',legalSource:BANDROL_ORDER,
    notes:'Matrah ve oran kullanıcı girdisidir. Yolcu eşyası, özel matrah veya tarife uygunluğu doğrulanmaz.'};
}

function standardInput(input,key,prefix,rows,bandrol) {
  const opt=key==='ÖTV'?'standardOtv':'standardKdv';
  if(input[opt]!=='yes')return input;
  if(hasValue(input[prefix+'Amount'])||hasValue(input[prefix+'Base']))
    throw new Error(key+': Standart zincir seçildiyse yalnız oran girin.');
  if(!bandrol)throw new Error(key+': Önce TRT bandrol işlemini belirtin.');
  // Calculate with displayed, cent-rounded charge amounts, not a recursively tax-inclusive base.
  const base=d(input.bandrolBase,'ÖTV ve bandrol hariç KDV başlangıç matrahı');
  let next=add(base,d(bandrol.amount));
  if(key==='KDV'){
    const otv=rows.find(r=>r.key==='ÖTV');
    if(!otv)throw new Error('KDV zinciri için önce uygulanacak ÖTV tutarını belirleyin. Uygulanmıyorsa açıkça 0 girin.');
    next=add(next,d(otv.amount));
  }
  return {...input,[prefix+'Base']:fixed(next)};
}

function recordOtherTaxes(input,date,rows,unresolved) {
  const kinds=[['otherKkdf','KKDF'],['otherFund','Fon'],['otherEmy','Ek mali yükümlülük'],['otherRemaining','Kalan mali yükümlülükler']];
  const parts=kinds.filter(([id])=>hasValue(input[id]));
  if(parts.length&&hasValue(input.otherTaxAmount))throw new Error('Diğer vergilerde ya tek toplamı ya da kalemleri kullanın.');
  if(!parts.length&&!hasValue(input.otherTaxAmount)){
    unresolved.push('Diğer vergiler: Toplam veya ayrı kalem tutarları girilmedi. Uygulanmıyorsa açıkça 0 girin.');
    return;
  }
  const breakdown=parts.map(([id,label])=>[label,d(input[id],label)]);
  const amount=parts.length ? breakdown.map(([,amount])=>amount).reduce(add,d('0')) : d(input.otherTaxAmount,'Diğer vergiler');
  rows.push({key:'Diğer',label:'Diğer vergiler ve yükümlülükler (manuel)',amount:fixed(amount),
    rate:parts.length?'Kalemlerin toplamı':'Doğrudan tutar',manual:true,manualDate:date,authority:'Kullanıcı girişi',source:null,
    notes:parts.length ? breakdown.map(([label,value])=>label+': '+fixed(value)+' TL').join(' · '):
      'Bandrol, GV, İGV, ÖTV veya KDV bu tutara ikinci kez eklenmez.'});
}

function finishTaxes(input,customsValue,rows,unresolved,floor,date,{nispi}){
  const autoBase=input.autoTaxBase==='yes';
  if(autoBase) {
    // Do not infer zero from a missing or inapplicable-but-unconfirmed tax line.
    recordOtherTaxes(input,date,rows,unresolved);
    const explicitTax=prefix=>hasValue(input[prefix+'Amount'])||hasValue(input[prefix+'Base']);
    const standardOtv=input.standardOtv==='yes'||(hasValue(input.manualOtvRate)&&!explicitTax('manualOtv'));
    const standardKdv=input.standardKdv==='yes'||(hasValue(input.manualKdvRate)&&!explicitTax('manualKdv'));
    if((input.bandrolMode==='rated'||standardOtv||standardKdv)&&!['none','rated'].includes(input.bandrolMode))
      throw new Error('Otomatik matrah için TRT bandrolünün uygulanıp uygulanmadığını belirtin.');
    const needsBase=input.bandrolMode==='rated'||standardOtv||standardKdv;
    if(needsBase) {
      if(standardOtv&&!nispi&&!rows.some(r=>r.key==='ÖTV'))
        throw new Error('Bu eşya için ÖTV’yi özel hesap veya doğrulanmış tutar/matrahla belirleyin. Standart otomatik matrah yalnız KDV ve ticari bandrol için kullanılabilir.');
      const components=['GV','İGV','Diğer'].map(key=>rows.find(r=>r.key===key));
      if(components.some(r=>!r))throw new Error('Otomatik matrah için GV, İGV ve diğer yükümlülükleri belirtin. Uygulanmayan kalemi 0 girin.');
      const base=components.reduce((v,r)=>add(v,d(r.amount)),d(fixed(customsValue)));
      const extras=hasValue(input.taxBaseExtras)?d(input.taxBaseExtras,'Matraha giren ilave giderler'):d('0');
      input={...input,bandrolBase:fixed(add(base,extras)),standardOtv:standardOtv?'yes':'',standardKdv:standardKdv?'yes':''};
    }
  }
  const bandrol=commercialBandrol(input,date);
  if(bandrol){
    if(autoBase&&input.bandrolMode==='rated')bandrol.notes='Otomatik matrah: kıymet + GV + İGV + girilen diğer matrah unsurları. ÖTV ve bandrol bu başlangıca dahil değildir.';
    rows.push(bandrol);
  }
  else unresolved.push('TRT bandrolü: Ticari bandrol kapsamı veya tutarı henüz belirlenmedi.');
  for(const [key,prefix] of [['ÖTV','manualOtv'],['KDV','manualKdv']]){
    if(rows.some(row=>row.key===key))continue;
    const prepared=standardInput(input,key,prefix,rows,bandrol);
    const manual=manualTax(prepared,key,prefix,date,key==='ÖTV'?floor:null);
    if(manual){
      const chain=input[key==='ÖTV'?'standardOtv':'standardKdv']==='yes';
      if(chain)Object.assign(manual,{legalSource:key==='ÖTV'?EXCISE_BASE_LAW:VAT_IMPORT_LAW,
        authority:key==='ÖTV'?'4760 sayılı ÖTV Kanunu m.11/3':'3065 sayılı KDV Kanunu m.21',
        notes:key==='ÖTV'?'Başlangıç matrahı + bandrol. Yalnız teyit edilen standart nispi ithalat örneği.':'Başlangıç matrahı + bandrol + ÖTV. Yalnız teyit edilen standart ithalat örneği.'});
      if(key==='ÖTV'){
        const lower=rows.findIndex(row=>row.label.startsWith('ÖTV alt sınırı'));
        if(lower>=0)rows.splice(lower,1);
        for(let i=unresolved.length-1;i>=0;i--)if(unresolved[i].startsWith('ÖTV:')||unresolved[i].startsWith('Bira nihai ÖTV')) unresolved.splice(i,1);
      }
      rows.push(manual);
    } else if (!unresolved.some(note=>note.startsWith(key+':')||(key==='ÖTV'&&note.startsWith('Bira nihai ÖTV')))) {
      unresolved.push(key+': Doğrulanmış hesap veya açık manuel giriş yok.');
    }
  }
  if(!autoBase)recordOtherTaxes(input,date,rows,unresolved);
  const keys=['GV','İGV','Bandrol','ÖTV','KDV','Diğer'];
  if(input.completeTaxes!=='yes'||keys.some(key=>!rows.some(row=>row.key===key)))return null;
  const tax=keys.map(key=>d(rows.find(row=>row.key===key).amount,key)).reduce(add,d('0'));
  return {tax:fixed(tax),customsValueWithTax:fixed(add(d(fixed(customsValue),'Gümrük kıymeti'),tax)),
    label:'Verilen girdilerle koşullu toplam'};
}

