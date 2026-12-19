import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Yan menüsü olan bütün sayfalar ana sayfadaki araç listesinin aynısını gösterir; yalnız kendi sayfası işaretlidir.
const SAYFALAR = ['index.html', 'vergi/index.html', 'alkol-tutun/index.html', 'kemt/index.html', 'avci/index.html'];
const oku = dosya => {
  const html = readFileSync(new URL('../' + dosya, import.meta.url), 'utf8');
  const nav = html.slice(html.indexOf('<nav class="nav-list"'), html.indexOf('</nav>', html.indexOf('<nav class="nav-list"')));
  const kok = dosya.includes('/') ? '../' : './';
  return [...nav.matchAll(/<a class="nav-link" href="([^"]+)"( aria-current="page")?><span class="nav-code">(\d+)<\/span>\s*([^<]+)<\/a>/g)]
    .map(([, href, aktif, kod, ad]) => ({ yol: href.replace(kok, '/'), kod, ad: ad.trim(), aktif: Boolean(aktif) }));
};

// 19.12.2026: menüde üç çalışma yeri var (Araştırma, KEMT ve Saptırma avcısı). Menüden kalkan sayfalar adresinden açılmaya devam eder;
// yan menüleri aynı listeyi gösterir ama kendileri listede olmadığı için işaretli bağlantı yoktur.
const MENUDE = ['index.html', 'kemt/index.html', 'avci/index.html'];
test('yan menüler ana sayfadaki üç araçlık listeyle aynı; menüdeki sayfada yalnız kendisi işaretli', () => {
  const ana = oku('index.html').map(({ yol, kod, ad }) => ({ yol, kod, ad }));
  assert.deepEqual(ana.map(x => x.yol), ['/', '/kart/', '/kemt/', '/avci/']);
  for (const dosya of SAYFALAR) {
    const liste = oku(dosya);
    assert.deepEqual(liste.map(({ yol, kod, ad }) => ({ yol, kod, ad })), ana, dosya);
    const aktif = liste.filter(x => x.aktif).map(x => x.yol);
    assert.deepEqual(aktif, MENUDE.includes(dosya) ? ['/' + dosya.replace('index.html', '')] : [], dosya);
  }
});

test('ana sayfada ve mobil menüde Araştırma, KEMT ve Saptırma avcısı', () => {
  for (const dosya of SAYFALAR) {
    const html = readFileSync(new URL('../' + dosya, import.meta.url), 'utf8');
    const mobil = html.slice(html.indexOf('<nav class="mobile-nav"'));
    assert.deepEqual([...mobil.matchAll(/href="(?:\.\.?\/)([^"]*)"/g)].map(m => m[1]).slice(0, 4), ['', 'kart/', 'kemt/', 'avci/'], dosya);
  }
  const ana = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.deepEqual([...ana.matchAll(/class="panel tool-card" href="\.\/([^"]+)"/g)].map(m => m[1]), ['kart/', 'kemt/', 'avci/']);
});

test('yan menü telefonda gizli olduğu için üst satırdaki “sawmua” ana sayfaya götürür', () => {
  for (const dosya of SAYFALAR.slice(1)) {
    const html = readFileSync(new URL('../' + dosya, import.meta.url), 'utf8');
    assert.match(html, /<p class="breadcrumb"><a href="\.\.\/">sawmua<\/a> \/ [^<]+<\/p>/, dosya);
  }
});
