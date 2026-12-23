// The meter's numbers as a table: node Temp/ground-styles/table.cjs <folder>
const fs = require('node:fs');
const dir = process.argv[2];
const V = ['green-low', 'sand-low', 'green-high', 'sand-high', 'green-orbit', 'sand-orbit'];
console.log(`| # | ${V.join(' | ')} |\n|---|${V.map(() => '---|').join('')}`);
for (let n = 1; n <= 13; n += 1) console.log(`| ${n} | ${V.map((v) => { const g = JSON.parse(fs.readFileSync(`${dir}/${v}-${n}.json`, 'utf8')); return `${g.next} / ${g.moved}`; }).join(' | ')} |`);
