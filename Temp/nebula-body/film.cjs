/*
 * NEBULA BODY: the film. The whole picture (every cloud, star and world), the same zoom, the same galaxy, the same star, for each way of drawing the clouds.
 *   node Temp/nebula-body/film.cjs <out> name=before [on=0|1] [cure=stay,ownhollow] [cell=4] [screen=1920x1080] [every=9]
 * Writes <name>.rgb (30 pictures a second) and <name>.json (its size and how many). The sun flown to is the same with `on=1`: it is chosen from the live clouds.
 */
const fs = require('node:fs');
const path = require('node:path');
const { CURES, CURES3, ROOT, home, loader, lookAt } = require('./world.cjs');
const [out, ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.map((a) => a.split('=')));
// (`late=3`: every picture so many times as late.)
// (`rests=2`: the wheel turned one click at a time and so many seconds waited after each, as SHIPPER's rides do; `sheet=6`: no film, but every so many-th picture from four sizes off to one inside, on one sheet, and what is up in each.)
const cell = Number(opt.cell ?? 4), [w, h] = (opt.screen ?? '1920x1080').split('x').map((n) => Math.floor(Number(n) / cell)), on = opt.on === '1', every = Number(opt.every ?? 9);
const L = loader(opt.tree === 'fix' ? require('./fixtree.cjs')() : opt.tree === 'proto' ? require('./proto.cjs')(opt.parts?.split(',')) : opt.tree ?? ROOT, (opt.cure ?? '').split(',').filter(Boolean).flatMap((k) => (on ? CURES3 : CURES)[k]).concat(opt.airs === '1' ? [['nebula/live.ts', '  c.airs = true;\n', '  c.airs = true;\n  console.log(`AIR asked at ${now.now.toFixed(1)}: ${c.stood.name}`);\n'], ['nebula/live.ts', '    if (tiles === null || tiles.length === 0) return;\n', '    console.log(`AIR came: ${tiles === null ? "dropped" : tiles.length} at ${held?.at.toFixed(1)}`);\n    if (tiles === null || tiles.length === 0) return;\n'], ['nebula/live.ts', '  v.asked = true;\n  // (Every sky round', '  if (round) console.log(`SKY asked at ${now.now.toFixed(1)} ${v === held?.home ? "home" : "round"} dots ${dots} inside ${shot.inside.toFixed(2)} open ${shot.open !== null} air ${nearest.air !== null} kind ${nearest.stood.making.kind} last ${nearest.stood.name} made ${nearest.stood.made} on ${nearest.stood.on.map(Number).join("")} inks ${String(now.inks).slice(-24)} airword ${nearest.air?.word.slice(-60)} like ${like !== null} why ${why}`);\n  v.asked = true;\n  // (Every sky round']] : []).concat(opt.say === '1' ? require('../NEBULA-LOOK/say.cjs') : opt.whynot === '1' ? require('../NEBULA-LOOK/why-not.cjs') : [])
  .concat(opt.swap === undefined ? [] : [JSON.parse(decodeURIComponent(opt.swap))])
  // (`watch=1`: what the helper is asked, and what stands of a cloud; `swap`: one line of the code another, `world.cjs`.)
  // (`edge=1`: every cloud drawn from a picture made from over 60 degrees round, seen nearly edge on: which, how far round, how large on the screen.)
  .concat(opt.edge === '1' ? [['nebula/live.ts', '  drawn = seen.length + (up > 0 ? 1 : 0);', '  drawn = seen.length + (up > 0 ? 1 : 0);\n  (globalThis as any).__edge = seen.filter((v) => backOf(v.members[0], (v.shown as Pair).a)).map((v) => { const c = v.members[0], q = (v.shown as Pair).a; return `${c.stood.name} ${Math.round((Math.acos((q.x * c.e.x + q.y * c.e.y + q.z * c.e.z) / (Math.hypot(q.x, q.y, q.z) * c.off)) * 180) / Math.PI)} round, ${Math.round(c.cells)} cells, ${c.off.toFixed(2)} off, up ${v.risen.toFixed(2)}`; });']] : []));
let edges = 0;
const Y = L.of('starfieldplus/nebula/live.ts'), N = L.of('starfieldplus/nebulae.ts'), H = L.of('starfieldplus/nebula/helper.ts'), Z = L.of('starfieldplus/framing.ts');
let clock = 0, hand = null, given = [];
// (`lag=laptop`: what the laptop's own helper takes, by its JOBS lists (roll.cjs why=1, 2026-12-23): 0.2 to 1.2 s a cloud by its dots, 3.7 s a rough sky round you, 6 s a good one.)
const line = [], slow = Number(opt.slow ?? 1), lagOf = (m) => slow * (m.stage === true ? m.frames[0].w * m.frames[0].h * 3.2e-5 : opt.lag !== 'laptop' ? Number(opt.lag ?? 0.25) : m.parts.length === 0 ? 0.1 : m.air === 'soft' ? 1.8 : m.air === true ? 3 : m.frames.length > 1 ? (Math.max(...m.frames.map((f) => f.w)) > 100 ? 6 : 3.7) : 0.2 + (m.frames[0].w * m.frames[0].h) / 60000);
H.nebulaThread.start = () => {
  // (`steady=1`: the helper's clock is counted, so two versions have their pictures at the same moments on whatever machine; else a quicker one has its clouds sooner, and the two films are not alike.)
  let ticks = 0;
  const answers = [], helper = H.makeHelper((m) => answers.push(m), opt.steady === '1' ? () => (ticks += 0.02) : () => Number(process.hrtime.bigint()) / 1e6);
  const tell = () => { while (answers.length > 0) it.onmessage?.({ data: answers.shift() }); };
  hand = () => { for (let k = 0; k < (opt.lag === 'laptop' ? 40 : 2) && helper.more(); k += 1) helper.goOn(); tell(); };
  const it = { onmessage: null, onerror: null, terminate() {}, postMessage: (m) => {
    // (As the true one: a patient look is worked at only while nothing else waits, and a drop ends it at once.)
    if (m.type === 'drop') { for (let k = line.length - 1; k >= 0; k -= 1) if (line[k].patient) line.splice(k, 1); helper.take(m); return; }
    if (m.type === 'hush') { helper.take(m); return; }
    if (opt.watch) console.log(`   ${(n / 60).toFixed(2)} s asked ${m.type}${m.stage ? ' stage' : ''}${m.air ? ' air ' + m.air : ''}${m.frames?.length > 1 ? ' sky' : ''} ${m.frames?.[0]?.w ?? ''}${m.patient ? ' patient' : ''} ${m.parts?.[0]?.block.name ?? m.block?.name ?? ''} ${m.parts?.length ?? ''} ${m.type === 'look' ? lagOf(m).toFixed(1) : ''} s, ${line.length} before`);
    line.push({ patient: m.patient === true, left: m.type === 'look' ? lagOf(m) * Number(opt.late ?? 1) : m.type === 'make' ? 0 : 0.1, go: () => { helper.take(m); tell(); } });
  } };
  return it;
};
// (`corner=1`: at each card, how much of the worst corner of the picture from outside that most of the cells have is out of shape; `../NEBULA-LOOK/whole.cjs`.)
const KEPT = L.of('starfieldplus/nebula/kept.ts'), layAsEver = KEPT.lay; let laid = null;
if (opt.corner === '1') KEPT.lay = (sheet, w_, h_, c, tiles, ex, ey, ez, least, most, first, every_, how) => { if (tiles.length === 1 && tiles[0].plane > 0 && tiles[0].w >= 40 && (laid === null || laid.clock !== clock || (most - least) * tiles[0].w > laid.much)) laid = { clock, much: (most - least) * tiles[0].w, c: { ...c }, tiles, made: [ex, ey, ez], share: (most - least) / 256, full: how?.full === true }; return layAsEver(sheet, w_, h_, c, tiles, ex, ey, ez, least, most, first, every_, how); };
const corner = () => { const q = laid; if (q === null || clock - q.clock > 0.1) return 'none from outside'; const at = Math.hypot(q.c.x, q.c.y, q.c.z), far = Math.hypot(...q.made), round = Math.acos(Math.max(-1, Math.min(1, (q.c.x * q.made[0] + q.c.y * q.made[1] + q.c.z * q.made[2]) / at / far))); return `${(100 * require('../NEBULA-LOOK/whole.cjs').shape({ lay: layAsEver }, w, h, q.c, q.tiles, q.made, q.full)).toFixed(0)}% out of shape, made ${far.toFixed(2)} off, seen ${at.toFixed(2)} off, ${((round * 180) / Math.PI).toFixed(0)} degrees aside, on ${(q.share * 100).toFixed(0)}% of the cells`; };
Y.NEBULAE.on = false;
// (`met=near,inside`: which of the ways a cloud is met in are switched on, `live.ts` MET.)
for (const k of (opt.met ?? '').split(',').filter(Boolean)) Y.MET[k] = true;
const says = [];
const drawClouds = N.drawClouds;
N.drawClouds = (...a) => { if (!Y.NEBULAE.on) given = a[4]; return drawClouds(...a); };
const p = home(L, { w, h, minute: Number(opt.minute ?? 24), cycle: Number(opt.cycle ?? 60), which: Number(opt.which ?? 0), n: Number(opt.n ?? 24), dot: Number(opt.dot ?? -1), changes: { cell }, ...(opt.ground ? { ground: opt.ground.split(',').map(Number) } : {}) }), g = p.sky();
globalThis.__debaserDriveSeen ??= {};
fs.mkdirSync(out, { recursive: true });
// (`stills=90,210`: only those pictures, as one sheet, and what the clouds were doing in each; no film.)
const stills = (opt.stills ?? '').split(',').filter(Boolean).map(Number), cards = [];
const film = stills.length > 0 ? null : fs.openSync(path.join(out, `${opt.name}.rgb`), 'w');
let [n, kept, held] = [0, 0, null];
const JUMPS = { was: null, all: [] };
const row = Buffer.alloc(w * h * 3);
const frame = (keep = true) => {
  if (held !== null) g.visit.yaw = held;
  p.step(1000 / 60);
  clock += 1 / 60;
  for (let time = 1 / 60; line.length > 0; ) {
    const job = line.find((q) => !q.patient) ?? line[0], spent = Math.min(time, job.left);
    job.left -= spent;
    time -= spent;
    if (job.left > 1e-9) break;
    line.splice(line.indexOf(job), 1);
    job.go();
  }
  hand?.();
  p.draw();
  n += 1;
  if (opt.edge === '1') for (const e of globalThis.__edge ?? []) { edges += 1; if (Number(/, (\d+) cells/.exec(e)[1]) >= 12 && n % 10 === 0) console.log(`EDGE ${keep ? 'film ' + kept : 'before the film'} ${e}`); }
  if (opt.watch && n % 30 === 0) { const c = Y.standingNow().find((q) => q.name.endsWith(String(it?.c?.seed))), e = p.sky().camera; if (c) console.log(`${(n / 60).toFixed(1)} s ${keep ? 'film ' + kept : ''}: ${(Math.hypot(c.x - e.x, c.y - e.y, c.z - e.z) / c.size).toFixed(2)} off, ${Y.stagesNow(c.name)} within ${Y.NEBULAE_SEEN.within}`); }
  if (!keep || n % 2 !== 0) return;
  if (opt.sheet !== undefined) { const q = /off([0-9.]+)/.exec(Y.SAY?.() ?? ''), off = q === null ? 99 : Number(q[1]); kept += 1; if (off < Number(opt.begins ?? 4) && kept % Number(opt.sheet) === 0 && cards.length < 30) { cards.push(p.keep()); if (opt.corner === '1') console.log(`CORNER ${opt.name} ${cards.length}: ${corner()}`); console.log(`SHEET ${opt.name} ${cards.length}: ${Y.SAY?.() ?? ''}`); } if (cards.length > 0 && (cards.length >= 30 || off < 0.5)) { require('../NEBULAE/png.cjs').png(path.join(out, `sheet-${opt.name}.png`), cards, 5, w, h, 1, 0xff0a0a0a); process.exit(0); } return; }
  if (stills.length > 0) {
    if (stills.includes(kept)) { cards.push(p.keep()); console.log(`${opt.name} ${kept}: ${JSON.stringify(Y.NEBULAE_SEEN)} ${Y.SAY?.() ?? ''}`); }
    kept += 1;
    if (kept > Math.max(...stills)) { require('../NEBULAE/png.cjs').png(path.join(out, `stills-${opt.name}.png`), cards, Number(opt.cols ?? 3), w, h, 1, 0xff0a0a0a); process.exit(0); }
    return;
  }
  const px = p.keep(), { looks, sky, open, grains, within, most: near } = { ...Y.NEBULAE_SEEN, most: globalThis.__debaserDriveSeen?.nebulae?.most };
  says.push([looks, sky ? 1 : 0, within, near === undefined || near === null ? null : Number(near.off.toFixed(3)), near?.dots ?? 0, open ? 1 : 0, grains ?? 0]);
  // (`jumps=1`: how many cells change much from one picture to the next, and what the clouds did in those that change far more than the ones beside them.)
  if (opt.jumps === '1') { const light = (q) => 0.3 * (q & 255) + 0.59 * ((q >>> 8) & 255) + 0.11 * ((q >>> 16) & 255); let many = 0; if (JUMPS.was) for (let i = 0; i < px.length; i += 1) many += Number(Math.abs(light(px[i]) - light(JUMPS.was[i])) > 40); const B = 20, blocks = []; for (let y = 0; y + B <= h; y += B) for (let x = 0; x + B <= w; x += B) { let s = 0; for (let v = 0; v < B; v += 1) for (let u = 0; u < B; u += 1) s += light(px[(y + v) * w + x + u]); blocks.push(s / (B * B)); } const soft = JUMPS.blocks ? Math.max(...blocks.map((q, k) => Math.abs(q - JUMPS.blocks[k]))) : 0; JUMPS.blocks = blocks; JUMPS.was = px.slice(); JUMPS.all.push({ many, soft, seen: JSON.stringify({ ...Y.NEBULAE_SEEN, why: undefined }), say: Y.SAY?.() ?? '' }); }
  for (let i = 0; i < px.length; i += 1) { row[i * 3] = px[i] & 255; row[i * 3 + 1] = (px[i] >>> 8) & 255; row[i * 3 + 2] = (px[i] >>> 16) & 255; }
  fs.writeSync(film, row);
  kept += 1;
};
for (let k = 0; k < 90; k += 1) frame(false);
// The very clouds and suns `body.cjs` measures.
const beside = (c, from, to) => { let best = [Infinity, -1]; g.systems.forEach((s, k) => { const off = Math.hypot(s.x - c.x, s.y - c.y, s.z - c.z) / c.r; if (off > from && off < to && Math.abs(off - (from + to) / 2) < best[0]) best = [Math.abs(off - (from + to) / 2), k]; }); return best[1]; };
// (From outside the galaxy HEARTH's disc stands for the clouds, so `given` is empty there since 2026-12-25; `pick=new` has no need of it.)
const it = opt.pick === 'new' ? {} : given.filter((c) => c.kind === 'lit' && c.unbent !== true).map((c) => ({ c, out: beside(c, 1.4, 3), in: beside(c, -1, 0.55), heart: Math.hypot(c.x, c.z) / c.r })).filter((q) => q.out >= 0 && q.in >= 0 && q.heart > 2.5).sort((a, b) => b.c.r * (b.c.strength ?? 1) - a.c.r * (a.c.strength ?? 1))[Number(opt.nth ?? 0)];
// (`pick=new`: one of the NEW clouds, worked out from the galaxy alone, so it is the same star whichever clouds are drawn: the greatest with a sun well inside it, away from the heart.)
if (opt.pick === 'new') {
  const all = require('../NEBULAE/fly.cjs').clouds(p)(Number(opt.minute ?? 24) / 60).filter((n) => n.kind === (opt.kind ?? 'birth')).map((n) => ({ x: n.x, y: n.y, z: n.z, r: n.size, seed: n.seed }));
  const best = all.map((c) => ({ c, out: beside(c, 1.4, 3), in: beside(c, -1, 0.55), heart: Math.hypot(c.x, c.z) / c.r })).filter((q) => q.out >= 0 && q.in >= 0 && (opt.cloud === undefined ? q.heart > 4 : q.c.seed === Number(opt.cloud))).sort((a, b) => b.c.r - a.c.r)[Number(opt.nth ?? 0)];
  Object.assign(it, best);
  if (opt.star !== undefined) it.in = Number(opt.star);
  console.log(`${opt.name}: the new cloud ${best.c.seed}, size ${best.c.r.toFixed(0)}, star ${best.in} in it and ${best.out} beside it`);
}
Y.NEBULAE.on = on;
const most = () => Z.zoomMost(g, g.visit, p.gv()) ** Number(opt.far ?? 0.9);
const wait = (s, keep) => { for (let k = 0; k < s * 60; k += 1) frame(keep); };
const beat = opt.rests === undefined ? every : Math.round(Number(opt.rests) * 60);
const roll = (way, enough) => { for (let k = 0; k < (opt.rests === undefined ? 1500 : 20000); k += 1) { if (k % beat === 0) p.act(way); frame(); if (enough()) return; } };
const along = () => L.of('starfieldplus/faraway.ts').farNow.along;
for (const star of (opt.stars ?? 'in,out').split(',')) {
  p.P.goTo(g, it[star], p.gv());
  for (let k = 0; k < 1500 && !(g.visit?.arrive >= 1); k += 1) frame(false);
  // (`zoom=`: from there on, as on somebody's own way in; `turn=`: with the cloud's middle so far to the side of the star, radians.)
  g.visit.zoom = g.visit.shown = opt.zoom === undefined ? most() : Number(opt.zoom);
  held = null;
  lookAt(p, it.c, Number(opt.turn ?? 0));
  // (Straight at the cloud a sun in it is before its middle: a little aside, so its whole is seen as you come.)
  held = g.visit.yaw;
  // (`stand`: how long he stands there first, all of it on the film: Luke arrives, looks for two seconds and rolls on.)
  if (opt.stand === undefined) wait(3, false);
  wait(Number(opt.stand ?? 0.8));
  roll('wheel-in', () => along() >= 0.97);
  // (`turn=8`: he looks all the way round him there, in so many seconds.)
  if (opt.turn !== undefined) { const from = held, all = Math.round(Number(opt.turn) * 60); for (let k = 1; k <= all; k += 1) { const t = k / all; held = from + 2 * Math.PI * t * t * (3 - 2 * t); frame(); } held = from; }
  wait(Number(opt.rest ?? 1.2));
  roll('wheel-out', () => g.visit.shown >= most() * 0.9);
  wait(0.5);
  held = null;
}
fs.closeSync(film);
// (...and by how much the light of a block of 20 by 20 cells changes at the most: the change from big dots to fine ones does nothing to that.)
if (opt.jumps === '1') console.log(`LIGHT ${JUMPS.all.map((q) => q.soft.toFixed(1)).join(' ')}`);
JUMPS.all.forEach((q, k) => { const a = JUMPS.all[k - 1]?.many ?? 0, b = JUMPS.all[k + 1]?.many ?? 0; if (q.many > 300 && q.many > 1.6 * (1 + (a + b) / 2)) console.log(`JUMP ${opt.name} picture ${k} (${(k / 30).toFixed(2)} s): ${a} ${q.many} ${b} | ${q.seen} | ${q.say} || BEFORE ${JUMPS.all[k - 1]?.seen}`); });
fs.writeFileSync(path.join(out, `${opt.name}.film.json`), JSON.stringify({ w, h, kept, says }));
console.log(`${opt.name}: ${kept} pictures of ${w} x ${h}${opt.edge === '1' ? `; clouds drawn from a picture made over 60 degrees round: ${edges}` : ''}`);
process.exit(0);
