import { BELGELER } from '../data/mevzuat.js';
import { KONULAR, ORNEK_TARIH } from '../data/egitim.js';
import { soruKontrol, tutarKontrol, vergiZinciriCozumu, yolcuCozumu } from '../modules/egitim.js';

const $ = id => document.getElementById(id);
const el = (tag, text = '', cls = '') => { const n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; };
const link = (text, href) => Object.assign(el('a', text), { href, target: '_blank', rel: 'noopener noreferrer' });
const byId = new Map(BELGELER.map(b => [b.id, b]));
const tr = d => d.split('-').reverse().join('.');

function refs(dayanak) {
  const p = el('p', '', 'refs'); p.append('Dayanak: ');
  for (const d of dayanak) {
    const b = byId.get(d.belge); if (!b) continue;
    const url = d.madde ? (b.maddeler?.find(m => m.no === d.madde)?.url ?? b.url) : b.url;
    p.append(link((b.no ? b.no + ' ' : '') + (d.madde ? 'm.' + d.madde : b.ad), url));
  }
  return p;
}

function taxExercise(host, ex) {
  const cozum = vergiZinciriCozumu(ex.girdi, ORNEK_TARIH);
  const form = el('form'); form.noValidate = true;
  const grid = el('div', '', 'answer-grid');
  const inputs = new Map();
  for (const s of cozum) {
    const label = el('label', s.etiket + ' (TL)');
    const input = Object.assign(el('input'), { inputMode: 'decimal', autocomplete: 'off', name: s.alan });
    const out = el('span'); out.setAttribute('aria-live', 'polite');
    label.append(input, out); grid.append(label); inputs.set(s.alan, { input, out, s });
  }
  const check = Object.assign(el('button', 'Kontrol et'), { type: 'submit', className: 'primary' });
  const reveal = Object.assign(el('button', 'Çözümü göster'), { type: 'button' });
  const summary = el('p', '', 'feedback'); summary.setAttribute('role', 'status');
  const sol = el('table', '', 'solution'); sol.hidden = true;
  sol.append(Object.assign(el('caption', 'Adım adım çözüm (hesap motoru)'), { className: 'muted' }));
  const head = el('tr'); for (const h of ['Adım', 'Tutar (TL)', 'Nasıl']) { const th = el('th', h); th.scope = 'col'; head.append(th); }
  sol.append(head);
  for (const s of cozum) { const r = el('tr'); r.append(el('td', s.etiket), Object.assign(el('td', s.tutar), { className: 'amount' }), el('td', s.aciklama)); sol.append(r); }
  form.onsubmit = e => {
    e.preventDefault();
    let ok = 0, filled = 0;
    for (const { input, out, s } of inputs.values()) {
      const r = tutarKontrol(input.value, s.tutar);
      out.className = ''; out.textContent = '';
      if (r.durum === 'bos') continue;
      filled++;
      if (r.durum === 'dogru') { ok++; out.textContent = '✓ doğru'; out.className = 'result-ok'; }
      else { out.textContent = r.durum === 'gecersiz' ? 'Tutarı 1234,50 biçiminde yaz' : '✗ tekrar dene'; out.className = 'result-bad'; }
    }
    summary.textContent = filled ? ok + ' / ' + filled + ' doğru. ' + (ok === cozum.length ? 'Tüm zincir doğru.' : 'Takıldığın adımda dersteki sırayı kontrol et.') : 'En az bir tutar yaz.';
  };
  reveal.onclick = () => { sol.hidden = !sol.hidden; reveal.textContent = sol.hidden ? 'Çözümü göster' : 'Çözümü gizle'; };
  const buttons = el('div', '', 'buttons'); buttons.append(check, reveal);
  form.append(grid, buttons, summary);
  host.append(form, sol);
}

function passengerExercise(host, ex) {
  const cozum = yolcuCozumu(ex.girdi);
  const form = el('form');
  cozum.forEach((k, i) => {
    const fs = el('fieldset'); fs.append(el('legend', k.ad + ' · ' + k.miktar));
    for (const [v, t] of [['1', 'Sınır içinde'], ['0', 'Sınırı aşıyor']]) {
      const l = el('label'); const r = Object.assign(el('input'), { type: 'radio', name: 'y' + i, value: v }); l.append(r, t); fs.append(l);
    }
    const fb = el('p', '', 'feedback'); fb.setAttribute('aria-live', 'polite'); fs.append(fb); form.append(fs);
  });
  const btn = Object.assign(el('button', 'Kontrol et'), { type: 'submit', className: 'primary' });
  form.append(btn);
  form.onsubmit = e => {
    e.preventDefault();
    cozum.forEach((k, i) => {
      const v = form.elements['y' + i].value, fb = form.querySelectorAll('.feedback')[i];
      if (!v) { fb.textContent = 'Bir seçenek işaretle.'; fb.className = 'feedback'; return; }
      const ok = (v === '1') === k.icinde;
      fb.className = 'feedback ' + (ok ? 'result-ok' : 'result-bad');
      fb.textContent = (ok ? '✓ Doğru. ' : '✗ Değil. ') + 'Miktar ' + k.miktar + ', sınır ' + k.sinir + (k.icinde ? ' — sınır içinde.' : ' — sınırı aşıyor.');
    });
  };
  host.append(form);
}

function quiz(host, konu) {
  const box = el('div', '', 'quiz'); box.append(el('h3', 'Kısa sınav'));
  konu.sorular.forEach((q, i) => {
    const fs = el('fieldset'); fs.append(el('legend', (i + 1) + '. ' + q.soru));
    q.secenekler.forEach((s, j) => {
      const l = el('label'); const r = Object.assign(el('input'), { type: 'radio', name: konu.id + '-q' + i, value: String(j) });
      r.onchange = () => {
        const k = soruKontrol(q, j);
        fb.replaceChildren(el('strong', k.dogru ? '✓ Doğru. ' : '✗ Doğru cevap: ' + k.dogruCevap + '. '), k.aciklama);
        fb.className = 'feedback ' + (k.dogru ? 'result-ok' : 'result-bad');
        fb.append(refs(q.dayanak));
      };
      l.append(r, s); fs.append(l);
    });
    const fb = el('div', '', 'feedback'); fb.setAttribute('aria-live', 'polite'); fs.append(fb); box.append(fs);
  });
  host.append(box);
}

for (const [n, konu] of KONULAR.entries()) {
  const li = el('li'); li.append(Object.assign(el('a', konu.baslik), { href: '#' + konu.id })); $('topic-list').append(li);
  const sec = el('section', '', 'panel topic'); sec.id = konu.id;
  sec.append(el('p', 'Konu ' + (n + 1) + ' · ' + (konu.durum === 'taslak' ? 'Taslak' : 'Onaylı') + ' · son kontrol ' + tr(konu.kontrol), 'eyebrow'), el('h2', konu.baslik));
  const goals = el('ul', '', 'goals'); for (const g of konu.hedefler) goals.append(el('li', g)); sec.append(el('p', 'Bu konunun sonunda:', 'muted'), goals);
  for (const d of konu.dersler) { const l = el('div', '', 'lesson'); l.append(el('h3', d.baslik), el('p', d.metin), refs(d.dayanak)); sec.append(l); }
  if (konu.alistirma) {
    const ex = el('div', '', 'exercise'); ex.append(el('h3', 'Alıştırma'), el('p', konu.alistirma.senaryo));
    try { (konu.alistirma.tur === 'yolcu' ? passengerExercise : taxExercise)(ex, konu.alistirma); }
    catch (err) { ex.append(el('p', 'Alıştırma hesaplanamadı: ' + err.message, 'result-bad')); }
    sec.append(ex);
  }
  quiz(sec, konu);
  $('topics').append(sec);
}
