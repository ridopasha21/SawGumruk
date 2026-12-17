// data/tgtc (2026 TGTC, 10781 sayılı Karar) içindeki bütün 12 haneli GTİP'leri paketler.
// ÖTV/KDV otomatik oranı yalnız cetvelde gerçekten bulunan bir koda verilir.
import { readFileSync, writeFileSync } from 'node:fs';
const codes = [...new Set(Array.from({length:10},(_,i)=>JSON.parse(readFileSync(new URL('../data/tgtc/'+i+'.json',import.meta.url))))
  .flat().map(([code])=>code).filter(code=>/^\d{12}$/.test(code)))].sort();
const groups = new Map();
for (const c of codes) { const k=c.slice(0,4); if(!groups.has(k))groups.set(k,[]); groups.get(k).push(c.slice(4)); }
const packed = [...groups].map(([k,v])=>k+':'+v.join(',')).join('|');
writeFileSync(new URL('../data/tgtc-kodlari.js',import.meta.url),
  '// scripts/export-tgtc-kodlari.mjs ile data/tgtc dosyalarından üretilir. Elle düzenlemeyin.\n'+
  '// '+codes.length+' adet 12 haneli GTİP (2026 TGTC).\nexport const TGTC_KODLARI = '+JSON.stringify(packed)+';\n');
console.log(codes.length, 'kod', packed.length, 'karakter');
