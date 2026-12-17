// Eşya adı yazılırken resmî cetvelden GTİP önerir. Kullanım: <input data-gtip-oneri="[name=gtip]">
// Değer, aynı formdaki (yoksa sayfadaki) hedef GTİP alanıdır. Öneriye dokununca hedef doldurulur ve
// input/change olayları gönderilir; böylece sayfanın otomatik oran akışı çalışır.
// Elle yazılmış GTİP'in üzerine yazılmaz. Öneri sınıflandırma kararı değildir.
import { adaGoreAra, cetvelIndeksi } from './gtip-ad-arama.js';

const SELECTOR = 'input[data-gtip-oneri]';
const dotted = d => d.slice(0, 4) + '.' + d.slice(4).match(/../g).join('.');
const node = (tag, text = '', cls = '') => { const n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; };

function style() {
  if (document.getElementById('ad-gtip-oneri-style')) return;
  const s = node('style'); s.id = 'ad-gtip-oneri-style';
  s.textContent = `.ad-oneri{margin:.3rem 0 .6rem;padding:.4rem .5rem;border:1px solid var(--line,#ccd);border-radius:.5rem;background:var(--panel,#fff)}
.ad-oneri p{margin:.1rem 0 .3rem;font-size:.82rem;opacity:.85}
.ad-oneri ul{list-style:none;margin:0;padding:0;display:grid;gap:.25rem}
.ad-oneri button{all:unset;cursor:pointer;display:block;width:100%;box-sizing:border-box;padding:.35rem .45rem;border-radius:.35rem;line-height:1.35}
.ad-oneri button:hover,.ad-oneri button:focus-visible{background:color-mix(in srgb,currentColor 9%,transparent);outline:2px solid color-mix(in srgb,currentColor 35%,transparent)}
.ad-oneri strong{font-variant-numeric:tabular-nums;margin-right:.35rem}
.ad-oneri small{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;opacity:.75}`;
  document.head.append(s);
}

function target(input) {
  const sel = input.dataset.gtipOneri;
  return (input.form && input.form.querySelector(sel)) || document.querySelector(sel);
}
function box(input) {
  let b = input.__adOneri;
  if (!b) {
    b = node('div', '', 'ad-oneri'); b.hidden = true; b.setAttribute('aria-live', 'polite');
    (input.closest('label') ?? input).after(b);
    input.__adOneri = b;
  }
  return b;
}
// Hedef boşsa ya da içindeki değeri biz doldurduysak öneri gösterilir; başka bir değer (elle ya da kayıttan) korunur.
const allowed = t => t && (!t.value.trim() || t.dataset.adOneriDoldu === t.value);

async function show(input) {
  const t = target(input), b = box(input), q = input.value;
  const token = (input.__adToken = (input.__adToken ?? 0) + 1);
  if (!allowed(t) || q.trim().length < 3) { b.hidden = true; return; }
  let idx;
  try { idx = await cetvelIndeksi(); }
  catch { if (token === input.__adToken) { b.hidden = false; b.replaceChildren(node('p', 'Tarife cetveli yüklenemedi; GTİP’i TARA’dan kontrol et.')); } return; }
  if (token !== input.__adToken || !allowed(t)) return;
  const hits = adaGoreAra(idx, q, 6);
  if (!hits.length) { b.hidden = false; b.replaceChildren(node('p', 'Cetvelde bu adla öneri yok. GTİP’i elle gir veya TARA’dan ara.')); return; }
  const ul = node('ul');
  for (const h of hits) {
    const btn = node('button'); btn.type = 'button';
    btn.setAttribute('aria-label', dotted(h.gtip) + ' ' + h.tanim + ' GTİP’ini seç');
    btn.append(node('strong', dotted(h.gtip)), h.tanim, node('small', h.ust + (h.esanlam ? ' · arama: ' + h.esanlam : '')));
    btn.addEventListener('click', () => {
      t.value = dotted(h.gtip); t.dataset.adOneriDoldu = t.value;
      t.dispatchEvent(new Event('input', { bubbles: true })); t.dispatchEvent(new Event('change', { bubbles: true }));
      b.hidden = true;
    });
    ul.append(node('li')); ul.lastChild.append(btn);
  }
  b.replaceChildren(node('p', 'Olası GTİP’ler (resmî 2026 cetvelinden öneri; sınıflandırma kararı değildir, seç ve kontrol et):'), ul);
  b.hidden = false;
}

if (typeof document !== 'undefined') {
  style();
  let timer;
  document.addEventListener('input', e => {
    const el = e.target;
    if (el.matches?.(SELECTOR)) { clearTimeout(timer); timer = setTimeout(() => show(el), 250); return; }
    // Hedef GTİP elle değiştirildiyse öneri işareti kalkar ve liste kapanır.
    if (e.isTrusted) for (const inp of document.querySelectorAll(SELECTOR)) if (target(inp) === el) { delete el.dataset.adOneriDoldu; if (inp.__adOneri) inp.__adOneri.hidden = true; }
  });
  // Pencere kapanınca eski öneriler gizlenir.
  document.addEventListener('close', () => { for (const inp of document.querySelectorAll(SELECTOR)) if (inp.__adOneri) inp.__adOneri.hidden = true; }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && e.target.matches?.(SELECTOR) && e.target.__adOneri) e.target.__adOneri.hidden = true; });
}
