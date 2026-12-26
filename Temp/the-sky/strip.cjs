/**
 * The strips of THE SKY's ride: every still of a ride, in order, with its number, its stretch and how much of it is lit; and beside the last ride, the last one above and this one below, matched by stretch and by how far in one is.
 *   node Temp/the-sky/strip.cjs <ride folder> <out.png> [<last ride's folder>]
 * Written in pieces of 5 across: <out>-1.png, -2.png ... at most 1,600 wide. Prints what can be counted: rolls in each stretch, the stills nearly black, the rolls that change nothing.
 */
const fs = require('node:fs'), path = require('node:path'), sharp = require('sharp');
const [now, out, last] = process.argv.slice(2);
const read = (dir) => JSON.parse(fs.readFileSync(path.join(dir, 'stills.json'), 'utf8')).stills.map((s) => ({ ...s, dir }));
const [ACROSS, TW, TH, HEAD, ROWS] = [5, 320, 172, 16, 8];
const label = (s, who) => `${who}${s.n} ${s.leg} lit ${(100 - s.black).toFixed(1)} change ${s.change ?? '-'}`;
async function tile(s, who) {
  const text = Buffer.from(`<svg width="${TW}" height="${HEAD}"><rect width="100%" height="100%" fill="#222"/><text x="3" y="12" font-family="monospace" font-size="10" fill="#ddd">${label(s, who)}</text></svg>`);
  const picture = await sharp(path.join(s.dir, s.file)).resize(TW, TH, { kernel: 'lanczos3' }).png().toBuffer();
  return sharp({ create: { width: TW, height: TH + HEAD, channels: 3, background: '#000' } }).composite([{ input: text, left: 0, top: 0 }, { input: picture, left: 0, top: HEAD }]).png().toBuffer();
}
async function sheet(rows, file) {
  const parts = [];
  for (let y = 0; y < rows.length; y += 1) for (let x = 0; x < rows[y].length; x += 1) if (rows[y][x] !== null) parts.push({ input: rows[y][x], left: x * TW, top: y * (TH + HEAD) });
  await sharp({ create: { width: ACROSS * TW, height: rows.length * (TH + HEAD), channels: 3, background: '#000' } }).composite(parts).png().toFile(file);
}
(async () => {
  const mine = read(now), rows = [];
  const count = (list, who) => {
    const legs = {}; for (const s of list) (legs[s.leg] ??= []).push(s);
    console.log(who, Object.entries(legs).map(([l, a]) => `${l} ${a.length}`).join(' · '));
    console.log(`  black (under 3 lit of 100): ${list.filter((s) => s.black > 97).map((s) => s.n).join(' ') || 'none'}`);
    console.log(`  same (nothing changes on a roll): ${list.filter((s, i) => i > 0 && s.change !== null && s.change < 0.3).map((s) => s.n).join(' ') || 'none'}`);
  };
  count(mine, 'this ride:');
  if (last === undefined) for (let i = 0; i < mine.length; i += ACROSS) rows.push(await Promise.all(mine.slice(i, i + ACROSS).map((s) => tile(s, ''))));
  else {
    // By stretch, and in each stretch by the share of its way: two rides need not take the same number of rolls.
    const theirs = read(last); count(theirs, 'last ride:');
    for (const leg of [...new Set([...mine, ...theirs].map((s) => s.leg))]) {
      const [a, b] = [theirs.filter((s) => s.leg === leg), mine.filter((s) => s.leg === leg)], n = Math.max(a.length, b.length);
      const at = (l, i) => (l.length === 0 ? null : l[n === 1 ? 0 : Math.round((i * (l.length - 1)) / (n - 1))]);
      for (let i = 0; i < n; i += ACROSS) for (const [l, who] of [[a, 'last '], [b, 'NOW ']]) rows.push(await Promise.all([0, 1, 2, 3, 4].map((k) => (i + k < n && at(l, i + k) ? tile(at(l, i + k), who) : null))));
    }
  }
  const base = out.replace(/\.png$/, '');
  for (let i = 0; i * ROWS < rows.length; i += 1) await sheet(rows.slice(i * ROWS, (i + 1) * ROWS), `${base}-${i + 1}.png`);
  console.log(`${Math.ceil(rows.length / ROWS)} pieces: ${base}-*.png`);
})();
