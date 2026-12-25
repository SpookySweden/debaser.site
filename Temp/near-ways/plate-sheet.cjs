/** Rides of plate.cjs one above the other, today's and new: node Temp/near-ways/plate-sheet.cjs <out.png> <case> <today's folder, or -> <new folder> <columns> <names: in00,in01..> */
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process');
const [out, which, a, b, cols, names] = process.argv.slice(2), list = [], all = names.split(','), n = Number(cols), sets = [[a, 'today'], [b, 'new']].filter(([d]) => d !== '-').map(([d, t]) => [d, t, JSON.parse(fs.readFileSync(path.join(d, `${which}.json`), 'utf8'))]);
for (let from = 0; from < all.length; from += n) for (const [d, t, words] of sets) for (const name of all.slice(from, from + n)) list.push(`${path.join(d, `${which}-${name}.png`)}=${t} ${words.find((one) => one.startsWith(`${name}=`)).split('=')[1].slice(0, 22)}`);
execFileSync(process.execPath, [path.join(__dirname, '..', 'NEAR-WAYS', 'sheet.cjs'), out, cols, '600', ...list]);
