// THE JOURNEY's strip: the parts of one ride (ride.cjs) laid one behind another and counted.
//   node Temp/JOURNEY/strip.cjs <folder of the parts> <docs/lanes/journey/rides/date-time> [--before <last ride's folder>] [--stills]
// Each still is kept under its number in the strip (`083-under-down-41.webp`); a second one of the same roll (before and after a CUT) has a b behind it. `--name top`: another strip in the same folder (top-1.png, top-rolls.tsv, top-stills/): ride 3b.
// strip-1.png ... (still, number, stretch, how far off; under it room for one mark), rolls.tsv, errors.txt; with --before beside.png; the stills themselves are kept in stills/ (the next ride is laid beside them).
const fs = require('node:fs'), path = require('node:path'), sharp = require('sharp');
const [from, to] = process.argv.slice(2), arg = (n, or) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : or), before = arg('--before', null), NAME = arg('--name', ''), as = (n) => (NAME === '' ? n : `${NAME}-${n}`);
const [W, H] = [600, 323], ORDER = NAME === '' ? ['all', 'in', 'out', 'under'] : [NAME], STILLS = as('stills');
const safe = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const raw = (f) => sharp(f).removeAlpha().raw().toBuffer();
/** Cells of a hundred brighter than 24 of 255: a veil just over the ground is no light (FEEDBACK.md, 18:09Z; till ride 3 it was 8). Under 3 a still is `black`. */
const lit = (a) => { let n = 0; for (let i = 0; i < a.length; i += 3) if (0.3 * a[i] + 0.59 * a[i + 1] + 0.11 * a[i + 2] > 24) n += 1; return (100 * n) / (W * H); };
/** Cells of a hundred that differ by more than 8 steps of 255 in any colour. */
const differ = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 3) if (Math.abs(a[i] - b[i]) > 8 || Math.abs(a[i + 1] - b[i + 1]) > 8 || Math.abs(a[i + 2] - b[i + 2]) > 8) n += 1; return (100 * n) / (W * H); };
const text = (w, h, inner) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" font-family="DejaVu Sans, Arial, sans-serif">${inner}</svg>`);
/** Tiles laid in rows of `across`, `rows` to a file. */
async function sheets(name, tiles, tw, th, across, rows) {
  const made = [];
  for (let s = 0; s * across * rows < tiles.length; s += 1) {
    const its = tiles.slice(s * across * rows, (s + 1) * across * rows), high = Math.ceil(its.length / across) * th, file = `${name}-${s + 1}.png`;
    await sharp({ create: { width: tw * across, height: high, channels: 3, background: '#26262b' } }).composite(its.flatMap((t, i) => t.map((one) => ({ ...one, left: (i % across) * tw + one.left, top: Math.floor(i / across) * th + one.top })))).png({ palette: true, colours: 128 }).toFile(path.join(to, file));
    made.push(file);
  }
  return made;
}
(async () => {
  fs.mkdirSync(path.join(to, STILLS), { recursive: true });
  const parts = ORDER.filter((p) => fs.existsSync(path.join(from, p, 'part.json'))).map((p) => JSON.parse(fs.readFileSync(path.join(from, p, 'part.json'), 'utf8')));
  const all = [];
  // (Where the land had opened already at the still taken before it, the CUT lies there.)
  for (const p of parts) for (const [i, s] of p.stills.entries()) if (s.cut === '' && s.now?.opened === true && p.stills[i + 1]?.cut === 'CUT' && p.stills[i + 1].roll === s.roll) [s.cut, p.stills[i + 1].cut] = ['CUT', ''];
  for (const p of parts) p.stills.forEach((s, i) => all.push({ ...s, cut: s.cut || (i === 0 && all.length > 0 ? 'CUT' : ''), cells: null }));
  const ids = new Set();
  // (`hush` is an order to a helper and never answered: ride 3 took it for a question at a few stills.)
  for (const s of all) if (/^helpers: hush( \+ hush)*$/.test(s.late ?? '')) s.late = '';
  const rows = ['roll\tstretch\tdistance\tlit\tchanges\tcounted\tmark\twaited\tmissing\tmoves\tstand\tmemory'], tiles = [];
  for (const s of all) s.cells = await raw(path.join(from, s.part, s.file));
  for (const [i, s] of all.entries()) {
    const next = all[i + 1];
    s.id = `${s.part}-${s.leg}-${s.roll}`; while (ids.has(s.id)) s.id += 'b'; ids.add(s.id); s.lit = lit(s.cells);
    s.goes = next === undefined ? null : differ(s.cells, next.cells);
    const one = next !== undefined && next.part === s.part && next.roll - s.roll === 1 && next.cut === '';
    s.counted = [s.cut, s.lit < 3 ? 'black' : '', s.late ? 'LATE' : '', one && s.goes < 2 ? 'same' : ''].filter(Boolean).join(' ');
    rows.push([i, s.leg === 'out' ? `out: ${s.stretch}` : s.stretch, s.far, s.lit.toFixed(1), s.goes === null ? '' : s.goes.toFixed(1), s.counted, '', s.waited === undefined ? '' : (s.waited / 1000).toFixed(1), s.late ?? '', s.moves ?? '', s.now?.web?.stand ? JSON.stringify(s.now.web.stand, (k, v) => (typeof v === 'number' ? Number(v.toPrecision(8)) : v)) : '', s.mb ?? ''].join('\t'));
    fs.copyFileSync(path.join(from, s.part, s.file), path.join(to, STILLS, `${String(i).padStart(3, '0')}-${s.id}.webp`));
    const red = s.cut !== '';
    tiles.push([
      { input: text(320, 34, `${red ? '<rect width="320" height="34" fill="#c22"/>' : ''}<text x="6" y="14" font-size="12" font-weight="bold" fill="#fff">${i}  ${safe(s.leg === 'out' ? `out: ${s.stretch}` : s.stretch)}</text><text x="6" y="29" font-size="11" fill="#ddd">${safe(s.far)}</text><text x="314" y="14" font-size="12" font-weight="bold" text-anchor="end" fill="${red ? '#fff' : '#fc4'}">${s.counted}</text>`), left: 0, top: 0 },
      { input: await sharp(path.join(from, s.part, s.file)).resize(312, 168).png().toBuffer(), left: 4, top: 36 },
      { input: text(320, 32, '<rect x="4" y="4" width="312" height="22" fill="none" stroke="#777"/>'), left: 0, top: 204 },
    ]);
  }
  fs.writeFileSync(path.join(to, as('rolls.tsv')), rows.join('\n') + '\n');
  fs.writeFileSync(path.join(to, as('errors.txt')), parts.map((p) => `${p.part} (${p.search}): ${p.stills.length} stills; ${p.why}\n${[...new Set(p.errors)].map((e) => `  ${e}`).join('\n') || '  no error'}\n`).join('\n'));
  console.log(await sheets(NAME || 'strip', tiles, 320, 236, 5, 8));
  if (before !== null) {
    // (Ride 3 went by other parts, so its rolls have other names: where there is none of the same name, the one of the same leg nearest in place is laid beside it, if it is within three quarters of a roll or so. `beside.tsv` says which, for every roll.)
    const place = (leg, stretch, far) => {
      const m = /([\d.]+) (billion|million)?/.exec(far), v = m === null ? NaN : Number(m[1]) * (m[2] === 'billion' ? 1000 : 1), l = leg === 'out' ? 'o' : 'i';
      if (/maps wide/.test(far)) return [`${l}maps`, Math.log(v)];
      if (/the whole map/.test(far)) return [`${l}map`, 0];
      if (/ly wide/.test(far)) return [/^in the web|web behind web/.test(stretch) ? `${l}deep` : `${l}ly`, Math.log(v)];
      if (/system off/.test(far)) return [`${l}sun`, Math.log(v)];
      if (/not yet a cell/.test(far)) return [`${l}cell`, 0];
      if (/radii off/.test(far)) return [`${l}radii`, Math.log(v)];
      if (/ (km|m) up/.test(far)) return [`${l}up`, Math.log(v * (/ km/.test(far) ? 1000 : 1))];
      return ['?', 0];
    };
    const files = fs.readdirSync(path.join(before, 'stills')), was = fs.readFileSync(path.join(before, 'rolls.tsv'), 'utf8').trim().split('\n').slice(1).map((l) => l.split('\t')).map(([n, stretch, far, li]) => ({ n: Number(n), lit: Number(li), file: files.find((f) => f.startsWith(`${String(n).padStart(3, '0')}-`)), at: place(stretch.startsWith('out: ') ? 'out' : 'in', stretch.replace('out: ', ''), far) }));
    // (A galaxy seen whole and a sun among its arms are both told in widths of a system: between them the number leaps, and from there on it is another stretch.)
    const twice = (list) => { let last = null, part = ''; for (const it of list) { if (!/sun$/.test(it.at[0])) { last = null; part = ''; continue; } if (last !== null && Math.abs(it.at[1] - last) > 1.5) part = ' among'; last = it.at[1]; it.at = [it.at[0] + part, it.at[1]]; } return list; };
    twice(was); for (const s of all) s.at = place(s.leg, s.stretch, s.far); twice(all);
    const pairs = [], table = ['roll\tstretch\tdistance\tlit\tcounted\tthe last ride\'s roll\tlit then\tdiffer'];
    let gone = 0, apart = 0;
    const seen = {};
    for (const [i, s] of all.entries()) {
      const [kind, v] = s.at, likely = was.filter((o) => o.at[0] === kind && Math.abs(o.at[1] - v) < (s.leg === 'out' ? 0.7 : 0.35));
      let o = likely.sort((a, b) => Math.abs(a.at[1] - v) - Math.abs(b.at[1] - v))[0];
      // (Places told alike, roll after roll: in their order.)
      if (/map$|cell$/.test(kind)) { seen[kind] = (seen[kind] ?? -1) + 1; o = likely.sort((a, b) => a.n - b.n)[Math.min(seen[kind], likely.length - 1)]; }
      const words = [i, s.leg === 'out' ? `out: ${s.stretch}` : s.stretch, s.far, s.lit.toFixed(1), s.counted];
      if (o === undefined || o.file === undefined) { gone += 1; table.push([...words, '', '', ''].join('\t')); continue; }
      const f = path.join(before, 'stills', o.file), then = await raw(f), by = differ(then, s.cells);
      table.push([...words, o.n, lit(then).toFixed(1), by.toFixed(0)].join('\t'));
      if (by <= 10) continue;
      apart += 1;
      pairs.push([{ input: text(400, 22, `<text x="6" y="15" font-size="12" font-weight="bold" fill="#fff">${i} (below), ${safe(s.stretch)}, ${safe(s.far)}; ${o.n} (above)</text>`), left: 0, top: 0 }, { input: await sharp(f).resize(392, 211).png().toBuffer(), left: 4, top: 22 }, { input: await sharp(path.join(from, s.part, s.file)).resize(392, 211).png().toBuffer(), left: 4, top: 237 }]);
    }
    fs.writeFileSync(path.join(to, as('beside.tsv')), table.join('\n') + '\n');
    console.log(await sheets(as('beside'), pairs, 400, 454, 4, 5), `${apart} differ; ${gone} have none before`);
  }
  const by = new Map();
  for (const s of all) { const k = s.leg === 'out' ? 'out again' : s.stretch, v = by.get(k) ?? { rolls: 0, black: 0, same: 0, CUT: 0, LATE: 0 }; v.rolls += 1; for (const c of ['black', 'same', 'CUT', 'LATE']) if (s.counted.includes(c)) v[c] += 1; by.set(k, v); }
  for (const [k, v] of by) console.log(k.padEnd(18), JSON.stringify(v));
  console.log(`${all.length} stills, ${all.filter((s) => s.counted.includes('black')).length} black`);
})();
