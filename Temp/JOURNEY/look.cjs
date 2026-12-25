// THE JOURNEY's stills to be looked at in full size, six to a sheet (1,200 wide), each with its number and what it says of itself; or, `--before <last ride's folder>`, that ride's still of the same place beside each (left then, right now), three pairs to a sheet.
//   node Temp/JOURNEY/look.cjs <ride's folder>/all <first> <last> <where to> [--before docs/lanes/journey/rides/...]
const fs = require('node:fs'), path = require('node:path'), sharp = require('sharp');
const [from, a, b, to] = process.argv.slice(2), at = process.argv.indexOf('--before'), before = at < 0 ? null : process.argv[at + 1];
const { stills } = JSON.parse(fs.readFileSync(path.join(from, 'part.json'), 'utf8')), [W, H, HEAD] = [600, 323, 20];
const text = (t) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${HEAD}" font-family="DejaVu Sans, Arial, sans-serif"><text x="6" y="15" font-size="12" fill="#fff">${String(t).replace(/[&<>]/g, ' ')}</text></svg>`);
/** A place as one number, leg by leg, so that the still of another ride nearest to it can be found. */
const place = (leg, stretch, far) => { const m = /([\d.]+) ?(billion|million|km up|m up)?/.exec(far), v = m === null ? 1 : Number(m[1]) * ({ billion: 1000, 'km up': 1000 }[m[2]] ?? 1); return [`${leg}|${/maps wide|whole map|ly wide|system off|cell|radii|up$/.exec(far)?.[0] ?? '?'}`, Math.log(Math.max(1e-6, v))]; };
(async () => {
  let was = null;
  if (before !== null) { const files = fs.readdirSync(path.join(before, 'stills')); was = fs.readFileSync(path.join(before, 'rolls.tsv'), 'utf8').trim().split('\n').slice(1).map((l) => l.split('\t')).map(([n, s, far]) => ({ n, far, file: path.join(before, 'stills', files.find((f) => f.startsWith(`${n.padStart(3, '0')}-`))), at: place(s.startsWith('out: ') ? 'out' : 'down', s, far) })); }
  const tiles = [];
  for (let i = Number(a); i <= Math.min(Number(b), stills.length - 1); i += 1) {
    const s = stills[i], now = { head: `${i}  ${s.leg === 'out' ? 'out: ' : ''}${s.stretch}, ${s.far} ${s.cut}${s.late ? ` LATE ${s.late}` : ''}  ${s.mb} MB`, file: path.join(from, s.file) };
    if (was !== null) { const [k, v] = place(s.leg, s.stretch, s.far), o = was.filter((x) => x.at[0] === k).sort((p, q) => Math.abs(p.at[1] - v) - Math.abs(q.at[1] - v) || Math.abs(p.n - i) - Math.abs(q.n - i))[0]; tiles.push(o === undefined ? { head: 'ride before: none' } : { head: `ride before: ${o.n}, ${o.far}`, file: o.file }); }
    tiles.push(now);
  }
  fs.mkdirSync(to, { recursive: true });
  for (let s = 0; s * 6 < tiles.length; s += 1) {
    const its = tiles.slice(s * 6, s * 6 + 6), name = path.join(to, `${String(Number(a) + s * (was === null ? 6 : 3)).padStart(3, '0')}.png`);
    await sharp({ create: { width: W * 2 + 4, height: Math.ceil(its.length / 2) * (H + HEAD), channels: 3, background: '#303036' } }).composite((await Promise.all(its.map(async (t, i) => [{ input: text(t.head), left: (i % 2) * (W + 4), top: Math.floor(i / 2) * (H + HEAD) }, ...(t.file === undefined ? [] : [{ input: await sharp(t.file).png().toBuffer(), left: (i % 2) * (W + 4), top: Math.floor(i / 2) * (H + HEAD) + HEAD }])]))).flat()).png().toFile(name);
    console.log(name);
  }
})();
