// GTİP kartı: bir koda ait vergileri, kaynakları ve güncelliği tek yerde toplar.
// Veriler yalnız resmî kaynaklardan gelen uygulama tablolarıdır; bilinmeyen oran 0 sayılmaz.
import { gtipTaxes, taxGuidance, taxRateText, taxPeriodText } from './gtip-tax.js';
import { tabloKapsami } from './gumruk-tablosu.js';
import { KAYNAKLAR, KONTROL } from '../data/ithalat-otv-kdv.js';
import { ucuncuListeBul, ucuncuListeMetni, ucuncuListedeMi, BIRIM_ADI } from './ucuncu-liste.js';

export const TURLER = ['GV', 'İGV', 'ÖTV', 'KDV'];
export const noktali = d => d.slice(0, 4) + '.' + d.slice(4).match(/../g).join('.');

// Sıralı 12 haneli kod listesinde önceki ve sonraki kod.
export function komsular(kodlar, gtip) {
  const d = String(gtip).replace(/\D/g, ''), i = kodlar.indexOf(d);
  if (i < 0) return { onceki: null, sonraki: null };
  return { onceki: kodlar[i - 1] ?? null, sonraki: kodlar[i + 1] ?? null };
}

// Her vergi türü için tek satırlık özet: kesin oran, seçim, özel hesap veya kayıt yok.
export function vergiOzeti(gtip, tarih) {
  const d = String(gtip).replace(/\D/g, '');
  if (d.length !== 12) return null;
  const g = noktali(d), kayitlar = gtipTaxes(g, tarih), rehber = taxGuidance(g, tarih);
  return Object.fromEntries(TURLER.map(tur => {
    const k = kayitlar.find(r => r.kind === tur);
    if (k) return [tur, { durum: k.notApplicable ? 'uygulanmaz' : 'oran', metin: taxRateText(k), oran: k.percent,
      dayanak: k.authority, kaynak: k.source, sure: taxPeriodText(k), dipnotlar: k.footnotes ?? [] }];
    const r = rehber.find(x => x.kind === tur);
    if (r?.choices) return [tur, { durum: 'secim', metin: 'eşyanın niteliğine bağlı: ' + r.choices.map(c => c.label + ' %' + c.percent.replace('.', ',')).join(' · '),
      dayanak: r.authority, kaynak: r.source, aciklama: r.message, secenekler: r.choices }];
    if (r && tur === 'ÖTV') {
      const u = ucuncuListeBul(d, tarih);
      if (u.length) return [tur, { durum: 'ozel', metin: 'III sayılı liste: ' + u.map(x => (u.length > 1 ? x.ad + ': ' : '') + ucuncuListeMetni(x)).join(' · '),
        dayanak: u[0].dayanak, kaynak: u[0].kaynak, sure: u[0].baslangic.split('-').reverse().join('.') + ' – ' + u[0].bitis.split('-').reverse().join('.'),
        aciklama: (u.length > 1 ? 'Eşyanın cinsine göre satır seçilir. ' : '') + 'Vergi, nispi tutar ile asgari maktu tutarın büyüğüdür' +
          (u.some(x => x.maktu) ? '; tütün mamullerinde maktu tutar buna eklenir' : '') + '. Asgari maktu birimi: ' + [...new Set(u.map(x => BIRIM_ADI[x.birim]))].join(', ') +
          '. KEMT varakasında “Özel ÖTV” hesabı bu değerlerle kendiliğinden dolar.' }];
      if (!ucuncuListedeMi(d)) return [tur, { durum: 'ozel', metin: 'özel hesap', dayanak: r.authority, kaynak: r.source,
        aciklama: r.message + ' III sayılı listenin güncel hâlinde (GİB, 13.12.2026) bu kod için satır yok: pozisyonun hariç tuttuğu kod olabilir. Kesin durum için listeyi kontrol et; tutar tahmin edilmez.' }];
    }
    if (r) return [tur, { durum: 'ozel', metin: 'özel hesap', dayanak: r.authority, kaynak: r.source, aciklama: r.message }];
    return [tur, { durum: 'yok', metin: 'bu tarih için otomatik kayıt yok', aciklama: 'Sıfır sayılmaz. Bileşik veya maktu oran ya da doğrulama penceresinin dışı olabilir; TARA’dan kontrol et.' }];
  }));
}

// Takip listesi için karşılaştırılabilir kısa oran imzası.
export const oranImzasi = ozet => Object.fromEntries(TURLER.map(t => [t, ozet?.[t]?.durum === 'oran' || ozet?.[t]?.durum === 'uygulanmaz' ? ozet[t].metin : ozet?.[t]?.durum ?? 'yok']));

export function takipFarki(onceki, simdi) {
  return TURLER.filter(t => (onceki?.[t] ?? null) !== (simdi?.[t] ?? null)).map(t => ({ tur: t, eski: onceki?.[t] ?? '—', yeni: simdi?.[t] ?? '—' }));
}

// Kartın altındaki “veriler güncel” satırı.
export function guncellik(tarifeKaynagi) {
  const { meta } = tabloKapsami();
  const tr = s => s.split('-').reverse().join('.');
  return [
    tarifeKaynagi && { ad: 'Tarife cetveli', metin: tarifeKaynagi.karar + ' · RG ' + tarifeKaynagi.rg + ' · yürürlük ' + tr(tarifeKaynagi.yururluk) + (tarifeKaynagi.not ? ' · ' + tarifeKaynagi.not : ''), url: tarifeKaynagi.url },
    { ad: 'GV', metin: meta.gv.karar + ' konsolide tablo · son değişiklik ' + tr(meta.gv.baslangic), url: meta.gv.url },
    { ad: 'İGV', metin: meta.igv.karar + ' konsolide tablo · son değişiklik ' + tr(meta.igv.baslangic), url: meta.igv.url },
    { ad: 'KDV', metin: KAYNAKLAR.kdv.ad + ' · son değişiklik ' + KAYNAKLAR.kdv.sonDegisiklik, url: KAYNAKLAR.kdv.url },
    { ad: 'ÖTV', metin: ['otv1', 'otv2', 'otv3', 'otv4'].map(k => KAYNAKLAR[k].ad.match(/\((I+V?|IV)\)/)?.[1] + ': ' + tr(KAYNAKLAR[k].baslangic)).join(' · '), url: 'https://www.gib.gov.tr/yardim-ve-kaynaklar/yararli-bilgiler/ozel-tuketim-vergisi-oran-ve-tutarlari' },
    { ad: 'Kontrol', metin: 'Son kontrol ' + tr(KONTROL.verifiedOn) + ' · otomatik kullanım ' + tr(KONTROL.checkedThrough) + ' tarihine kadar; sonrası Resmî Gazete takibiyle yeniden doğrulanır.' },
  ].filter(Boolean);
}

// Tarife ağacında seçili satırın üst satırları (yolu): geriye doğru, tire düzeyi daha küçük olan ilk satırlar.
// satirlar: [[kod, tire, tanım], ...] (data/tarife/agac/NN.json); dönüş: satır sıra numaraları.
export function agacYolu(satirlar, i) {
  const yol = new Set([i]); let t = satirlar[i][1];
  for (let j = i - 1; j >= 0 && t > 0; j--) if (satirlar[j][1] < t) { yol.add(j); t = satirlar[j][1]; }
  return yol;
}
