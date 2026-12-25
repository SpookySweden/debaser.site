// check-cyclical-websky (DIVE part 4): inside a galaxy, the web's galaxies are its sky. Claims: 160 in it; at the hand-over each
// one on screen is where the web drew it (within 1 cell); some passed on the way in are behind; the sky is gone on leaving.
/*
 * Shares check-cyclical-dive's compiled folder; built with:
 *   npx tsc app/lib/backdrops/cyclical/dive.ts app/lib/backdrops/cyclical/def.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/backdrop.worker.ts app/lib/backdrops/knobs.ts app/lib/backdrops/engine.ts --outDir Temp/cyclical-dive-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 */
const assert = require('node:assert/strict');
const OUT = process.cwd() + '/Temp/cyclical-dive-out/backdrops';
const O = require(OUT + '/cyclical/dive.js'), S = require(OUT + '/cyclical/sim.js'), C = require(OUT + '/cyclical/cycle.js'), K = require(OUT + '/knobs.js');
// GL6b (2026-12-18): the spread (galaxies drawn up to 3x further apart, minute 4:48 to POINT B) is check-cyclical-spread's; this check's
// zoom, aim and picture claims are at today's distances, so the spread is off here.
require(OUT + '/cyclical/cosmology.js').SPREAD.on = false;
const G = require(OUT + '/starfieldplus/galaxy.js');
const { CYCLICAL_DEF } = require(OUT + '/cyclical/def.js');
const fs = require('fs');
const zlib = require('zlib');
const chunk = (type, data) => { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(td) >>> 0); return Buffer.concat([len, td, crc]); };
const writePng = (file, w, h, rgb) => { const raw = Buffer.alloc((w * 3 + 1) * h); for (let y = 0; y < h; y += 1) rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3); const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2; fs.writeFileSync(file, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])); };
S.AUTO.on = false;
let t = C.CYCLE_EPOCH + 24 * 3600000 + 0.3 * 3600000;
S.CYCLICAL_CLOCK.now = () => t;
const [W, H] = [320, 180];
const v = K.parseValues(CYCLICAL_DEF, {}), env = { w: W, h: H, pointer: null, solids: [], random: Math.random, ground: 0 };
const e = O.omegaEngine, s = e.init(env, v), px = new Uint32Array(W * H);
// (What is made in slices reads this clock: by the real one it got less done in a picture on a crowded machine, another way in was flown, and the check was red 30 times of 72 over nothing, 2026-12-25.)
let tick = 0;
S.CYCLICAL_CLOCK.perf = () => (tick += 0.02);
const run = () => { t += 1000 / 60; e.step(s, v, env); e.render(s, v, px, {}, env); };
run();
const dot = Number(process.argv[3] ?? 5822);
const cam = S.camForDot(s.cosmos, dot, 4, W * 0.5, H * 0.5, env);
s.cosmos.root.cam = { ...cam };
s.cosmos.root.camTo = { ...cam };
env.pointer = { x: W * 0.5, y: H * 0.5, down: false };
const shots = [];
let last = null;
for (let k = 0; k < 90 && s.rung !== 'galaxy'; k += 1) {
  e.action(s, 'wheel-in', v, env);
  for (let j = 0; j < 7 && s.rung !== 'galaxy'; j += 1) { run(); last = px.slice(); }
}
for (let j = 0; j < 3 && s.rung !== 'galaxy'; j += 1) { run(); last = px.slice(); }
const webCam = { ...s.cosmos.root.cam };
console.log('rung', s.rung, 'dot', s.dot, 'sky', s.sky ? s.sky.length : null);
shots.push(last);
run();
shots.push(px.slice());
const keep = s.sky;
s.sky = null;
e.render(s, v, px, {}, env);
const bare = px.slice();
shots.push(bare);
s.sky = keep;
e.render(s, v, px, {}, env);
let diff = 0;
for (let i = 0; i < px.length; i += 1) if (px[i] !== bare[i]) diff += 1;
console.log('cells the sky changes in the first galaxy frame', diff, `(${((diff / px.length) * 100).toFixed(1)}%)`);
if (keep) {
  const cam2 = s.galaxy.camera;
  const ahead = keep.filter((g) => g.x * cam2.fx + g.y * cam2.fy + g.z * cam2.fz > 0.2).length;
  assert.ok(keep.length - ahead > 0, 'some passed on the way in are behind');
  console.log('ahead of the camera', ahead, 'behind', keep.length - ahead, 'sizes (cells at focal)', keep.slice(0, 6).map((g) => (g.size * cam2.focal).toFixed(1)).join(' '));
}
if (keep) {
  const c = s.galaxy.camera;
  const gaps = [];
  for (const g of keep) {
    const depth = g.x * c.fx + g.y * c.fy + g.z * c.fz;
    if (depth < 0.2) continue;
    const sx = W / 2 + ((g.x * c.rx + g.y * c.ry + g.z * c.rz) / depth) * c.focal;
    const sy = H / 2 - ((g.x * c.ux + g.y * c.uy + g.z * c.uz) / depth) * c.focal;
    const web = S.dotAt(s.cosmos, g.dot, env, webCam);
    if (web.x < 0 || web.x >= W || web.y < 0 || web.y >= H) continue;
    gaps.push([g.dot, Math.hypot(sx - web.x, sy - web.y).toFixed(1), sx.toFixed(0) + ',' + sy.toFixed(0), web.x.toFixed(0) + ',' + web.y.toFixed(0)]);
  }
  assert.ok(gaps.length >= 3, 'some of the sky is on screen at the hand-over: ' + gaps.length);
  for (const g of gaps) assert.ok(Number(g[1]) <= 1, 'each where the web drew it, within a cell: ' + JSON.stringify(g));
  console.log('on screen in the web', gaps.length, 'gaps (dot, cells, sky at, web at):', JSON.stringify(gaps.slice(0, 8)));
  const gd = S.dotAt(s.cosmos, s.dot, env, webCam);
  console.log('the galaxy itself on the web at', gd.x.toFixed(0), gd.y.toFixed(0));
}
if (keep) {
  // (1, the rest) Each on screen as long, as flat and as tilted as the web drew it (within 15% and 10 degrees), unless the
  // budget made it smaller.
  const c = s.galaxy.camera;
  const longs = keep.map((g) => (g.size * c.focal) / Math.max(0.05, g.x * c.fx + g.y * c.fy + g.z * c.fz));
  let checked = 0;
  keep.forEach((g, k) => {
    const depth = g.x * c.fx + g.y * c.fy + g.z * c.fz;
    if (depth < 0.2) return;
    const web = S.dotAt(s.cosmos, g.dot, env, webCam);
    if (web.x < 0 || web.x >= W || web.y < 0 || web.y >= H) return;
    const own = S.webOvalOf(s.cosmos, g.dot, S.dotZoom(s.cosmos, g.dot, webCam));
    const half = Math.max(0.6, own.half);
    const budgeted = half > 3 && longs[k] < half * 0.85 && Math.abs(longs[k] - 3) < 0.45;
    if (!budgeted) assert.ok(Math.abs(longs[k] - half) <= half * 0.15, `dot ${g.dot} as long as the web drew it: ${longs[k].toFixed(2)} and ${half.toFixed(2)}`);
    assert.ok(Math.abs(g.flat - own.flat) <= 0.05, `dot ${g.dot} as flat: ${g.flat.toFixed(2)} and ${own.flat.toFixed(2)}`);
    const turn = Math.abs(((g.lean - own.lean + Math.PI * 1.5) % Math.PI) - Math.PI / 2);
    assert.ok(own.flat > 0.95 || turn <= (10 * Math.PI) / 180, `dot ${g.dot} tilted as the web drew it: ${((turn * 180) / Math.PI).toFixed(1)} degrees`);
    checked += 1;
  });
  assert.ok(checked >= 3, 'some measured: ' + checked);
  // (4) The budget: ovals over 3 cells at the hand-over, 24 at most.
  // (Each as long as it is seen looking straight at it, all 160.)
  const big = keep.filter((g) => g.size * c.focal > 3.05).length;
  assert.ok(big <= 24, 'ovals over 3 cells: ' + big);
  // (3) None drawn over a cell of the galaxy's, and light 0.6: each oval, alone, no brighter than half its web ink (its core
  // cell aside), seen from just outside where the sky is whole.
  const outer = s.galaxy.outer.p;
  s.galaxy.outer.p = 0.5;
  const draw = (list) => { s.sky = list; const p = new Uint32Array(W * H); e.render(s, v, p, {}, env); return p; };
  const bare = draw([]);
  const whole = draw(keep);
  let over = 0;
  for (let i = 0; i < bare.length; i += 1) if (bare[i] !== 0 && whole[i] !== bare[i]) over += 1;
  assert.ok(over === 0, 'none drawn over a cell of the galaxy\'s: ' + over);
  s.sky = keep;
  s.galaxy.outer.p = outer;
  console.log('measured', checked, 'over 3 cells', big, 'cells over the galaxy', over);
}
for (let k = 0; k < 17; k += 1) e.action(s, 'left', v, env);
for (let k = 0; k < 90; k += 1) run();
if (keep) {
  // Light 0.6, turned round where more of the sky is in view: each oval alone no brighter than half its web ink (its core aside),
  // and none over a cell of the galaxy's.
  const c = s.galaxy.camera;
  const outer = s.galaxy.outer.p;
  s.galaxy.outer.p = 0.5;
  const draw = (list) => { s.sky = list; const p = new Uint32Array(W * H); e.render(s, v, p, {}, env); return p; };
  const bare = draw([]);
  const whole = draw(keep);
  let over = 0;
  for (let i = 0; i < bare.length; i += 1) if (bare[i] !== 0 && whole[i] !== bare[i]) over += 1;
  assert.ok(over === 0, 'turned: none drawn over a cell of the galaxy\'s: ' + over);
  const top = (p) => Math.max(p & 255, (p >> 8) & 255, (p >> 16) & 255);
  // (Few of the 160 are in any one view: the six biggest are each set in view, each in its own place, to be measured.)
  const spots = [[-0.45, 0.2], [0.45, 0.2], [-0.45, -0.2], [0.45, -0.2], [-0.2, 0.3], [0.2, -0.3]];
  const placed = [...keep].sort((a, b) => b.size - a.size).slice(0, 6).map((g0, n) => {
    const [a, b] = spots[n];
    const d = [c.fx + a * c.rx + b * c.ux, c.fy + a * c.ry + b * c.uy, c.fz + a * c.rz + b * c.uz];
    const l = Math.hypot(d[0], d[1], d[2]);
    const depth = 1 / l;
    // (Each at least 30 cells long, so cells outside its core are near enough to it to be bright when the light is wrong: the
    // capped sky's own are about 4 cells, all faint edge.)
    const g = { ...g0, x: d[0] / l, y: d[1] / l, z: d[2] / l, size: Math.max(g0.size, (30 * depth) / c.focal) };
    return { g, x: W / 2 + ((a / l) / depth) * c.focal, y: H / 2 - ((b / l) / depth) * c.focal, long: (g.size * c.focal) / depth };
  });
  let lit = 0;
  for (const { g, x: cx, y: cy, long } of placed.slice(0, 6)) {
    const one = draw([g]);
    const ink = top(S.webInkOf(s.cosmos, g.dot));
    for (let i = 0; i < one.length; i += 1) {
      if (one[i] === bare[i]) continue;
      const [x, y] = [i % W, Math.floor(i / W)];
      if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) < Math.max(1.5, long * 0.25)) continue;
      lit += 1;
      assert.ok(top(one[i]) <= ink * 0.5 + 2, `dot ${g.dot} at light 0.6: a cell ${top(one[i])} against its ink ${ink}`);
    }
  }
  // (Since LIFT.gone caps the sky at the web's own sizes (Luke's light void, 12-12), the ovals here are about 4 cells long: each placed one must still give a cell outside its core to test.)
  assert.ok(lit >= placed.length, 'the ovals drawn: ' + lit + ' (' + placed.length + ' in view)');
  console.log('turned round:', placed.length, 'in view, longest', placed.slice(0, 4).map((p) => p.long.toFixed(1)).join(' '), 'oval cells measured', lit, 'over the galaxy', over);
  s.sky = keep;
  s.galaxy.outer.p = outer;
}
shots.push(px.slice());
const [PW, PH] = [W * 2 + 2, H * 2 + 2];
const rgb = Buffer.alloc(PW * PH * 3, 90);
shots.forEach((p, n) => {
  const [ox, oy] = [(n % 2) * (W + 2), Math.floor(n / 2) * (H + 2)];
  for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
    const c = p[y * W + x], o = ((oy + y) * PW + ox + x) * 3;
    rgb[o] = c & 255; rgb[o + 1] = (c >> 8) & 255; rgb[o + 2] = (c >> 16) & 255;
  }
});

assert.equal(keep?.length, 160, 'the sky has the 160 nearest');
for (let k = 0; k < 400 && s.rung !== 'cosmos'; k += 1) { e.action(s, 'wheel-out', v, env); for (let j = 0; j < 7; j += 1) run(); if (k % 20 === 19) for (let j = 0; j < 40; j += 1) run(); }
assert.equal(s.rung, 'cosmos', 'rolled back out to the web');
assert.ok((s.sky ?? null) === null && G.farSky.list === null, 'and the sky is gone with the galaxy');
console.log('check-cyclical-websky: ok');
