/*
 * NEBULAE's pictures, in the real galaxy, from the real code, at Luke's size (600 x 322 cells of 4: 2400 x 1290 at 0.8), CYCLE 10, DETAIL HIGH,
 * on his own ground. NIGHT SKY's sky behind them (Temp/NEBULAE/tree.cjs makes the tree first).
 *   NODE_PATH=<the main checkout's node_modules> node Temp/NEBULAE/pictures.cjs <tree> <out folder> <scene> [hour=24] ...
 */
const path = require('node:path');
const { png, dyes } = require('./png.cjs');
const [tree, out, name, ...rest] = process.argv.slice(2);
const opt = Object.fromEntries(rest.map((a) => a.split('=')));
let kept = null;
const P = require(path.join(tree, 'Temp/NIGHT-SKY/pictures.cjs'));
const { L, W, H, stand, LAW } = P;
/** HOME, reached once for all the pictures one run makes. */
const into = (o) => (kept ??= P.into(o));
const N = L.of('cyclical/nebula-deal.ts'), M = L.of('starfieldplus/nebula/makers.ts'), V = L.of('starfieldplus/nebula/volume.ts'), D = L.of('../../../Temp/NEBULAE/place.ts');
const dye = dyes();
const E = L.of('engine.ts'), Y = L.of('seeing/layers.ts'), MT = L.of('starfieldplus/nebula/march.ts');
const palette = Object.fromEntries(E.DYES.map((n) => [n, E.pixel(...dye(n).map((q) => Math.round(q * 255)))]));
const eyeNow = () => Y.eyeOf(opt.layer ?? 'natural', palette);
/** A sun as a lamp: its light by its heat; `size`: half the block it is in. */
const lampOf = (s, it) => { const h = s.heat; return { x: (s.x - it.x) / it.size, y: (s.y - it.y) / it.size, z: (s.z - it.z) / it.size, heat: h, power: (0.04 + 1.1 * h ** 3) * (150 / it.size) ** 1.2 }; };
/** A nebula of the deal, made and lit. `off`: its suns that are put out. */
function stood(it, systems, { age = it.age, off = [], side = Number(opt.side ?? 96), suns = it.suns } = {}) {
  const ember = it.kind === 'planetary' ? [{ x: 0, y: 0, z: 0, heat: 1, power: 0.7 }] : null;
  const list = ember ?? (it.kind === 'remnant' ? [] : suns.map((k) => lampOf(systems[k], it)));
  const volume = V.finish(M.makeNebula({ kind: it.kind, seed: it.seed, along: it.along, long: it.long, thick: it.thick, dusty: it.dusty, lamps: list, waist: it.waist, axis: it.axis, side }));
  const on = list.map((_, n) => !off.includes(n));
  V.finish(V.lightVolume(volume, it.kind === 'remnant' ? 0.05 + 0.2 * age : it.kind === 'planetary' ? 0.12 + 0.4 * age : 0.03 + 0.92 * age, (k) => on[k]));
  return { volume, x: it.x, y: it.y, z: it.z, size: it.size, on, out: it.kind === 'planetary' || it.kind === 'remnant' ? [] : off.map((n) => suns[n]).filter((k) => k !== undefined) };
}
/** The picture with these standing in it. */
function shot(p, list, { frames = 10, expose = 1 } = {}) {
  LAW.on = true;
  const { how } = p.sky.sb, was = how.slice(), GONE = L.of('starfieldplus/powers.ts').GONE, told = MT.newTold();
  // (A sun put out is put out in the sky too; and one behind thick dust is hidden by it, as the build will do with one look for each sun.)
  for (const s of list) s.out?.forEach((k) => { how[k] = GONE; });
  globalThis.__nebulae = (px, w, h, camera) => { p.gcam = { ...camera }; };
  p.draw();
  const c = p.gcam;
  p.sky.systems.forEach((s, k) => { for (const n of list) { const d = [s.x - c.x, s.y - c.y, s.z - c.z], l = Math.hypot(...d), far = Math.hypot(n.x - c.x, n.y - c.y, n.z - c.z); if (l < far || k === p.sky.visit.system) continue; MT.look(n.volume, n.on, (c.x - n.x) / n.size, (c.y - n.y) / n.size, (c.z - n.z) / n.size, d[0] / l, d[1] / l, d[2] / l, 0.5, told); if (told.slab.slice(0, told.n).reduce((q, t) => q + t.dust, 0) > 1.6) how[k] = GONE; } });
  // (The old clouds are never drawn, not even in the frames before: their afterglow would show.)
  globalThis.__nebulae = () => {};
  for (let k = 0; k < frames; k += 1) { p.skip(1); p.draw(); }
  let ms = 0;
  globalThis.__nebulae = (px, w, h, camera, ground, away) => { p.gcam = { ...camera }; const t = process.hrtime.bigint(); D.drawStanding(px, w, h, camera, list, { eye: eyeNow(), ground, expose, away }); ms = Number(process.hrtime.bigint() - t) / 1e6; };
  p.draw();
  p.ms = ms;
  how.set(was);
  globalThis.__nebulae = () => {};
  return Uint32Array.from(p.px, (c) => ((c & 0xffffff) === 0 ? p.env.ground : c));
}
const deal = (p, hour) => { const g = p.sky; const lives = L.of('cyclical/sun-lives.ts').standInLives(g.systems, g.portrait.field, 0.25, 0.42); return N.nebulaeAt(g.systems, L.of('cyclical/gas-there.ts').standInGas(g.portrait.field, lives, g.systems.length), 1998, lives, hour / 60); };
const say = (it, g) => `${it.kind} ${it.seed} age ${it.age.toFixed(2)} size ${it.size.toFixed(0)} sun ${it.sun}${it.sun >= 0 ? ` heat ${g.systems[it.sun].heat.toFixed(2)}` : ''} suns [${it.suns}]`;
/** Turns the visit to look at a place. */
function lookAt(p, to, turn = 0, rise = 0) { const g = p.sky, c = g.camera; const [x, y, z] = [to.x - g.systems[g.visit.system].x, to.y - g.systems[g.visit.system].y, to.z - g.systems[g.visit.system].z]; Object.assign(g.visit, { yaw: Math.atan2(x, z) + turn, pitch: Math.max(-1.2, Math.min(1.2, Math.atan2(y, Math.hypot(x, z)) + rise)) }); delete g.visit.aside; p.skip(2); return c; }
module.exports = { P, stood, shot, deal, say, lookAt, opt, L };
let hour = Number(opt.hour ?? 24);
const SCENES = {
  /** Where a dark cloud stands before a lit one, seen from a star: the best few. */
  fronts: () => {
    const p = into({ hour: 24 }), g = p.sky, all = deal(p, hour), found = [];
    all.filter((n) => n.kind === 'dark').forEach((d, nth) => all.filter((n) => n.kind === 'birth').forEach((b) => g.systems.forEach((s, k) => {
      const [u, v] = [[d.x - s.x, d.y - s.y, d.z - s.z], [b.x - s.x, b.y - s.y, b.z - s.z]], [lu, lv] = [Math.hypot(...u), Math.hypot(...v)];
      if (lu > lv || lu < d.size * 1.05 || lu > d.size * 3.5) return;
      const off = Math.acos(Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / lu / lv)), [wd, wb] = [d.size / lu, b.size / lv];
      found.push([(wd * 0.5 + wb * 0.5 - off) * Math.min(wd, wb), nth, k, off, wd, wb]);
    })));
    found.sort((a, b) => b[0] - a[0]).slice(0, 6).forEach((f) => console.log(`dark nth=${f[1]} at=${f[2]} apart ${f[3].toFixed(2)} wide ${f[4].toFixed(2)} before ${f[5].toFixed(2)}`));
  },
  list: () => { const p = into({ hour }); for (const it of deal(p, hour)) console.log(say(it, p.sky)); },
  /** From a system (`at`), looking at the nth of a kind, or from its own sun. */
  one: () => {
    const p = into({ hour: 24 }), g = p.sky, all = deal(p, hour), heart = g.holes.find((q) => q.giant), others = [];
    let it = all.filter((n) => n.kind === (opt.kind ?? 'birth'))[Number(opt.nth ?? 0)];
    // (A dark one: from the star that has it most nearly before the galaxy's bright middle.)
    const before = (s) => { const [a, b] = [[it.x - s.x, it.y - s.y, it.z - s.z], [heart.x - s.x, heart.y - s.y, heart.z - s.z]]; const [la, lb] = [Math.hypot(...a), Math.hypot(...b)]; return la > lb || la < it.size * 0.7 || la > it.size * 4 ? -9 : (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / la / lb; };
    if (opt.at === 'before') { const top = all.filter((n) => n.kind === 'dark' && n.size > 80).map((n) => { it = n; return [Math.max(...g.systems.map(before)), n]; }).sort((a, b) => b[0] - a[0]); console.log('dark ones before the middle:', top.slice(0, 5).map((t) => t[0].toFixed(3)).join(' ')); it = top[Number(opt.nth ?? 0)][1]; }
    // (Or from a star in or by the dark cloud, rolled out away from the galaxy's heart: the cloud then lies before the heart.)
    let within = -1;
    if (opt.at === 'through') { const near = all.filter((n) => n.kind === 'dark' && n.size > 85).map((n) => { const k = g.systems.map((s, q) => [Math.hypot(s.x - n.x, s.y - n.y, s.z - n.z) / n.size, q]).sort((a, b) => a[0] - b[0])[0]; return [...k, n]; }).sort((a, b) => a[0] - b[0]); console.log('stars by dark ones:', near.slice(0, 6).map((q) => q[0].toFixed(2)).join(' ')); [, within, it] = near[Number(opt.nth ?? 0)]; }
    const from = within >= 0 ? within : opt.at === 'before' ? g.systems.map((s, k) => [before(s), k]).sort((a, b) => b[0] - a[0])[0][1] : opt.at === undefined ? it.sun : opt.at === 'near' ? g.systems.map((s, k) => [Math.hypot(s.x - it.x, s.y - it.y, s.z - it.z), k]).filter(([, k]) => k !== it.sun).sort((a, b) => a[0] - b[0])[Number(opt.skip ?? 0)][1] : Number(opt.at);
    stand(p, from, { zoom: Number(opt.zoom ?? 0.05) });
    const to = within >= 0 ? heart : it;
    // (Rolled out from the star till the camera is `out` of the nebula's sizes from its middle.)
    if (opt.roll !== undefined) { g.visit.zoom = g.visit.shown = Number(opt.roll); }
    if (opt.out !== undefined) { const v = g.visit; let [a, b] = [0.02, 1e6]; let c = null; globalThis.__nebulae = (_p, _w, _h, camera) => { c = { ...camera }; }; for (let n = 0; n < 22; n += 1) { const m = Math.sqrt(a * b); v.zoom = v.shown = m; lookAt(p, to, Number(opt.turn ?? 0), Number(opt.rise ?? 0)); p.draw(); if (Math.hypot(c.x - it.x, c.y - it.y, c.z - it.z) > Number(opt.out) * it.size) b = m; else a = m; } v.zoom = v.shown = a; }
    if (it.kind === 'planetary' || it.kind === 'remnant') g.sb.how[it.sun] = L.of('starfieldplus/powers.ts').DWARF;
    lookAt(p, to, Number(opt.turn ?? 0), Number(opt.rise ?? 0));
    if (opt.front === '1') all.filter((n) => n !== it && n.kind === 'birth').forEach((n) => others.push(stood(n, g.systems, { side: 56 })));
    const ages = (opt.ages ?? String(it.age)).split(',').map(Number);
    const list = ages.map((age) => stood(it, g.systems, { age, off: opt.off === undefined ? [] : opt.off.split(',').map(Number) }));
    if (opt.both === '1') list.push(stood(it, g.systems, { off: it.suns.map((_, n) => n) }));
    const px = list.map((s) => shot(p, [s, ...others], { expose: Number(opt.expose ?? 1) }));
    png(path.join(out, (opt.name ?? name) + '.png'), px, px.length, W, H, Number(opt.big ?? 2), p.env.ground);
    console.log(say(it, g), 'from', from, 'off by', Math.hypot(g.systems[from].x - it.x, g.systems[from].y - it.y, g.systems[from].z - it.z).toFixed(0), `drawn in ${p.ms.toFixed(0)} ms, zoom ${(g.visit?.zoom ?? 0).toFixed(2)}, camera ${(Math.hypot(p.gcam.x - it.x, p.gcam.y - it.y, p.gcam.z - it.z) / it.size).toFixed(2)} sizes off, along ${L.of('starfieldplus/faraway.ts').farNow.along.toFixed(2)}`);
  },
  /** The whole galaxy from outside, its nebulae in place: as it is today beside as it would be. */
  galaxy: () => {
    const p = into({ hour: 24 }), g = p.sky, all = deal(p, hour);
    stand(p, Number(opt.at ?? 0), { zoom: 1 });
    const Z = L.of('starfieldplus/framing.ts'); const most = Z.zoomMost(g, g.visit, p.gv());
    g.visit.zoom = g.visit.shown = most ** Number(opt.share ?? 0.9);
    Object.assign(g.visit, { pitch: Number(opt.pitch ?? -0.9), yaw: Number(opt.yaw ?? 0.6) });
    p.skip(3);
    const list = all.map((it) => stood(it, g.systems, { side: it.kind === 'birth' ? 48 : 32 }));
    globalThis.__nebulae = undefined; LAW.on = true;
    for (let k = 0; k < 14; k += 1) { p.skip(1); p.draw(); }
    const today = Uint32Array.from(p.px, (c) => ((c & 0xffffff) === 0 ? p.env.ground : c));
    const px = shot(p, list, { expose: Number(opt.expose ?? 1) });
    png(path.join(out, (opt.name ?? name) + '.png'), opt.today === '1' ? [today, px] : [px], opt.today === '1' ? 2 : 1, W, H, Number(opt.big ?? 2), p.env.ground);
    console.log('galaxy', all.length, 'nebulae, zoom', g.visit.zoom.toFixed(0), 'of', most.toFixed(0), 'drawn in', p.ms.toFixed(0), 'ms');
  },
};
/** Several in one run: many "one nth=1" "one nth=2" ... */
if (require.main === module) {
  if (name !== 'many') SCENES[name]();
  else for (const line of rest) { const [scene, ...own] = line.split(' '); for (const k of Object.keys(opt)) delete opt[k]; Object.assign(opt, Object.fromEntries(own.map((a) => a.split('=')))); hour = Number(opt.hour ?? 24); SCENES[scene](); }
}
