// THE JOURNEY's strip: one ride (ride.cjs) laid out still by still and counted.
//   node Temp/JOURNEY/strip.cjs <the ride's own folder> <docs/lanes/journey/rides/date-time> [--before <last ride's folder>]
//   node Temp/JOURNEY/strip.cjs --again <ride's folder>      its marks written in (marks.tsv: from, to, mark, why; THE VIEW's, never ours): strips and the mark column anew, every number as it was
// strip-1.png ... (still, number, stretch, how far off; under it the mark), rolls.tsv, errors.txt; with --before beside.png, the old mark under the new still; the stills themselves in stills/ (the next ride is laid beside them, each still beside the one from the nearest to its place).
const fs = require('node:fs'), path = require('node:path'), sharp = require('sharp');
const arg = (n, or) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : or), before = arg('--before', null), again = arg('--again', null);
const [W, H] = [600, 323], HEAD = 'roll\tstretch\tdistance\tlit\tchanges\tcounted\tmark\tstill';
const INKS = { 'as it shall be': '#2e8b57', nearly: '#8a7a1e', 'not yet': '#a8501e', black: '#111' };
const safe = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const raw = (f) => sharp(f).removeAlpha().raw().toBuffer();
/** Cells of a hundred that stand out from the ground. The ground: the colour most of the dark cells have (the deep web's isn't black); where none is as common as one cell in ten, black. */
const lit = (a) => {
  const many = new Map(), lum = (i) => 0.3 * a[i] + 0.59 * a[i + 1] + 0.11 * a[i + 2];
  for (let i = 0; i < a.length; i += 3) if (lum(i) < 26) { const k = ((a[i] >> 2) << 16) | ((a[i + 1] >> 2) << 8) | (a[i + 2] >> 2); many.set(k, (many.get(k) ?? 0) + 1); }
  const [k, n] = [...many].sort((x, y) => y[1] - x[1])[0] ?? [0, 0], g = n < W * H * 0.1 ? [0, 0, 0] : [16, 8, 0].map((s) => ((k >> s) & 255) * 4 + 2);
  let out = 0;
  for (let i = 0; i < a.length; i += 3) if (lum(i) >= 8 && Math.max(Math.abs(a[i] - g[0]), Math.abs(a[i + 1] - g[1]), Math.abs(a[i + 2] - g[2])) > 9) out += 1;
  return (100 * out) / (W * H);
};
/** Cells of a hundred that differ by more than 8 steps of 255 in any colour. */
const differ = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 3) if (Math.abs(a[i] - b[i]) > 8 || Math.abs(a[i + 1] - b[i + 1]) > 8 || Math.abs(a[i + 2] - b[i + 2]) > 8) n += 1; return (100 * n) / (W * H); };
module.exports = { differ, lit, raw };
const text = (w, h, inner) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" font-family="DejaVu Sans, Arial, sans-serif">${inner}</svg>`);
/** Tiles laid in rows of `across`, `rows` to a file. */
async function sheets(to, name, tiles, tw, th, across, rows) {
  const made = [];
  for (const f of fs.readdirSync(to)) if (new RegExp(`^${name}-\\d+\\.png$`).test(f)) fs.rmSync(path.join(to, f));
  for (let s = 0; s * across * rows < tiles.length; s += 1) {
    const its = tiles.slice(s * across * rows, (s + 1) * across * rows), high = Math.ceil(its.length / across) * th, file = `${name}-${s + 1}.png`;
    await sharp({ create: { width: tw * across, height: high, channels: 3, background: '#26262b' } }).composite(its.flatMap((t, i) => t.map((one) => ({ ...one, left: (i % across) * tw + one.left, top: Math.floor(i / across) * th + one.top })))).png({ palette: true, colours: 128 }).toFile(path.join(to, file));
    made.push(file);
  }
  return made;
}
/** The marks of a ride by the number in its strip. */
function marksOf(folder) {
  const f = path.join(folder, 'marks.tsv'), out = new Map();
  if (fs.existsSync(f)) for (const line of fs.readFileSync(f, 'utf8').trim().split('\n').slice(1)) { const [a, b, mark, why = ''] = line.split('\t'); for (let i = Number(a); i <= Number(b); i += 1) out.set(i, { mark, why }); }
  return out;
}
const markBox = (w, m, first = '') => `<rect x="4" y="4" width="${w - 8}" height="22" fill="${m ? INKS[m.mark] ?? '#555' : 'none'}" stroke="#777"/>${m ? `<text x="9" y="19" font-size="11" fill="#fff"><tspan font-weight="bold">${safe(first + m.mark)}</tspan>  ${safe(m.why.length > (w > 350 ? 48 : 33) ? `${m.why.slice(0, w > 350 ? 47 : 32)}…` : m.why)}</text>` : ''}`;
/** `rows`: { stretch, far, counted, file (null: lost) }. */
async function strip(to, rows) {
  const marks = marksOf(to), tiles = [];
  for (const [i, s] of rows.entries()) {
    const red = s.counted.includes('CUT');
    tiles.push([
      { input: text(320, 34, `${red ? '<rect width="320" height="34" fill="#c22"/>' : ''}<text x="6" y="14" font-size="12" font-weight="bold" fill="#fff">${i}  ${safe(s.stretch)}</text><text x="6" y="29" font-size="11" fill="#ddd">${safe(s.far)}</text><text x="314" y="14" font-size="12" font-weight="bold" text-anchor="end" fill="${red ? '#fff' : '#fc4'}">${s.counted}</text>`), left: 0, top: 0 },
      { input: s.file === null ? text(312, 168, '<rect width="312" height="168" fill="#444"/><text x="156" y="88" font-size="12" fill="#fff" text-anchor="middle">lost: the next still had its name</text>') : await sharp(s.file).resize(312, 168).png().toBuffer(), left: 4, top: 36 },
      { input: text(320, 32, markBox(320, marks.get(i))), left: 0, top: 204 },
    ]);
  }
  return { made: await sheets(to, 'strip', tiles, 320, 236, 5, 8), marks };
}
/** A ride's rows as they stand in its rolls.tsv, each with its still. The first two rides' stills are named by roll alone, so where two were taken after one roll the first is gone (or beside it as `-first`). */
function rowsOf(folder) {
  const lines = fs.readFileSync(path.join(folder, 'rolls.tsv'), 'utf8').replace(/\n+$/, '').split('\n').slice(1).map((l) => l.split('\t')), at = (f) => path.join(folder, 'stills', f), has = (f) => (fs.existsSync(at(f)) ? at(f) : null);
  let [part, roll, inGalaxy, cuts] = ['in', -1, 0, 0];
  const PLACE = /^under-out-(\d+)\.webp$/;
  const names = fs.existsSync(path.join(folder, 'stills')) ? fs.readdirSync(path.join(folder, 'stills')) : [], outs = names.map((f) => PLACE.exec(f)).filter((m) => m !== null).map((m) => Number(m[1])).sort((a, b) => a - b);
  let k = 0;
  return lines.map(([, stretch, far, lit_, changes, counted, mark, still]) => {
    const row = { stretch, far, lit: lit_, changes, counted, mark };
    if (still !== undefined) return { ...row, name: still, file: still === '' ? null : has(still) };
    if (counted.includes('CUT') && part !== 'under') { part = part === 'in' ? 'out' : 'under'; roll = -1; cuts = 0; }
    else if (counted.includes('CUT')) cuts += 1;
    if (stretch.startsWith('out: ')) { const r = outs[Math.min(k, outs.length - 1)]; k += 1; return { ...row, name: `under-out-${r}.webp`, file: has(`under-out-${r}.webp`) }; }
    if (stretch === 'among the arms') inGalaxy += 1;
    const twice = part === 'under' && (inGalaxy === 2 && stretch === 'among the arms' || (counted.includes('CUT') && cuts === 1));
    if (!twice) roll += 1;
    const leg = part === 'under' ? 'down' : 'in';
    return { ...row, plain: `${part}-${leg}-${roll}`, twice };
  }).map((row, i, all) => {
    if (row.plain === undefined) return row;
    // (Of two under one name the second is there.)
    const second = all[i + 1]?.twice === true && all[i + 1].plain === row.plain, name = second ? `${row.plain}-first.webp` : `${row.plain}.webp`;
    return { ...row, name, file: has(name) };
  });
}
/** Where a still was taken, as a measure and a number on the logarithm: how two rides are laid beside each other, for no two need the same rolls to a place. `wide`: how wide the map was told to be (93 billion light-years in the first two rides). */
function placeOf({ stretch, far }, wide) {
  const way = stretch.startsWith('out: ') ? 'out' : 'in', m = /^([\d.]+) ?(million ly wide|billion ly wide|maps wide|x the system off|radii off|km up|m up)$/.exec(far);
  if (far === 'the whole map') return { of: `${way} map`, at: 0 };
  if (m === null) return null;
  const n = Number(m[1]);
  if (m[2].endsWith('ly wide')) return { of: `${way} map`, at: Math.log((n * (m[2][0] === 'm' ? 1e6 : 1e9)) / wide) };
  if (m[2].endsWith('m up')) return { of: `${way} up`, at: Math.log(n * (m[2][0] === 'k' ? 1000 : 1)) };
  return { of: `${way} ${m[2]}`, at: Math.log(n) };
}
const write = (to, rows, marks) => fs.writeFileSync(path.join(to, 'rolls.tsv'), [HEAD, ...rows.map((s, i) => [i, s.stretch, s.far, s.lit, s.changes, s.counted, marks.get(i)?.mark ?? '', s.file === null ? '' : s.name].join('\t'))].join('\n') + '\n');

async function anew(folder) {
  const rows = rowsOf(folder);
  const { made, marks } = await strip(folder, rows);
  write(folder, rows, marks);
  console.log(made.join(' '), `| ${rows.length} rows, ${marks.size} marked, ${rows.filter((r) => r.file === null).length} stills lost`);
}

async function fresh(from, to) {
  fs.mkdirSync(path.join(to, 'stills'), { recursive: true });
  const ride = JSON.parse(fs.readFileSync(path.join(from, 'ride.json'), 'utf8')), all = ride.stills;
  let next = await raw(path.join(from, all[0].file));
  for (const [i, s] of all.entries()) {
    const cells = next, after = all[i + 1];
    next = after === undefined ? null : await raw(path.join(from, after.file));
    const l = lit(cells), goes = next === null ? null : differ(cells, next), one = after !== undefined && after.part === s.part && after.roll - s.roll === 1 && after.cut === '';
    Object.assign(s, { name: s.file, stretch: s.leg === 'out' ? `out: ${s.stretch}` : s.stretch, lit: l.toFixed(1), changes: goes === null ? '' : goes.toFixed(1), counted: [s.cut, l < 3 ? 'black' : '', one && goes < 2 ? 'same' : '', s.late?.length > 0 ? 'LATE' : ''].filter(Boolean).join(' ') });
    if (fs.existsSync(path.join(to, 'stills', s.file)) && all.slice(0, i).some((o) => o.file === s.file)) throw new Error(`two stills are named ${s.file}`);
    fs.copyFileSync(path.join(from, s.file), path.join(to, 'stills', s.file));
    s.file = path.join(to, 'stills', s.name);
  }
  const { made, marks } = await strip(to, all);
  write(to, all, marks);
  fs.writeFileSync(path.join(to, 'errors.txt'), [ride].map((p) => `${p.search}: ${p.stills.length} stills; ${p.why}\n${[...new Set(p.errors)].map((e) => `  ${e}`).join('\n') || '  no error'}\n${p.stills.filter((s) => s.late?.length > 0).map((s) => `  LATE ${s.name}: ${s.late.join('; ')}\n`).join('')}${[...new Set(p.stills.flatMap((s) => s.on ?? []))].map((n) => `  ${n}: asks on for ever, so it can't tell when it is done (${p.stills.filter((s) => s.on?.includes(n)).length} stills)\n`).join('')}`).join('\n'));
  console.log(made.join(' '));
  if (before !== null) {
    // (Each still beside the nearest of the last ride that is within half a roll of its place; the first two rides' map was 93 billion light-years wide.)
    const marked = marksOf(before), pairs = [], was0 = rowsOf(before), WIDE = 93e9, wide = ride.wide;
    const old = was0.map((r, i) => ({ ...r, i, place: placeOf(r, was0.some((o) => o.name.startsWith('web-')) ? wide : WIDE) })).filter((r) => r.place !== null && r.file !== null);
    let none = 0, alike = 0;
    for (const [i, s] of all.entries()) {
      const place = placeOf(s, wide), was = place === null ? undefined : old.filter((r) => r.place.of === place.of && Math.abs(r.place.at - place.at) < 0.13).sort((a, b) => Math.abs(a.place.at - place.at) - Math.abs(b.place.at - place.at))[0];
      if (was === undefined) { none += 1; continue; }
      const by = differ(await raw(was.file), await raw(s.file));
      if (by <= 10) { alike += 1; continue; }
      pairs.push([
        { input: text(400, 22, `<text x="6" y="15" font-size="10.5" font-weight="bold" fill="#fff">${was.i} → ${i}  ${safe(s.stretch)}, ${safe(s.far)}: ${by.toFixed(0)} in 100</text>`), left: 0, top: 0 },
        { input: await sharp(was.file).resize(392, 211).png().toBuffer(), left: 4, top: 22 },
        { input: await sharp(s.file).resize(392, 211).png().toBuffer(), left: 4, top: 237 },
        { input: text(400, 32, markBox(400, marked.get(was.i), 'was: ')), left: 0, top: 448 },
      ]);
    }
    console.log((await sheets(to, 'beside', pairs, 400, 482, 4, 5)).join(' '), `| ${pairs.length} differ, ${alike} are alike, ${none} have none before`);
  }
  const by = new Map();
  for (const s of all) { const k = s.leg === 'out' ? 'out again' : s.stretch, v = by.get(k) ?? { stills: 0, black: 0, same: 0, CUT: 0, LATE: 0 }; v.stills += 1; for (const c of ['black', 'same', 'CUT', 'LATE']) if (s.counted.includes(c)) v[c] += 1; by.set(k, v); }
  for (const [k, v] of by) console.log(k.padEnd(18), JSON.stringify(v));
  console.log(`${all.length} stills, ${all.filter((s) => s.counted.includes('black')).length} black, ${all.filter((s) => s.counted.includes('LATE')).length} late`);
}
if (require.main === module) (again !== null ? anew(again) : fresh(...process.argv.slice(2))).catch((e) => { console.log(e.stack); process.exit(1); });
