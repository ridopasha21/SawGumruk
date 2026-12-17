export const IV_SOURCE = 'https://cdn.gib.gov.tr/api/gibportal-file/file/getFileResources?objectKey=arsiv%2Fyardim-kaynaklar%2Fyararli-bilgiler%2Fozel-tuketim-vergisi-oranlari%2F24102025_IV_sayili_liste.pdf';
export const VAT_SOURCE = 'https://cdn.gib.gov.tr/api/gibportal-file/file/getFileResources?objectKey=arsiv%2Fyardim-kaynaklar%2Fyararli-bilgiler%2Fkdv-oranlari.pdf';
export const EXCISE_LAW = 'https://gib.gov.tr/mevzuat/kanun/437';
export const EXCISE_IMPORT_WINDOW = {start:'2026-12-17', checkedThrough:'2026-12-31', verifiedOn:'2026-12-17', verificationOnly:true};

// This is the reviewed subset only. Conditions, split legacy codes, and special
// bases are not converted to automatic rates by a missing-row or prefix fallback.
export const IV_ROWS = [
  ['160431000000 160432000000', '20', '16.04'],
  ['330300', '20', '33.03', ['330300900011']],
  ['3304 330520000000 330530000000 330590', '20', '33.04–33.05'],
  ['701310001000 701322100000 701322900000 701333110000 701333190000 701333910000 701333990000 701341100000 701341900000 701391100000 701391900000', '20', '70.13'],
  ['821420000011 821420000019 821510200011 821591009011', '20', '82.14–82.15'],
  ['841581009000 841582009000 841583009000 841590009011 841590009012', '6.7', '84.15'],
  ['841911000000 841919000011 841919000019 842112000011 842211000000', '6.7', '84.19, 84.21–84.22'],
  ['845011110000 845011190000 845011900000 845012000000 845019000011 845019000019 845121000011', '6.7', '84.50–84.51'],
  ['8508 8509 851010000000', '6.7', '85.08–85.10'],
  ['851631 851632 851633', '6.7', '85.16'],
  ['851711000000', '20', '85.17'],
  ['8521 852329150018', '6.7', '85.21–85.23'],
  ['852692 852712 852713 852721200000 852721520000 852721590000 852721700000 852721920000 852721980000 852729000000', '20', '85.26–85.27'],
  ['852719000000 852791110000 852791190000 852791350000 852791910000 852791990000 852792100000 852792900000 852799000000', '6.7', '85.27'],
  ['854370030000 854370900015 911390003000 9504 9601', '20', '85.43, 91.13, 95.04, 96.01']
];

export const VAT_ROWS = [
  // Lista I/A: identify only groups with no conditional row in this mapping.
  ['07 08 09 10 11 19 20 21', '1', 'Liste I/A, sıra 5–9 ve 15–17'],
  ['1601 1602 1603 1605 160411 160412 160413 160414 160415 160416 160417 160418 160419 160420', '1', 'Liste I/A, sıra 12'],
  ['18', '1', 'Liste I/A, sıra 14'],
  ['1701 1702 1703 170410 170490', '1', 'Liste I/A, sıra 13'],
  // If food is subject to ÖTV, article 1(3) overrides list I/A.
  ['160431000000 160432000000', '10', 'm.1/3 · ÖTV’ye tabi Liste I/A gıdası'],
  ['6401 6402 6403 6404 6405', '10', 'Liste II, sıra 7 · Ayakkabı'],
  ['961900', '10', 'Liste II, sıra 38'],
  // General rate only where the group was reviewed against I and II; never a
  // default result for an unmapped code. Standard taxable import only.
  ['2203 2207 2208 2402 2403 330300 851631 851632 851633 851713 851714 950450 961700', '20', 'm.1/1-a · Genel oran (indirimli liste dışında)'],
];
