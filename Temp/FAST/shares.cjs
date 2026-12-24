/* Shares of a .cpuprofile by function, own time: node Temp/FAST/shares.cjs <folder> [top] */
'use strict';
const fs = require('node:fs'), dir = process.argv[2], own = new Map(); let all = 0;
for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.cpuprofile'))) { const p = JSON.parse(fs.readFileSync(`${dir}/${f}`)), by = new Map(p.nodes.map((n) => [n.id, n])); p.samples.forEach((id, k) => { const n = by.get(id).callFrame, d = p.timeDeltas[k]; if (/idle|program|root/.test(n.functionName) || /node:internal/.test(n.url)) return; const key = `${n.functionName || '(nameless)'}:${n.lineNumber + 1}`; own.set(key, (own.get(key) ?? 0) + d); all += d; }); }
for (const [k, v] of [...own].sort((a, b) => b[1] - a[1]).slice(0, Number(process.argv[3] ?? 32))) console.log(`${((100 * v) / all).toFixed(1).padStart(5)}  ${k}`);
