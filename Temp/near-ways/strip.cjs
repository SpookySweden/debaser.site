/** Two rides one above the other, roll by roll: node Temp/near-ways/strip.cjs <out.png> <today's folder> <new folder> <case> <way> <first roll> <every> <columns> <rows of pairs> [width, 600] */
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
const [out, a, b, which, way, first, every, cols, rows, wide = '600'] = process.argv.slice(2);
const read = (d) => new Map(JSON.parse(fs.readFileSync(path.join(d, `${which}-${way}.json`))).words.filter((w) => /^roll/.test(w.name)).map((w) => [Number(w.name.split(' ')[1]), w]));
const [A, B] = [read(a), read(b)], list = [], n = Number(cols);
const lastOf = (m) => m.get(Math.max(...m.keys()));
const say = (t, r, w) => `${t} roll ${r}${w.far ? `  ${w.far.km > 1e6 ? (w.far.km / 1e6).toFixed(1) + ' million' : Math.round(w.far.km / 1000) + ' thousand'} km` : ''}`;
for (let r = 0; r < Number(rows); r += 1) for (const [name, m, d] of [['TODAY', A, a], ['NEW', B, b]]) for (let c = 0; c < n; c += 1) { const roll = Number(first) + (r * n + c) * Number(every), w = m.get(roll) ?? lastOf(m); list.push(`${path.join(d, w.file)}=${say(name, roll, w)}`); }
execFileSync(process.execPath, [path.join(__dirname, '..', 'NEAR-WAYS', 'sheet.cjs'), out, cols, wide, ...list]);
