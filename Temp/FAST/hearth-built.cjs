/* What the BUILD left of HEARTH's sums: every piece of built code that holds the gas, and in it every power and built-in sum, with what stands round it. node hearth-built.cjs */
'use strict';
const fs = require('node:fs'), path = require('node:path'), files = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(d, e.name)) : /\.js$/.test(e.name) ? [path.join(d, e.name)] : []));
// The gas file by its crowd's own numbers next to the 0.055 they go with; its sums by their logarithm's and sine's numbers.
const SUMS = /\*\*|Math\.(?:sin|cos|tan|exp|expm1|log|log2|log10|log1p|pow|tanh|sinh|cosh|atan2?|asin|acos|hypot|cbrt)\b/g;
for (const f of files(path.join(process.cwd(), '.next/static'))) { const t = fs.readFileSync(f, 'utf8'); if (!/\.055\)\s*\+\s*911|911/.test(t) || !t.includes('374761393') || !/\.055/.test(t)) continue;
  const a = t.search(/\.055\)\s*\+\s*911/), from = a < 0 ? 0 : a, before = t.lastIndexOf('"use strict"', from), around = t.slice(Math.max(0, from - 9000), from + 16000), all = [...t.matchAll(SUMS)].map((m) => m[0]), near = [...around.matchAll(SUMS)].map((m) => `${m[0]} in ...${around.slice(Math.max(0, m.index - 46), m.index + 34).replace(/\s+/g, ' ')}...`); void before;
  console.log(`BUILT ${path.basename(f)} (${(t.length / 1024).toFixed(0)} KB): ${all.length} powers and built-in sums in the whole piece; round the gas itself ${near.length}`); for (const n of near.slice(0, 40)) console.log(`BUILT   ${n}`); }
