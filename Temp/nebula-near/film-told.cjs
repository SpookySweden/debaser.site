/*
 * A FILM TOLD PICTURE BY PICTURE: the ride of `owner-film.cjs`, and beside each picture the truth at the same place and hour, at a quarter of the cells each way (the page brought down to the same).
 *   node Temp/nebula-near/film-told.cjs page|today|truth|told|all as=<name> [galaxy=0] [every=54] [from=2.9] [turns=38] [rest=3] [secs=20] [nth=2 (a truth for every so many pictures)] [jobs=3] [cure=<swaps file>] [worst=8]
 *   node Temp/nebula-near/film-told.cjs cut as=<name> at=9.5,10.1 [big=1] [to=<file.png>]     stills: today (if there), page, truth of those seconds, a row each
 * Kept in Temp/shots/near/told/<name>/ (raw, big: throw them away). The page's cloud alone is counted (its own sheet: no stars, no galaxy). Told: `walls`: how many of the truth's edges (red or blue over 14 apart from the next, of 255, in blocks of 4 cells) the page has; `rough`: the same of all that differs from cell to cell, however little; `coarse`: that in blocks of 8 cells, as wide as a quick picture's dots; `gave`: by how much the whole picture (galaxy and all) is brighter or darker than the one before, its mean cell by cell.
 */
const fs = require('node:fs'), path = require('node:path'), v8 = require('node:v8'), { spawn } = require('node:child_process'), { ride } = require('./ride.cjs'), { ROOT, loader } = require('../nebula-body/world.cjs'), { png } = require('../NEBULAE/png.cjs');
const [what, ...rest_] = process.argv.slice(2), opt = Object.fromEntries(rest_.map((a) => [a.slice(0, a.indexOf('=')), a.slice(a.indexOf('=') + 1)])), [w, h] = [600, 323], [qw, qh] = [150, 80];
const every = Number(opt.every ?? 54), secs = Number(opt.secs ?? 20), rest = Number(opt.rest ?? 3), nth = Number(opt.nth ?? 2), D = path.join(ROOT, 'Temp', 'shots', 'near', 'told', opt.as), file = (q) => path.join(D, q), many = secs * 30;
fs.mkdirSync(D, { recursive: true });
/** One picture of a raw film. */
const pic = (name, n) => { const f = fs.openSync(file(name), 'r'), b = Buffer.alloc(w * h * 4); fs.readSync(f, b, 0, b.length, n * b.length); fs.closeSync(f); return new Uint32Array(b.buffer, b.byteOffset, w * h); };
function page(today) {
  const film = fs.openSync(file(today ? 'today.px' : 'page.px'), 'w'), sheets = today ? null : fs.openSync(file('sheet.px'), 'w'), rows = [];
  let [n, on, turns, was] = [0, false, 0, null];
  const keep = (p) => {
    if (!on || rows.length >= many || (n += 1) % 2 !== 1) return;
    const px = Uint32Array.from(p.px, (q) => (((q & 0xffffff) === 0 ? p.env.ground : q) | 0xff000000) >>> 0);
    fs.writeSync(film, Buffer.from(px.buffer));
    let gave = 0;
    if (was !== null) for (let k = 0; k < px.length; k += 1) { const [a, b] = [px[k], was[k]]; gave += Math.abs((a & 255) - (b & 255)) + Math.abs(((a >>> 8) & 255) - ((b >>> 8) & 255)) + Math.abs(((a >>> 16) & 255) - ((b >>> 16) & 255)); }
    was = px;
    if (!today) { const s = p.Y.dustStands(w, h); fs.writeSync(sheets, Buffer.from(Uint32Array.from(s ?? new Int32Array(w * h), (q) => (((q & 0xffffff) === 0 ? p.env.ground : q) | 0xff000000) >>> 0).buffer)); }
    rows.push({ off: p.cell(p.it).off / p.it.size, turns, stands: p.Y.stagesNow(p.it.name), stood: p.Y.STANDS_NOW?.(p.it.name) ?? '', gave: gave / (3 * w * h), eye: p.eyeAt(), age: p.it.ageAt(p.hour()), on: [...p.it.on] });
  };
  const p = ride({ told: '0', galaxy: opt.galaxy ?? '0', every, stop: 0.01, past: 999, rolls: opt.turns ?? 38, thin: 7, size: `${w}x${h}`, met: today ? '' : 'near,inside', swaps: opt.cure ? require(path.resolve(opt.cure)) : [] }, (q, i) => { turns = i.n; if (i.off < Number(opt.from ?? 2.9)) on = true; }, keep);
  const v = p.L.of('knobs.ts').parseValues(p.L.of('cyclical/def.ts').CYCLICAL_DEF, { detail: 'high', minutes: 180, cell: 4 }), O = p.L.of('cyclical/dive.ts');
  for (let k = 0; k < rest * 60 && rows.length < many; k += 1) p.frame();
  while (rows.length < many) { O.omegaEngine.action(p.state, 'wheel-out', v, p.env); turns += 1; for (let k = 0; k < every; k += 1) p.frame(); }
  fs.writeFileSync(file(today ? 'today.v8' : 'page.v8'), v8.serialize({ rows, making: p.it.making, inks: p.inks, ground: p.env.ground }));
}
function truth(part, parts) {
  const { rows, making, inks, ground } = v8.deserialize(fs.readFileSync(file('page.v8'))), L = loader(ROOT), of = (f) => L.of(`starfieldplus/nebula/${f}.ts`), H = of('helper'), K = of('kept'), A = of('air'), M = of('march'), out = [], V = of('volume'), vol = V.finish(of('makers').makeNebula({ ...making, side: 96 }));
  let [tile, was, bright] = [null, '', null];
  const helper = H.makeHelper((m) => { if (m.type === 'seen') [tile] = m.tiles; }, () => 0);
  for (let n = 0; n < rows.length; n += 1) {
    if (n % nth !== 0 || (n / nth) % parts !== part) continue;
    const { eye: c, age, on } = rows[n], f = c.focal, [ww, hh] = [4 * qw / f, 4 * qh / f];
    helper.take({ type: 'look', id: 1, parts: [{ block: { name: 'true', side: 96, making }, age, on, x: c.x, y: c.y, z: c.z }], frames: [{ nx: c.fx, ny: c.fy, nz: c.fz, rx: c.rx, ry: c.ry, rz: c.rz, ux: c.ux, uy: c.uy, uz: c.uz, plane: 0, left: -ww / 2, low: -hh / 2, wide: ww, high: hh, w: qw, h: qh }], inks, long: 1, law: { near: true, inside: true, dark: false, cell: 1 / f } });
    const sheet = new Int32Array(qw * qh), stack = new Int32Array(qw * qh), off = Math.hypot(c.x, c.y, c.z);
    for (let j = 0; j < qh; j += 1) for (let i = 0; i < qw; i += 1) { const at = (qh - 1 - j) * qw + i; stack[j * qw + i] = tile.under[at] | ((tile.over[at] >>> 24) << 24); }
    const word = `${age} ${on.join()}`;
    if (word !== was) { V.finish(V.lightVolume(vol, age, (k) => on[k])); bright = M.brightRound(vol, on); was = word; }
    A.layAir(sheet, stack, qw, qh, c, null, 0, 1, { tones: K.tonesFor(off, M.insideAt(off), inks.expose, false, M.eyeSets(bright, c.x, c.y, c.z)), ground: ground & 0xffffff, light: 1, hides: 1, least: 0, most: 256, big: 0, levels: 250, scatter: K.WHICH, veil: 0x01000000, reds: 0x02000000 });
    out.push([n, Uint32Array.from(sheet, (q) => ((q & 0xffffff) === 0 ? ground : q & 0xffffff) >>> 0)]);
  }
  fs.writeFileSync(file(`truth-${part}.v8`), v8.serialize(out));
}
const down = (px) => { const o = new Float32Array(qw * qh * 3); for (let j = 0; j < qh * 4; j += 1) for (let i = 0; i < qw * 4; i += 1) { const q = px[(j + 1) * w + i], at = ((j >> 2) * qw + (i >> 2)) * 3; o[at] += (q & 255) / 16; o[at + 1] += ((q >>> 8) & 255) / 16; o[at + 2] += ((q >>> 16) & 255) / 16; } return o; };
const wide = (px) => { const o = new Float32Array(qw * qh * 3); px.forEach((q, n) => { o[n * 3] = q & 255; o[n * 3 + 1] = (q >>> 8) & 255; o[n * 3 + 2] = (q >>> 16) & 255; }); return o; };
const lum = (o, n) => 0.3 * o[n * 3] + 0.59 * o[n * 3 + 1] + 0.11 * o[n * 3 + 2];
function counts(o) { let [edges, rough] = [0, 0]; const l = []; for (let j = 0; j < qh; j += 1) for (let i = 0; i < qw; i += 1) { const n = j * qw + i; l.push(lum(o, n)); if (i + 1 === qw || j + 1 === qh) continue; for (const m of [n + 1, n + qw]) { const d = Math.max(Math.abs(o[n * 3] - o[m * 3]), Math.abs(o[n * 3 + 2] - o[m * 3 + 2])); if (d > 14) edges += 1; rough += Math.max(0, d - 2); } } l.sort((a, b) => a - b); const fifth = Math.floor(l.length / 5), mean = (q) => q.reduce((a, b) => a + b, 0) / q.length; return { edges, rough, dark: mean(l.slice(0, fifth)), mean: mean(l) }; }
/** The same twice as coarse: as coarse as a quick picture's own dots. */
const half = (o) => { const [a, b] = [qw >> 1, qh >> 1], r = new Float32Array(qw * qh * 3); for (let j = 0; j < qh; j += 1) for (let i = 0; i < qw; i += 1) { const [x, y] = [Math.min(a - 1, i >> 1) * 2, Math.min(b - 1, j >> 1) * 2]; for (let c = 0; c < 3; c += 1) r[(j * qw + i) * 3 + c] = (o[(y * qw + x) * 3 + c] + o[(y * qw + x + 1) * 3 + c] + o[((y + 1) * qw + x) * 3 + c] + o[((y + 1) * qw + x + 1) * 3 + c]) / 4; } return r; };
function truths() { const t = []; for (const f of fs.readdirSync(D)) if (/^truth-\d+\.v8$/.test(f)) for (const [n, px] of v8.deserialize(fs.readFileSync(file(f)))) t[n] = px; return t; }
function told() {
  const { rows } = v8.deserialize(fs.readFileSync(file('page.v8'))), t = truths(), out = [];
  rows.forEach((r, n) => {
    const px = pic('page.px', n);
    let fine = 0;
    for (let j = 0; j < h; j += 1) for (let i = 0; i + 2 < w; i += 1) if (Math.abs((px[j * w + i] & 255) - (px[j * w + i + 2] & 255)) > 40) fine += 1;
    const mine = down(pic('sheet.px', n)), p = counts(mine), q = t[n] === undefined ? null : counts(wide(t[n])), [p2, q2] = q === null ? [] : [counts(half(mine)), counts(half(wide(t[n])))];
    out.push({ n, s: n / 30, off: r.off, turns: r.turns, fine: (100 * fine) / (w * h), dark: counts(down(px)).dark, gave: r.gave, mean: p.mean, ...(q ? { walls: (100 * p.edges) / Math.max(1, q.edges), its: q.edges, rough: (100 * p.rough) / Math.max(1, q.rough), coarse: (100 * p2.rough) / Math.max(1, q2.rough), trueMean: q.mean, trueDark: q.dark } : {}), stands: r.stands, stood: r.stood });
  });
  if (!out.some((o) => o.walls !== undefined)) throw new Error("no truths: node film-told.cjs truth");
  const line = (o) => `${o.s.toFixed(2).padStart(6)} s ${o.off.toFixed(3)} turn ${String(o.turns).padStart(2)}  fine ${o.fine.toFixed(1).padStart(4)}  dark ${o.dark.toFixed(1).padStart(4)}  gave ${o.gave.toFixed(1).padStart(4)}  mean ${o.mean.toFixed(0).padStart(3)}${o.walls === undefined ? '' : ` (${o.trueMean.toFixed(0)})  walls ${o.walls.toFixed(0).padStart(3)}% of ${o.its}  rough ${o.rough.toFixed(0).padStart(3)}%, coarse ${o.coarse.toFixed(0).padStart(3)}%`}  ${o.stood} | ${o.stands}`;
  fs.writeFileSync(file('told.txt'), out.map(line).join('\n'));
  fs.writeFileSync(file('told.json'), JSON.stringify(out));
  const on = out.filter((o) => o.walls !== undefined && o.off < 1.02), low = on.filter((o) => o.coarse < 50), today = fs.existsSync(file('today.v8')) ? v8.deserialize(fs.readFileSync(file('today.v8'))).rows : null, mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
  console.log(`${opt.as}: from the edge inwards ${on.length} pictures; walls ${mid(on.map((o) => o.walls)).toFixed(0)}% in the middle; rough ${mid(on.map((o) => o.rough)).toFixed(0)}%, coarse ${mid(on.map((o) => o.coarse)).toFixed(0)}%, the least ${Math.min(...on.map((o) => o.coarse)).toFixed(0)}%; under half: ${low.length} (at a quarter of the cells ${on.filter((o) => o.rough < 50).length}). Greatest change ${Math.max(...out.map((o) => o.gave)).toFixed(1)}${today ? `, today's page ${Math.max(...today.map((o) => o.gave)).toFixed(1)}` : ''}`);
  console.log('  the poorest:'); for (const o of [...on].sort((a, b) => a.coarse - b.coarse).slice(0, Number(opt.worst ?? 8))) console.log(line(o).slice(0, 250));
  console.log('  the greatest changes:'); for (const o of [...out].sort((a, b) => b.gave - a.gave).slice(0, Number(opt.worst ?? 8))) console.log(line(o).slice(0, 250));
}
function cut() {
  const t = truths(), at = opt.at.split(',').map((s) => Math.min(many - 1, Math.round(Number(s) * 30))), ground = v8.deserialize(fs.readFileSync(file('page.v8'))).ground, big = (px) => Uint32Array.from({ length: w * h }, (_, k) => { const [i, j] = [Math.min(qw - 1, (k % w) >> 2), Math.min(qh - 1, Math.max(0, Math.floor(k / w) - 1) >> 2)]; return px[j * qw + i]; }), none = new Uint32Array(w * h);
  const of = (n) => { for (let q = 0; q < nth; q += 1) if (t[n - q]) return big(t[n - q]); return none; }, rows = [...(fs.existsSync(file('today.px')) && opt.today !== '0' ? [at.map((n) => pic('today.px', n))] : []), at.map((n) => pic('page.px', n)), ...(opt.truth === '0' ? [] : [at.map(of)])];
  png(opt.to ? path.resolve(opt.to) : file('cut.png'), rows.flat(), at.length, w, h, Number(opt.big ?? 1), ground);
}
const child = (args) => new Promise((done, no) => spawn(process.execPath, [__filename, ...args, ...rest_], { stdio: 'inherit' }).on('exit', (c) => (c === 0 ? done() : no(new Error(args.join(' '))))));
if (what === 'page' || what === 'today') { page(what === 'today'); process.exit(0); }
else if (what === 'part') truth(...process.argv[3].slice(2).split('/').map(Number));
else if (what === 'told') told();
else if (what === 'cut') cut();
else if (what === 'truth' || what === 'all') (async () => {
  const jobs = Number(opt.jobs ?? 3), parts = async () => { for (const f of fs.readdirSync(D)) if (f.startsWith('truth-')) fs.rmSync(file(f)); await Promise.all(Array.from({ length: jobs }, (_, k) => child(['part', `p=${k}/${jobs}`]))); };
  if (what === 'all') await Promise.all([child(['page']), ...(fs.existsSync(file('today.v8')) ? [] : [child(['today'])])]);
  await parts();
  if (what === 'all') told();
})().catch((e) => { console.error(e); process.exit(1); });
