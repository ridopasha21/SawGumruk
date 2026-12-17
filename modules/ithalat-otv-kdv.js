import { IV_SOURCE, VAT_SOURCE, IV_ROWS, VAT_ROWS, EXCISE_LAW, EXCISE_IMPORT_WINDOW as window } from '../data/ithalat-otv-kdv.js';

import { CODES } from '../data/ithalat-otv-kdv-kodlari.js';

let knownCodes;
const pick = (rows, digits) => rows.find(([prefixes,,,except=[]]) => !except.includes(digits) && prefixes.split(' ').some(p => digits.startsWith(p)));
const digitsOf = code => String(code ?? '').replaceAll('.','');
const verified = date => date >= window.start && date <= window.checkedThrough;
export function reviewedImportRate(kind, code, date){
  const digits = digitsOf(code);
  if (!/^\d{12}$/.test(digits) || !verified(date) || !(knownCodes??=new Set(CODES.split(' '))).has(digits)) return null;
  const row = pick(kind === 'ÖTV' ? IV_ROWS : VAT_ROWS, digits);
  if (!row) return null;
  const [,percent,scope] = row, isExcise = kind === 'ÖTV';
  return {kind,gtip:code,method:'nispi',percent,source:isExcise?IV_SOURCE:VAT_SOURCE,
    authority:(isExcise?'4760 sayılı Kanun · IV sayılı Liste · ':'2007/13033 sayılı Karar · ')+scope,...window};
}
export function exciseGuidance(code,date) {
  const d=digitsOf(code);
  if (!/^\d{12}$/.test(d) || !verified(date)) return null;
  const iv={source:IV_SOURCE,authority:'GİB · ÖTV IV sayılı Liste'};
  if(d.startsWith('3307')) return {...iv, choices:[
    {percent:'6.7',label:'Tıraş köpüğü ve tıraş kremi'},
    {percent:'20',label:'33.07 kapsamındaki diğer müstahzarlar'},
  ], message:'GTİP tek başına yeterli değil. Eşyanın gerçek niteliğine göre seç.'};
  if(d.startsWith('4103900000')) return {...iv,message:'%20 yalnız listede adı geçen deve ham derileri için uygulanır. Türü ve listedeki tam kodu doğrula.'};
  if(d.startsWith('8507')) return {...iv,message:'%3 yalnız elektrik motorlu taşıt aracının motorunu çalıştırmaya mahsus akümülatörler için. Kullanım amacını doğrula.'};
  if(d.startsWith('851713'))return {...iv,source:'https://www.resmigazete.gov.tr/eskiler/2025/10/20251024-5.pdf',
    message:'Cep telefonu için ÖTV matrah dilimleri: 4.500 TL’ye kadar %25, 4.500 TL üzeri ve 9.000 TL’ye kadar %40, 9.000 TL üzeri %50. Kanuni listedeki eski kodla eşleşmeyi, cihaz türünü ve gerekiyorsa asgari tutarı kontrol et; bu bilgi akıllı saate otomatik uygulanmaz.'};
  if(d.startsWith('27'))return {source:EXCISE_LAW,authority:'GİB · ÖTV I sayılı Liste ve kararlar',
    message:'Maktu tutar GTİP, ürün türü, ölçü birimi ve yürürlük tarihine bağlı. Yüzde yerine doğrulanan TL/birim tutarını kullan.'};
  if(d.startsWith('87'))return {source:'https://gib.gov.tr/mevzuat/kanun/437/madde/8016',authority:'GİB · ÖTV Kanunu m.12',
    message:'Taşıtlarda matrah dilimi, motor türü/gücü ve asgari maktu sınır etkili olabilir. Basit bir yüzdeyle hesaplanmaz; doğrulanmış nihai tutarı gir.'};
  if(/^(22|24)/.test(d))return {source:'https://gib.gov.tr/mevzuat/kanun/437/madde/8010',authority:'GİB · ÖTV Kanunu m.11 ve III sayılı Liste',
    message:'Alkol ve tütünde nispi, asgari maktu ve maktu tutarlar ayrı değerlendirilir. Birim ve matrah ürün türüne göre değişir; özel hesabı kullan veya doğrulanmış nihai tutarı gir.'};
  return null;
}

// Exclude families where a single automatic percentage × generic base can
// silently omit a specific amount, a floor, or a tariff condition.
export const requiresSpecialExcise = code => /^(22|24|27|87|851713|851712000011)/.test(digitsOf(code));
