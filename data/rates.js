import { TEA_ROWS, TEA_WINDOW } from '../modules/special.js';
export const OTHER_COUNTRIES = 'Diğer Ülkeler';
// Exact reviewed rows: 3350 List II and 3351 Annex 1/2, DÜ (or column 7).
// A verification snapshot, not a claim that a rate first entered into force on this day.
const gvZip='https://ticaret.gov.tr/data/68d2951f13b876c2509a480b/rejim%202026%20%2827-08-2026%29.zip';
const igvZip='https://ticaret.gov.tr/data/63bd486013b8763b44f9da6c/%C4%B0GV.zip';
// Otomatik kullanım penceresi; hukuki başlangıç/bitiş tarihi DEĞİLDİR.
// 17.12.2026 doğrulaması (#36, kaynak/2026/KAYNAKLAR.md):
//  - 3350 konsolide ZIP (SHA-256 64d1f615…) 27.08.2026 değişikliğini içerir; Bakanlığın 2026 değişiklik
//    listesinde 27.08.2026'dan sonra karar yok → GV başlangıcı 27.08.2026.
//  - 3351 konsolide ZIP (SHA-256 ac2731d9…) 11.07.2026 (11508) değişikliğini içerir; sonrasında karar yok
//    → İGV başlangıcı 11.07.2026.
//  - Bitiş 31.12.2026: yıllık rejim sınırı. Arada çıkacak değişiklik Resmî Gazete takip görevince issue
//    olarak açılır; pencere o zaman yeniden değerlendirilir. 2027 için yeni yıl kararlarıyla yeniden doğrula.
//  - Sütun: II sayılı Liste ve 3351 Ek-1'de 7. sütun, tarım dosyası ve Ek-2'de “DÜ/D.Ü.” = Diğer Ülkeler
//    (konsolide pakette İçindekiler ve Kısaltmalar).
const gvWindow={start:'2026-08-27',checkedThrough:'2026-12-31',verifiedOn:'2026-12-17'};
const igvWindow={start:'2026-07-11',checkedThrough:'2026-12-31',verifiedOn:'2026-12-17'};
const reviewedPairs=[
  ['8516.32.00.00.11','2.7','30','85 · satır 319','Ek-1 · satır 4056'],
  ['8516.32.00.00.12','2.7','30','85 · satır 320','Ek-1 · satır 4057'],
  ['8516.32.00.00.19','2.7','30','85 · satır 321','Ek-1 · satır 4058'],
  ['9504.50.00.00.00','0','20','95 · satır 50','Ek-1 · satır 4494'],
  ['9617.00.00.00.12','6.7','20','96 · satır 89','Ek-1 · satır 4596'],
  ['2203.00.01.00.00','0','20','04–24 · satır 170','Ek-2 · satır 17'],
  ['2203.00.09.00.00','0','20','04–24 · satır 171','Ek-2 · satır 18'],
  ['2203.00.10.00.00','0','20','04–24 · satır 172','Ek-2 · satır 19'],
  // All three underlying entries shown above carry the same two rates.
  ['2203.00','0','20','04–24 · satır 170–172 (üç alt satır)','Ek-2 · satır 17–19 (üç alt satır)'],
];
export const CUSTOMS_RATES=Object.freeze([...reviewedPairs.flatMap(([gtip,gv,igv,gvRow,igvRow])=>[
  ['GV',gv,gvZip,gvWindow,'3350 sayılı Karar, II sayılı Liste · '+gvRow],
  ['İGV',igv,igvZip,igvWindow,'3351 sayılı Karar · '+igvRow]
].map(([kind,percent,source,window,authority])=>Object.freeze({
  kind,gtip,percent,source,authority,column:OTHER_COUNTRIES,...window,
  verificationOnly:true
}))),...TEA_ROWS.map(({gtip,row,note})=>Object.freeze({kind:'GV',gtip,percent:'7',source:gvZip,authority:'3350 sayılı Karar, I sayılı Liste · 9. Fasıl · satır '+row+' · dipnot '+note,column:OTHER_COUNTRIES,...TEA_WINDOW,verificationOnly:true}))]);
// Recheck the III-list January update before using these records in 2027.
export const EXCISE_RATES = Object.freeze([
  Object.freeze({
    profile: 'sigara', gtip: '2402.20', start: '2026-07-03', checkedThrough: '2026-12-31',
    percent: '42', minimum: '2.2953', unit: 'TL/adet', specific: '23.7404',
    packageSize: '20', specificUnit: 'TL/20 adet',
    authority: '11489 sayılı Cumhurbaşkanı Kararı', source: 'https://www.resmigazete.gov.tr/eskiler/2026/07/20260703M1-2.pdf'
  }),
  Object.freeze({
    profile: 'bira', gtip: '2203.00', start: '2026-12-13', checkedThrough: '2026-12-31',
    percent: '63', minimum: '17.8270', unit: 'TL/litre/alkol derecesi',
    authority: '12129 sayılı Cumhurbaşkanı Kararı', source: 'https://www.resmigazete.gov.tr/eskiler/2026/12/20261213-2.pdf#page=2'
  }),
]);


const ivSource='https://cdn.gib.gov.tr/api/gibportal-file/file/getFileResources?objectKey=arsiv%2Fyardim-kaynaklar%2Fyararli-bilgiler%2Fozel-tuketim-vergisi-oranlari%2F24102025_IV_sayili_liste.pdf';
export const AIRWRAP_RULE=Object.freeze({kind:'ÖTV',method:'nispi',percent:'6.7',source:ivSource,authority:'4760 sayılı Kanun, IV sayılı Liste · 85.16',
  start:'2026-12-15',checkedThrough:'2026-12-31',verifiedOn:'2026-12-19',verificationOnly:true});

export const AIRWRAP_VAT=Object.freeze({kind:'KDV',method:'nispi',percent:'20',
  authority:'2007/13033 sayılı Karar m.1/1-a · 7346 sayılı Karar',
  source:'https://cdn.gib.gov.tr/api/gibportal-file/file/getFileResources?objectKey=arsiv%2Fyardim-kaynaklar%2Fyararli-bilgiler%2Fkdv-oranlari.pdf',
  start:'2023-07-10',checkedThrough:AIRWRAP_RULE.checkedThrough});
