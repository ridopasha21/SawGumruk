// lastChecked is a conservative pilot cutoff, not a legal expiry date.
export const LAST_CHECKED = '2026-12-15';
export const OTHER_COUNTRIES = 'Diğer Ülkeler';
export const CUSTOMS_RATES = Object.freeze([]); // Only date- and GTİP-verified official rows may be added here.
export const EXCISE_RATES = Object.freeze([
  Object.freeze({
    profile: 'sigara', gtip: '2402.20', start: '2026-07-03', end: null,
    percent: '42', minimum: '2.2953', unit: 'TL/adet', specific: '23.7404',
    packageSize: '20', specificUnit: 'TL/20 adet',
    authority: '11489 sayılı Cumhurbaşkanı Kararı', source: 'https://www.resmigazete.gov.tr/eskiler/2026/07/20260703M1-2.pdf'
  }),
  Object.freeze({
    profile: 'bira', gtip: '2203.00', start: '2026-12-13', end: null,
    percent: '63', minimum: '17.8270', unit: 'TL/litre/alkol derecesi',
    authority: '12129 sayılı Cumhurbaşkanı Kararı', source: 'https://www.resmigazete.gov.tr/eskiler/2026/12/20261213-2.pdf#page=2'
  }),
]);
