/**
 * DARK CLOUDS LIKE STONES (docs/lanes/the-sky/FEEDBACK.md, 25 December, 22:53Z): from a galaxy whole down among its arms its dark clouds stood before the glow as grey and brown lumps beside the arms' own black lanes. The same way in is
 * gone twice, with them and with none, and laid cell over cell.
 *   1 no cell of a dark cloud is brighter than what is there without it, from the galaxy whole till the arms have gone, but by one one is nearer to than its own size
 *   2 ...nor does one stand before the bare glow from farther off than two and a half of its sizes: there the lanes are the arms' own
 *   3 the clouds that give birth to suns are there as before: the way holds some
 *   4 as one comes near one it is there, and takes light away
 *   5 no cloud of either kind has holes: no cell by it is far darker than the four round it, where the same cell without the cloud isn't; at no share of its coming
 * Run: node Temp/check-omega-stones.cjs        --plants: each planted fault must be caught
 */
const assert = require('node:assert/strict'), { spawnSync } = require('node:child_process'), { side, dotOf, into, ROOT } = require('./hearth/kit.cjs'), argv = process.argv.slice(2), opt = (n) => { const i = argv.indexOf(n); return i < 0 ? null : argv[i + 1]; };
const LIVE = 'starfieldplus/nebula/live.ts', FAR = 'Math.max(Math.min(1, bandNow.seam + (dark ? bandNow.arms : 0)), Math.min(1, farNow.along * 2.5))';
const PLANTS = {
  dots: [LIVE, 'if (bandNow.arms > 0) putEvenly(', 'if (bandNow.arms > 2) putEvenly(', '5'],
  holes: ['starfieldplus/draw-gas.ts', 'if (bare !== null && ARMS.on) comeEvenly', 'if (bare !== null && !ARMS.on) comeEvenly', '5'],
  stones: [LIVE, FAR, 'Math.max(bandNow.seam, Math.min(1, farNow.along * 2.5))', '1'],
  untold: ['starfieldplus/draw-gas.ts', '  bandNow.arms = ARMS.on ? f.hearth : 0;\n', '', '1'],
  black: [LIVE, "c.stood.making.kind !== 'dark' ? 1 : 1 - farPart()", "c.stood.making.kind !== 'dark' ? 1 : 1 - 0 * farPart()", '2'],
  never: [LIVE, 'Math.max(0, Math.min(1, c.off - 1.5))', 'Math.min(1, c.off * 99)', '4'],
};
/** In by the wheel from the galaxy whole, its helper by hand and always in time; `none`: with no 'dark' clouds, or with none at 'all'. */
function ride(none, plants, spot = false) {
  const none_ = [LIVE, 'const thereYet = (c: Cloud | undefined): number => ', `const thereYet = (c: Cloud | undefined): number => ${none === 'all' ? '1 > 0' : "c?.stood.making.kind === 'dark'"} ? 0 : `];
  const w = 384, h = 216, me = side(ROOT, { hearth: true, w, h, f: 0.42, plants: [...plants, ...(none !== '' ? [none_] : [])] }), L = me.L, HP = L('starfieldplus/nebula/helper.ts'), line = [];
  HP.nebulaThread.start = () => { const answers = [], helper = HP.makeHelper((m) => answers.push(m), () => 0), it = { onmessage: null, onerror: null, terminate() {}, postMessage: (m) => line.push(() => { helper.take(structuredClone(m)); while (helper.more()) helper.goOn(); while (answers.length > 0) it.onmessage?.({ data: answers.shift() }); }) }; return it; };
  me.act(L('starfieldplus/arms.ts').ARMS_ON); while (!L('starfieldplus/posts-haze.ts').foldsAhead());
  const g = into(me, dotOf(me, 'spiral', 1, ['burning', 'young'])), R = g.portrait.radius, W = L('starfieldplus/whereabouts.ts'), N = L(LIVE), cam = () => W.galaxyCameraOf(g), rows = [];
  const pics = (n) => { for (let k = 0; k < n; k += 1) { me.step(); if (k % 3 === 2) me.draw(); while (line.length > 0) line.shift()(); } me.draw(); };
  me.env.pointer = { x: w / 2, y: h / 2, down: false }; for (let k = 0; k < 12 && Math.hypot(cam().x, cam().y, cam().z) / R < 2.5; k += 1) { me.act('wheel-out'); pics(26); } pics(90);
  const seen = (s) => { const c = cam(), d = [s.x - c.x, s.y - c.y, s.z - c.z], q = d[0] * c.fx + d[1] * c.fy + d[2] * c.fz; return q <= 0 ? null : { x: w / 2 + ((d[0] * c.rx + d[1] * c.ry + d[2] * c.rz) * c.focal) / q, y: h / 2 - ((d[0] * c.ux + d[1] * c.uy + d[2] * c.uz) * c.focal) / q, off: Math.hypot(...d) }; };
  const clouds = () => N.standingNow(g), dark = () => clouds().filter((c) => c.making.kind === 'dark');
  // (To a sun half way out.)
  const near = (s) => Math.min(...dark().map((c) => Math.hypot(s.x - c.x, s.y - c.y, s.z - c.z) / c.size)), could = g.systems.map((s, k) => ({ s, k, r: Math.hypot(s.x, s.z) / R })).filter(({ s, r }) => r > 0.3 && r < 0.7 && s.planets.length > 0 && seen(s)), sun = (could.filter(({ s }) => near(s) > 2)[Math.floor(could.length * 0.3)]).k;
  const row = (k) => ({ k, px: me.px.slice(), arms: L('starfieldplus/sky-band.ts').bandNow.arms, seam: L('starfieldplus/sky-band.ts').bandNow.seam, clouds: clouds().map((c) => ({ kind: c.making.kind, ...(seen(c) ?? { x: -9999, y: -9999, off: Math.hypot(c.x - cam().x, c.y - cam().y, c.z - cam().z) }), size: c.size, wide: (c.size * cam().focal) / (seen(c)?.off ?? Infinity) })) });
  for (let k = 0; k < 24; k += 1) {
    const p = seen(g.systems[sun]); if (p) me.env.pointer = { x: p.x, y: p.y, down: false };
    me.act('wheel-in'); pics(48);
    rows.push(row(k));
    // (Then the clouds alone are seen from beside a dark one, so many of its sizes off, among arms that are whole.)
    if (spot && k === 11) {
      const one = clouds().filter((c) => c.making.kind === 'dark').sort((p, q) => (p.name < q.name ? -1 : 1))[0], own = N.drawNebulae; let far = 0; rows.length = 0;
      N.drawNebulae = (sky, px, w_, h_, c, how) => own(sky, px, w_, h_, { ...c, x: one.x - c.fx * far * one.size, y: one.y - c.fy * far * one.size, z: one.z - c.fz * far * one.size }, how);
      for (const off of [1.4, 2.7]) { far = off; pics(240); rows.push({ ...row(off), near: off }); }
      break;
    }
    if (g.visit?.system === sun && Math.hypot(g.systems[sun].x - cam().x, g.systems[sun].y - cam().y, g.systems[sun].z - cam().z) / R < 0.004) break;
  }
  return { rows, w, h, sun, ground: me.ground };
}
const light = (p) => 0.3 * (p & 255) + 0.5 * ((p >>> 8) & 255) + 0.2 * ((p >>> 16) & 255);
/** Cells far darker than each of the four round them, where a cloud has made them so (`bare`: with none). */
function holesIn(px, bare, { w, h, ground }) {
  let n = 0; const at = (x, y) => light(px[y * w + x] || ground);
  for (let y = 1; y < h - 1; y += 1) for (let x = 1; x < w - 1; x += 1) { if (px[y * w + x] === bare[y * w + x]) continue; const l = at(x, y); if (Math.min(at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)) - l > 25) n += 1; }
  return n;
}
/** The cells of both that differ, and which cloud each lies on (the nearest dark one it is within 1.4 of). */
function beside(A, B, C = B) {
  assert.equal(A.sun, B.sun); assert.ok(Math.abs(A.rows.length - B.rows.length) < 2);
  return A.rows.slice(0, B.rows.length).map((a, n) => {
    const b = B.rows[n], out = { k: n, near: a.near, arms: a.arms, seam: a.seam, dark: a.clouds.filter((c) => c.kind === 'dark' && c.wide > 3).length, birth: a.clouds.filter((c) => c.kind === 'birth' && c.wide > 3).length, up: 0, down: 0, farUp: 0, farDown: 0, holes: holesIn(a.px, C.rows[n].px, A) };
    for (let i = 0; i < a.px.length; i += 1) {
      const by = light(a.px[i] || A.ground) - light(b.px[i] || B.ground); if (Math.abs(by) <= 6) continue;
      const [x, y] = [i % A.w, (i / A.w) | 0], c = a.clouds.filter((q) => q.kind === 'dark' && q.off < Infinity && Math.hypot(q.x - x, q.y - y) < 1.4 * q.wide).sort((p, q) => p.off - q.off)[0], far = c === undefined ? 0 : c.off / c.size;
      if (by > 0) { out.up += 1; if (far > 1) out.farUp += 1; } else { out.down += 1; if (far > 2.6) out.farDown += 1; }
    }
    return out;
  });
}
if (argv.includes('--plants')) {
  let bad = 0; for (const [name, [, , , claim]] of Object.entries(PLANTS)) { const r = spawnSync(process.execPath, [__filename, '--plant', name], { encoding: 'utf8' }), caught = r.status !== 0 && r.stderr.includes(`AssertionError [ERR_ASSERTION]: ${claim} `); bad += caught ? 0 : 1; console.log(`${caught ? 'caught' : 'MISSED'} ${name} (claim ${claim}): ${(/ERR_ASSERTION\]: (.*)/.exec(r.stderr)?.[1] ?? r.stdout).slice(0, 160)}`); }
  process.exit(bad);
}
const plants = opt('--plant') === null ? [] : [PLANTS[opt('--plant')].slice(0, 3)], A = ride('', plants), rows = beside(A, ride('dark', plants), ride('all', plants));
if (argv.includes('--say')) for (const r of rows) console.log(JSON.stringify(r));
const way = rows.filter((r) => r.seam < 0.5), sum = (l, k) => l.reduce((s, r) => s + r[k], 0);
assert.ok(way.length >= 8 && way.some((r) => r.dark >= 2), `0 (${way.length} rolls among the arms, at most ${Math.max(...way.map((r) => r.dark))} dark clouds in sight: this way proves nothing)`);
assert.ok(way.some((r) => r.birth >= 2), '3 no cloud with new suns on the whole way');
assert.ok(sum(way, 'farUp') <= 20, `1 ${sum(way, 'farUp')} cells of dark clouds are brighter than what is behind them (roll ${way.reduce((a, b) => (b.farUp > a.farUp ? b : a)).k} the most)`);
assert.ok(sum(way, 'farDown') <= 40 * way.length, `2 ${sum(way, 'farDown')} cells of far dark clouds stand before the glow`);
const holes = way.reduce((a, b) => (b.holes > a.holes ? b : a)); assert.ok(holes.holes <= 8, `5 ${holes.holes} holes in the picture of roll ${holes.k}`);
const close = beside(ride('', plants, true), ride('dark', plants, true)); if (argv.includes('--say')) for (const r of close) console.log(JSON.stringify(r));
const [by, afar] = close.map((r) => r.down); assert.ok(by > 2000 && by > 5 * afar, `4 beside a dark cloud, 1.4 of its sizes off, ${by} cells are darker for it, 2.7 off ${afar}`);
console.log(`ok   ${way.length} rolls among the arms with up to ${Math.max(...way.map((r) => r.dark))} dark clouds in sight: ${sum(way, 'farUp')} cells brighter, ${sum(way, 'farDown')} darker for a far one; at most ${holes.holes} holes in a picture; beside one, 1.4 of its sizes off, ${by} cells darker, 2.7 off ${afar}`);
