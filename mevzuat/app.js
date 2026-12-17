import { BELGELER, DEGISIKLIKLER } from '../data/mevzuat.js';
import { REHBERLER } from '../data/rehberler.js';
import { ara, eskimis, parca } from '../modules/mevzuat-search.js';

const $ = id => document.getElementById(id);
const el = (tag, text = '', cls = '') => { const n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; };
const link = (text, href) => Object.assign(el('a', text), { href, target: '_blank', rel: 'noopener noreferrer' });
const tr = d => d ? d.split('-').reverse().join('.') : '—';
const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Istanbul' }).format(new Date());
const byId = new Map(BELGELER.map(b => [b.id, b]));
const metinler = {};

function kunye(b) {
  const parts = [];
  if (b.no) parts.push('Sayı ' + b.no);
  if (b.kabul) parts.push('Kabul ' + tr(b.kabul));
  if (b.rg) parts.push('RG ' + tr(b.rg.tarih) + (b.rg.sayi ? ' · ' + b.rg.sayi : '') + (b.rg.mukerrer ? ' (mükerrer)' : ''));
  if (b.yururluk) parts.push('Yürürlük ' + tr(b.yururluk));
  return parts.length ? parts.join(' · ') : 'Künye doğrulanmadı';
}
function maddeUrl(b, no) { return b.maddeler?.find(m => m.no === no)?.url ?? b.url; }
function refs(dayanak) {
  const p = el('p', '', 'refs');
  for (const d of dayanak) {
    const b = byId.get(d.belge);
    if (b) p.append(link((b.no ? b.no + ' ' : '') + (d.madde ? 'm.' + d.madde : b.ad), d.madde ? maddeUrl(b, d.madde) : b.url));
  }
  return p;
}
function checked(date) {
  const s = el('span', tr(date));
  if (eskimis(date, today)) { s.className = 'stale'; s.textContent += ' · yeniden kontrol et'; }
  return s;
}

function renderGuides() {
  const host = $('guides');
  for (const r of REHBERLER) {
    const box = el('details', '', 'guide'); box.id = 'rehber-' + r.id;
    const sum = el('summary'); sum.append(el('strong', r.baslik)); box.append(sum, el('p', r.ozet, 'muted'));
    const ol = el('ol');
    for (const a of r.adimlar) { const li = el('li', a.metin); li.append(refs(a.dayanak)); ol.append(li); }
    const meta = el('small'); meta.append('Son kontrol: ', checked(r.kontrol));
    box.append(ol, meta); host.append(box);
  }
}
function renderDocs() {
  const body = $('docs').tBodies[0];
  for (const b of BELGELER) {
    const row = el('tr'), name = el('td');
    name.append(link(b.ad, b.url));
    if (b.maddeler?.length) { const m = el('small'); for (const x of b.maddeler) m.append(link('m.' + x.no + ' · ' + x.konu, x.url), ' '); name.append(m); }
    if (b.fihrist) { const f = el('small'); f.append(link('Mevzuat Bilgi Sistemi kaydı', b.fihrist)); name.append(f); }
    row.append(name, el('td', b.tur), el('td', kunye(b)));
    const c = el('td'); c.append(checked(b.kontrol)); row.append(c); body.append(row);
  }
}
function renderChanges() {
  const host = $('changes');
  for (const d of [...DEGISIKLIKLER].sort((a, b) => b.tarih.localeCompare(a.tarih))) {
    const li = el('li'); li.append(el('strong', tr(d.tarih) + ' · ' + (byId.get(d.belge)?.ad ?? d.belge)), el('span', ' — ' + d.ozet));
    const s = el('small'); s.append(link('Resmî kaynak', d.url), ' · Uygulamada: ' + d.uygulamada); li.append(s); host.append(li);
  }
}
function renderResults() {
  const q = $('q').value, host = $('results'); host.replaceChildren();
  const hits = ara(q, { belgeler: BELGELER, rehberler: REHBERLER, metinler });
  $('count').textContent = q.trim() ? (hits.length ? hits.length + ' sonuç' : 'Sonuç yok. Farklı bir kelime dene veya resmî kaynakta ara.') : '';
  for (const h of hits) {
    const li = el('li');
    if (h.tur === 'belge') { li.append(el('span', 'Belge', 'kind'), link(h.belge.ad, h.belge.url), el('small', h.belge.tur + ' · ' + kunye(h.belge))); }
    else if (h.tur === 'madde') { li.append(el('span', 'Madde', 'kind'), link(h.belge.ad + ' m.' + h.madde.no, h.madde.url), el('small', h.madde.konu)); }
    else if (h.tur === 'metin') { li.append(el('span', 'Metin', 'kind'), link(h.belge.ad + ' m.' + h.madde.no + (h.madde.baslik ? ' · ' + h.madde.baslik : ''), h.belge.url), el('small', parca(h.madde.metin, q))); }
    else if (h.tur === 'rehber') { const a = Object.assign(el('a', h.rehber.baslik), { href: '#rehber-' + h.rehber.id }); a.onclick = () => { $('rehber-' + h.rehber.id).open = true; }; li.append(el('span', 'Rehber', 'kind'), a, el('small', h.rehber.ozet)); }
    else { li.append(el('span', 'Adım ' + h.sira, 'kind'), el('span', h.adim.metin), el('small', h.rehber.baslik), refs(h.adim.dayanak)); }
    host.append(li);
  }
}
// İçe aktarılmış resmî metinler (scripts/import-mevzuat.py çıktısı) varsa yüklenir; yoksa dizin bağlantılarıyla çalışır.
async function loadTexts() {
  await Promise.all(BELGELER.filter(b => b.metin).map(async b => {
    try { const r = await fetch(new URL('../' + b.metin, import.meta.url)); if (r.ok) metinler[b.id] = await r.json(); } catch {}
  }));
  renderResults();
}
renderGuides(); renderDocs(); renderChanges();
$('q').addEventListener('input', renderResults);
const initial = new URLSearchParams(location.search).get('q');
if (initial) $('q').value = initial.slice(0, 100);
loadTexts();
