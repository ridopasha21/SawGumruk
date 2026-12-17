// Intersect reviewed rules with the legal 12-digit rows from the local TGTC index.
import { readFileSync, writeFileSync } from 'node:fs';
import { IV_ROWS, VAT_ROWS } from '../data/ithalat-otv-kdv.js';
const prefixes = [...IV_ROWS,...VAT_ROWS].flatMap(([codes])=>codes.split(' '));
const codes = Array.from({length:10},(_,i)=>JSON.parse(readFileSync(new URL('../data/tgtc/'+i+'.json',import.meta.url))))
  .flat().map(([code])=>code).filter(code=>/^\d{12}$/.test(code) && prefixes.some(p=>code.startsWith(p)));
const packed = [...new Set(codes)].sort().join(' ');
writeFileSync(new URL('../data/ithalat-otv-kdv-kodlari.js',import.meta.url),
  '// Generated from data/tgtc with scripts/export-ithalat-otv-kdv-kodlari.mjs. Do not edit.\nexport const CODES = '+JSON.stringify(packed)+';\n');
