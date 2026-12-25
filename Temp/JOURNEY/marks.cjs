// THE JOURNEY's marks laid into a ride: node Temp/JOURNEY/marks.cjs <ride's folder> <a list: rolls (`3` or `4 to 9`), mark, why, whose>
// Writes marks.tsv, fills the column `mark` of rolls.tsv, refuses a roll with no mark or two, and counts them, in and out apart.
const fs = require('node:fs'), path = require('node:path'), [dir, list] = process.argv.slice(2);
const rows = fs.readFileSync(list, 'utf8').trim().split('\n').map((l) => l.split('\t')), of = new Map(), WORDS = ['as it shall be', 'nearly', 'not yet', 'black'];
for (const [rolls, mark] of rows) { const [a, b = a] = rolls.split(' to ').map(Number); if (!WORDS.includes(mark)) throw new Error(`no such mark: ${mark}`); for (let i = a; i <= b; i += 1) { if (of.has(i)) throw new Error(`${i} is marked twice`); of.set(i, mark); } }
const file = path.join(dir, 'rolls.tsv'), [head, ...lines] = fs.readFileSync(file, 'utf8').trim().split('\n'), at = head.split('\t').indexOf('mark'), n = { in: {}, out: {} };
const out = lines.map((l) => { const c = l.split('\t'), mark = of.get(Number(c[0])); if (mark === undefined) throw new Error(`${c[0]} has no mark`); c[at] = mark; const leg = c[1].startsWith('out: ') ? 'out' : 'in'; n[leg][mark] = (n[leg][mark] ?? 0) + 1; return c.join('\t'); });
fs.writeFileSync(file, [head, ...out].join('\n') + '\n');
fs.writeFileSync(path.join(dir, 'marks.tsv'), ['rolls\tmark\twhy\twhose', ...rows.map((r) => r.join('\t'))].join('\n') + '\n');
for (const leg of ['in', 'out']) { const all = Object.values(n[leg]).reduce((a, b) => a + b, 0); console.log(leg, all, WORDS.map((w) => `${w} ${n[leg][w] ?? 0} (${Math.round((100 * (n[leg][w] ?? 0)) / all)})`).join(', ')); }
