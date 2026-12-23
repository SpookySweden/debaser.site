/*
 * NEBULA BODY: does a cloud stay ONE thing, where it is, all through a zoom? One cloud alone, flown to by the wheel, every picture measured (`eye.cjs`).
 *   node Temp/nebula-body/body.cjs <out> [on=0: today's live clouds | on=1: NEBULAE 3] [scene=zoom,turn,into] [speed=slow|fast] [cell=4] [screen=1920x1080]
 *        [cure=drawnoff,hollow,...|all] [but=<cause>: all cured but this] [trips=1] [cycle=60] [which=0] [all=1: every cloud, not one] [lag=0.25] [tree=<folder>]
 */
const fs = require('node:fs');
const path = require('node:path');
const { CAUSES, CURES, CURES3, ROOT, home, loader, lookAt } = require('./world.cjs');
const { light, mid, moved, seenFrom, whole } = require('./eye.cjs');
const { png } = require('../NEBULAE/png.cjs');

const [out, ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.map((a) => a.split('=')));
const cell = Number(opt.cell ?? 4), [w, h] = (opt.screen ?? '1920x1080').split('x').map((n) => Math.floor(Number(n) / cell)), on = opt.on === '1', lag = Number(opt.lag ?? 0.25);
const known = on ? CURES3 : CURES, causes = on ? Object.keys(CURES3) : CAUSES, asked = opt.but !== undefined ? causes.filter((k) => k !== opt.but) : (opt.cure ?? '').split(',').filter(Boolean).flatMap((k) => (k === 'all' ? causes : [k]));
const swaps = asked.flatMap((k) => known[k]);
const L = loader(opt.tree === 'fix' ? require('./fixtree.cjs')() : opt.tree === 'proto' ? require('./proto.cjs')(opt.parts?.split(',')) : opt.tree ?? ROOT, swaps), Y = L.of('starfieldplus/nebula/live.ts'), N = L.of('starfieldplus/nebulae.ts'), H = L.of('starfieldplus/nebula/helper.ts'), F = L.of('starfieldplus/faraway.ts');
Y.NEBULAE.on = on;
// NEBULAE 3's helper, in this thread, its answers `lag` seconds late.
let clock = 0, hand = null;
const line = [];
H.nebulaThread.start = () => {
  const answers = [], helper = H.makeHelper((m) => answers.push(m), () => Number(process.hrtime.bigint()) / 1e6);
  hand = () => { for (let k = 0; k < 2 && helper.more(); k += 1) helper.goOn(); while (answers.length > 0) it.onmessage?.({ data: answers.shift() }); };
  const it = { onmessage: null, onerror: null, terminate() {}, postMessage: (m) => { const free = Math.max(clock, line.at(-1)?.at ?? 0); line.push({ at: free + (m.type === 'look' ? lag : 0.1), go: () => { helper.take(m); while (answers.length > 0) it.onmessage?.({ data: answers.shift() }); } }); } };
  return it;
};

let focus = null, shot = null;
const alone = opt.all !== '1', blank = new Uint32Array(w * h);
const over = (pixels) => { for (let i = 0; i < blank.length; i += 1) if (blank[i] !== 0) pixels[i] = blank[i]; };
const take = (camera, cloud) => { shot = { camera: { ...camera }, cloud, along: F.farNow.along, px: null, light: null }; };
/** The clouds as they were given, before anything is drawn away: where they are. */
let given = [];
const drawClouds = N.drawClouds;
N.drawClouds = (pixels, W, HH, camera, near, look) => {
  if (on) return undefined;
  given = near;
  const cloud = focus === null ? null : near.find((c) => c.lobes === focus.lobes);
  if (cloud === null) return drawClouds(pixels, W, HH, camera, near, look);
  take(camera, cloud ?? focus);
  blank.fill(0);
  if (cloud !== undefined) drawClouds(blank, W, HH, camera, alone ? only(cloud) : near, look);
  shot.px = Uint32Array.from(blank);
  over(pixels);
  return undefined;
};
let kept = null;
const only = (cloud) => (kept !== null && kept[0] === cloud ? kept : (kept = [cloud]));
let stood = [];
if (on) {
  const stand = Y.standNebulae;
  Y.standNebulae = (sky, source) => stand(sky, (helper) => { const s = source(helper); if (s === null) return null; stood = s.clouds; return focus === null || !alone ? s : { f: s.f, clouds: s.clouds.filter((c) => c.name === focus.name) }; });
  const draw = Y.drawNebulae;
  Y.drawNebulae = (sky, pixels, W, HH, camera, how) => {
    if (focus === null) return draw(sky, pixels, W, HH, camera, how);
    take(camera, focus);
    blank.fill(0);
    const did = draw(sky, blank, W, HH, camera, how);
    shot.px = Uint32Array.from(blank);
    over(pixels);
    return did;
  };
}

const p = home(L, { w, h, minute: Number(opt.minute ?? 24), cycle: Number(opt.cycle ?? 60), which: Number(opt.which ?? 0), changes: { cell } }), g = p.sky();
const Z = L.of('starfieldplus/framing.ts');
let held = null;
const frame = () => {
  if (held !== null) g.visit.yaw = held;
  p.step(1000 / 60);
  clock += 1 / 60;
  while (line.length > 0 && line[0].at <= clock) line.shift().go();
  hand?.();
  p.draw();
  if (shot !== null && shot.light === null) shot.light = light(shot.px ?? blank, w, h);
  return shot;
};
for (let k = 0; k < 90; k += 1) frame();
const most = () => Z.zoomMost(g, g.visit, p.gv()), least = () => Z.zoomLeast(g, g.visit, p.gv());

// The cloud: a great bright one away from the heart, with a sun well inside it and another beside it.
const all = on ? stood.filter((c) => c.name.startsWith('birth')).map((c) => ({ name: c.name, x: c.x, y: c.y, z: c.z, r: c.size, reach: c.size })) : given.filter((c) => c.kind === 'lit' && c.unbent !== true);
if (all.length === 0) throw new Error('no cloud here');
const beside = (c, from, to) => { let best = [Infinity, -1]; g.systems.forEach((s, k) => { const off = Math.hypot(s.x - c.x, s.y - c.y, s.z - c.z) / c.r; if (off > from && off < to && Math.abs(off - (from + to) / 2) < best[0]) best = [Math.abs(off - (from + to) / 2), k]; }); return best[1]; };
const ranked = all.map((c) => ({ c, out: beside(c, 1.4, 3), in: beside(c, -1, 0.55), heart: Math.hypot(c.x, c.z) / c.r })).filter((q) => q.out >= 0 && q.in >= 0 && q.heart > 2.5).sort((a, b) => b.c.r * (b.c.strength ?? 1) - a.c.r * (a.c.strength ?? 1));
const it = ranked[Number(opt.nth ?? 0)];
if (it === undefined) throw new Error(`no such cloud (${all.length} looked at)`);
focus = it.c;
const word = `${on ? 'NEBULAE 3' : 'LIVE'}${asked.length > 0 ? ` without ${asked.join('+')}` : ''}`;
console.log(`${word}: ${w} x ${h}, cloud at ${[focus.x, focus.y, focus.z].map(Math.round)} size ${focus.r.toFixed(0)}, from the star beside it (${(Math.hypot(g.systems[it.out].x - focus.x, g.systems[it.out].y - focus.y, g.systems[it.out].z - focus.z) / focus.r).toFixed(2)} sizes) and the one in it`);

const goTo = (k) => { p.P.goTo(g, k, p.gv()); for (let n = 0; n < 1500 && !(g.visit?.arrive >= 1); n += 1) frame(); };
const wait = (s) => { for (let k = 0; k < s * 60; k += 1) frame(); };
// (`speed=stand`: a notch, then a second and a half still, and only the settled picture kept: the body itself with no hurry in it, so what ONE SHAPE can be at the best where you pass from outside to within.)
const stand = opt.speed === 'stand', every = stand ? 90 : opt.speed === 'fast' ? 3 : 14;

/** Flies it, keeping each picture; then what each is to the one before, to one a tenth of a second before, and to the last that was a third smaller or bigger. */
const REPORT = {};
function flown(name, drive, frames) {
  const kept = [];
  for (let k = 0; k < frames * (stand ? 12 : 1); k += 1) { if (drive(k) === false) break; const s = frame(); if (stand && k % every !== every - 1) continue; kept.push({ camera: s.camera, light: s.light, along: s.along, px: s.px, cloud: focus }); }
  return judge(name, kept);
}
function judge(name, kept) {
  const rows = [];
  let anchor = 0;
  kept.forEach((s, k) => {
    const at = whole(s, focus, w, h), row = { k, off: at.off / focus.r, cells: at.cells, wide: at.wide, dx: at.dx, dy: at.dy, light: at.light, along: s.along, onScreen: at.ahead > 0 && Math.abs(at.sx - w / 2) + at.cells < w / 2 && Math.abs(at.sy - h / 2) + at.cells < h / 2 };
    if (k > 0) row.jump = moved(kept[k - 1], s, focus, w, h, false, 4).strange;
    if (k >= 6 && k % 3 === 0) { const m = moved(kept[k - 6], s, focus, w, h); Object.assign(row, { strange: m.strange, slide: m.slide, slideMost: m.slideMost, like6: m.like }); }
    if (k > 0) { const was = seenFrom(focus, kept[anchor].camera, w, h).cells; if (at.cells / was > 1.3 || was / at.cells > 1.3 || k - anchor > 60) { const m = moved(kept[anchor], s, focus, w, h, false); row.same = m.like; row.sameOdd = m.strange; anchor = k; } }
    rows.push(row);
  });
  const of = (key, at = 0.5) => mid(rows.map((r) => r[key]).filter((v) => Number.isFinite(v)), at), f = (v, n = 2) => v.toFixed(n);
  const seen = rows.filter((r) => r.onScreen && r.light > 0.05), wide = seen.map((r) => r.wide), places = seen.map((r) => Math.hypot(r.dx - mid(seen.map((q) => q.dx)), r.dy - mid(seen.map((q) => q.dy))));
  const sum = { pictures: rows.length, 'width, least to most (of its own middling)': wide.length === 0 ? 'never whole on the screen' : `${f(Math.min(...wide) / mid(wide))} to ${f(Math.max(...wide) / mid(wide))}`, 'its middle wanders (of its size)': f(places.length === 0 ? 0 : Math.max(...places), 3), 'jump a picture: middle / 1 in 20 / most': `${f(100 * of('jump'), 1)}% / ${f(100 * of('jump', 0.95), 1)}% / ${f(100 * of('jump', 1), 1)}%`, 'unexplained in a tenth of a second: middle / 1 in 10': `${f(100 * of('strange'), 1)}% / ${f(100 * of('strange', 0.9), 1)}%`, 'patches slid (cells in a tenth of a second): middle / 1 in 10 / worst': `${f(of('slide'), 1)} / ${f(of('slideMost'), 1)} / ${f(of('slideMost', 1), 1)}`, 'same folds after a third nearer or farther (1: the same)': `${f(of('same'))}, worst ${f(of('same', 0))}` };
  REPORT[name] = { sum, rows };
  console.log(`\n== ${word} | ${name}`);
  for (const [k, v] of Object.entries(sum)) console.log(`   ${k}: ${v}`);
  return kept;
}
/** The same place on the way in and on the way out: the same picture? */
function again(name, ins, outs) {
  const likes = [], odds = [];
  for (let k = 0; k < outs.length; k += 8) {
    const o = outs[k], off = seenFrom(focus, o.camera, w, h).off;
    let [best, i] = [Infinity, null];
    for (const s of ins) { const d = Math.hypot(s.camera.x - o.camera.x, s.camera.y - o.camera.y, s.camera.z - o.camera.z); if (d < best) [best, i] = [d, s]; }
    if (i === null || best > off * 0.25) continue;
    const m = moved(i, o, focus, w, h, false);
    if (Number.isFinite(m.like)) likes.push(m.like);
    odds.push(m.strange);
  }
  const line_ = `the same place again, in and out: folds alike ${mid(likes).toFixed(2)} (worst ${mid(likes, 0).toFixed(2)}), unexplained ${(100 * mid(odds)).toFixed(1)}% (${odds.length} pairs)`;
  REPORT[name] = line_;
  console.log(`   ${line_}`);
}
/** A sheet of `n` pictures along a flight; the true outline of its lobes (NEBULAE 3: its ball) dotted over each. */
function sheet(name, kept, n = 12, cols = 4) {
  if (kept.length === 0) return;
  const cards = [];
  for (let q = 0; q < n; q += 1) {
    const s = kept[Math.round((q / (n - 1)) * (kept.length - 1))], px = Uint32Array.from(s.px), c = s.camera;
    const balls = focus.lobes ? Array.from({ length: focus.lobes.length / 4 }, (_, k) => [...focus.lobes.subarray(k * 4, k * 4 + 4)]) : [[0, 0, 0, focus.r]];
    for (const [x, y, z, r] of balls) { const b = seenFrom({ x: focus.x + x, y: focus.y + y, z: focus.z + z, r }, c, w, h); if (b.ahead < r * 1.1) continue; const rr = (r * c.focal) / Math.sqrt(b.ahead * b.ahead - r * r); for (let a = 0; a < Math.max(24, rr); a += 1) { const t = (a / Math.max(24, rr)) * Math.PI * 2, X = Math.round(b.sx + Math.cos(t) * rr), Yy = Math.round(b.sy + Math.sin(t) * rr); if (X >= 0 && Yy >= 0 && X < w && Yy < h) px[Yy * w + X] = 0xffffff00; } }
    cards.push(px);
  }
  png(path.join(out, `${name}.png`), cards, cols, w, h, 1, 0xff0a0a0a);
}

fs.mkdirSync(out, { recursive: true });
const tag = `${on ? 'n3' : 'live'}${opt.name ? `-${opt.name}` : ''}`;
const scenes = (opt.scene ?? 'zoom,turn,into').split(',');
let there = 0;
const wheel = (way) => (k) => { if (k === 0) there = 0; if (way === 'wheel-in' && F.farNow.along >= 1 && (there += 1) > 20) return false; if (k % every === 0) p.act(way); const z = g.visit.shown / (way === 'wheel-in' ? Math.max(least(), Number(opt.nearest ?? 0.05)) : most() ** 0.93); if (way === 'wheel-in' ? z <= 1.02 : z >= 0.98) return false; return true; };
const zoomed = (scene, star, key) => {
  goTo(star);
  g.visit.zoom = g.visit.shown = most() ** 0.93;
  lookAt(p, focus);
  held = g.visit.yaw;
  wait(3);
  for (let t = 0; t < Number(opt.trips ?? 1); t += 1) {
    const name = `${scene} ${t + 1}`;
    const ins = flown(`${name}, rolling in`, wheel('wheel-in'), 2400);
    if (opt.only === 'in') { sheet(`${tag}-${key}-in`, ins); continue; }
    flown(`${name}, at rest there`, () => true, 30);
    const outs = flown(`${name}, rolling out`, wheel('wheel-out'), 2400);
    again(`${name}, in against out`, ins, outs);
    if (t === 0) { sheet(`${tag}-${key}-in`, ins); sheet(`${tag}-${key}-out`, outs); }
  }
};
if (scenes.includes('zoom')) zoomed('to the star beside it', it.out, 'zoom');
if (scenes.includes('into')) zoomed('to the star in it', it.in, 'into');
held = null;
if (scenes.includes('turn')) {
  goTo(it.out); g.visit.zoom = g.visit.shown = 0.3; lookAt(p, focus); wait(3);
  sheet(`${tag}-turn`, flown('beside it, turning', (k) => { g.visit.yaw += 0.006 * Math.cos(k / 40); }, 240));
  g.visit.zoom = g.visit.shown = most() ** 0.72; lookAt(p, focus); wait(2);
  sheet(`${tag}-round`, flown('out in the galaxy, going round', (k) => { g.visit.yaw += 0.008; }, 240));
}
fs.writeFileSync(path.join(out, `${tag}.json`), JSON.stringify(REPORT));
process.exit(0);
