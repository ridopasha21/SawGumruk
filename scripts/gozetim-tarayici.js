// Gözetim tebliği tablolarını Mevzuat Bilgi Sistemi'nden çıkarır (tarayıcı konsolunda çalışır).
//
// Neden tarayıcıda: mevzuat.gov.tr komut satırından ve sunuculardan erişime kapalı olabilir.
// Kullanım:
//   1. https://www.mevzuat.gov.tr/ adresinde "İthalatta Gözetim Uygulanmasına İlişkin Tebliğ" ifadesini başlıkta ara.
//   2. Sonuç sayfası açıkken bu dosyanın içeriğini konsola yapıştır ve çalıştır.
//   3. Sayfada çıkan metni scripts/veri/gozetim/tablolar.txt olarak kaydet; muafiyet.txt ve ek listeleri için
//      scripts/import-gozetim.py başındaki açıklamaya bak. Sonra:
//        python3 scripts/import-gozetim.py --kontrol YYYY-AA-GG
//
// Satır biçimi (import-gozetim.py bunu okur):
//   T|tebliğ no|mevzuat no|RG tarihi|RG sayısı|yürürlük maddesi|değişiklik tarihleri|kaldırdığı tebliğler|birim|satır sayısı
//   R|kod|değer|koşul (yalnız "yalnız/hariç/sadece" geçiyorsa)
//   H|başlık satırları (birim tanınmazsa)   B|ham satır (değer okunamazsa)
// Yürürlükteki başka bir tebliğin açıkça yürürlükten kaldırdığı tebliğler (ör. 2015/1) yazılmaz.
(async () => {
  const dt = $($.fn.dataTable.tables()[0]).DataTable();
  dt.page.len(1000).draw();
  await new Promise(r => setTimeout(r, 4000));
  const liste = [...document.querySelectorAll('table tbody tr')].map(tr => {
    const m = tr.innerText.replace(/\s+/g, ' ').trim().match(/^(\d+)\s+(.*?)\s+Tebliğler Tertip: \d+ Resmî Gazete Tarihi: ([\d.]+) Sayısı: (.*)$/);
    const no = m && (m[2].match(/(\d{4})\s*\/\s*0*(\d+)/) || []).slice(1, 3).join('/');
    return m && { id: m[1], no, rg: m[3], sayi: m[4] };
  }).filter(Boolean);

  const izgara = tbl => { const g = []; [...tbl.rows].forEach((tr, ri) => { g[ri] ??= []; let ci = 0; [...tr.cells].forEach(td => { while (g[ri][ci] !== undefined) ci++; const rs = +td.getAttribute('rowspan') || 1, cs = +td.getAttribute('colspan') || 1, tx = td.innerText.replace(/\s+/g, ' ').trim(); for (let a = 0; a < rs; a++) for (let b = 0; b < cs; b++) { g[ri + a] ??= []; g[ri + a][ci + b] = tx; } ci += cs; }); }); return g; };
  const oku = async id => {
    const h = await (await fetch('/anasayfa/MevzuatFihristDetayIframe?MevzuatTur=9&MevzuatNo=' + id + '&MevzuatTertip=5')).text();
    const w = document.createElement('div'); w.style.display = 'none'; w.innerHTML = new DOMParser().parseFromString(h, 'text/html').body.innerHTML; document.body.append(w);
    const tablolar = [...w.querySelectorAll('table')].map(izgara), metin = w.textContent.replace(/[\s\u00a0]+/g, ' ');
    w.remove(); return { tablolar, metin };
  };
  const kayitlar = [];
  for (const t of liste) kayitlar.push({ ...t, ...(await oku(t.id)) });

  const nn = s => { const m = s.match(/(\d{4})\s*\/\s*0*(\d+)/); return m ? m[1] + '/' + m[2] : null; };
  const kaldirilan = new Set();
  for (const k of kayitlar) {
    k.kaldirdigi = new Set();
    for (const m of k.metin.matchAll(/yürürlükten kaldırıl/gi)) {
      const ms = [...k.metin.slice(Math.max(0, m.index - 400), m.index).matchAll(/No\s*:?\s*(\d{4}\s*\/\s*\d+)/gi)];
      if (ms.length) { const n = nn(ms.at(-1)[1]); if (n && n !== k.no) { k.kaldirdigi.add(n); kaldirilan.add(n); } }
    }
  }

  const KOD = /^(ex\s*)?\(?\s*(\d{4}(\.\d{2}){0,4}|\d{2}\.\d{2})\b/i, SAF = /^\d{4}(\.\d{2}){1,4}$|^\d{4}$|^\d{2}\.\d{2}$/, SAYI = /^[\d.,]+(\s*\(.*\))?\*?$/;
  const out = [];
  for (const k of kayitlar) {
    if (kaldirilan.has(k.no)) continue;
    const deg = [...new Set([...k.metin.matchAll(/(Değişik|Ek|Mülga|İptal)[^:()]{0,25}:\s*RG-(\d{1,2}\/\d{1,2}\/\d{4})-(\d+)/g)].map(m => m[2]))];
    const yur = (k.metin.match(/Yürürlük MADDE \d+ ?[–-] ?\(1\) ([^.]{0,120})/) || ['', ''])[1];
    const satir = [], basliklar = []; let birim = '';
    for (const t of k.tablolar) {
      if (t.length > 400 || /Tebliğin Yayımlandığı Resmî Gazete/.test(t.flat().join(' '))) continue;
      const hdr = [];
      for (const r of t) {
        const ci = r.findIndex(c => c && c.length < 400 && KOD.test(c.trim()));
        if (ci < 0) { hdr.push(r.join(' ')); continue; }
        const kod = r[ci].trim(), kalan = r.slice(ci + 1);
        let vi = -1; for (let i = kalan.length - 1; i >= 0; i--) if (/\d/.test(kalan[i]) && SAYI.test(kalan[i].trim().replace(/\s*\((ABD )?Dolar[^)]*\)\*?/, '').trim())) { vi = i; break; }
        const aciklama = kalan.filter((_, i) => i !== vi).join(' / ').trim(), saf = SAF.test(kod.replace(/\s/g, ''));
        satir.push(vi < 0 ? 'B|' + r.join(' ¦ ').slice(0, 300) : 'R|' + [saf ? kod.replace(/\s/g, '') : '~' + kod.slice(0, 220), kalan[vi].trim(), !saf || /yalnız|hariç|sadece|münhasır/i.test(aciklama) ? aciklama.slice(0, 220) : ''].join('|'));
      }
      const m = hdr.join(' ').match(/(?:ABD\s*Doları|ABD\s*\$|Dolar)\s*\/\s*([A-Za-zÇĞİÖŞÜçğıöşü0-9³]+\*?)/);
      if (m && !birim) birim = m[1];
      if (hdr.length && satir.length) basliklar.push('H|' + hdr.slice(0, 3).join(' ‖ ').slice(0, 300));
    }
    out.push('T|' + [k.no, k.id, k.rg, k.sayi.replace(/\s+/g, ' '), yur.replace(/\s+/g, ' ').slice(0, 80), deg.join(','), [...k.kaldirdigi].join(','), birim, satir.filter(s => s[0] === 'R').length].join('|'));
    if (!/^(Kg|kg|Ton|Adet|adet|m2|m3|Kilogram)\*?$/.test(birim)) out.push(...basliklar);
    out.push(...satir);
  }
  document.body.innerHTML = '<pre id="gozetim-cikti" style="white-space:pre-wrap"></pre>';
  document.getElementById('gozetim-cikti').textContent = out.join('\n');
  console.log('Gözetim: ' + kayitlar.length + ' kayıt, ' + kaldirilan.size + ' kaldırılmış tebliğ atlandı.');
})();
