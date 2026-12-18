// İhtisas gümrüğü: belirli eşyanın serbest dolaşıma girişi yalnız yetkili gümrük müdürlüklerinden yapılır.
// Veri: data/gumruk/ihtisas.json (scripts/import-ihtisas.py). GTİP ile yalnız Bakanlık metninde kapsamı açık olan kurallar eşleşir.
let soz = null;
export const ihtisasYukle = (url = new URL('../data/gumruk/ihtisas.json', import.meta.url)) =>
  soz ??= fetch(url).then(r => { if (!r.ok) throw new Error(); return r.json(); }).catch(e => { soz = null; throw e; });

export function ihtisasBul(veri, gtip) {
  const d = String(gtip ?? '').replace(/\D/g, '');
  return (veri?.uygulamalar ?? []).flatMap(u => u.kurallar.filter(k => k.onekler.some(o => d.startsWith(o))).map(k => ({ ...k, ad: u.ad, idareler: u.idareler, teblig: u.teblig })));
}
