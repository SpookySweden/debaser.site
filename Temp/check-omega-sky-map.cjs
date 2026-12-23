/**
 * THE SKY FOLLOWS THE MAP (`cyclical/nightmap.ts`, `starfieldplus/nightsky.ts`): close to a star or a world, the far galaxies are the web's own.
 *   1. how many there are is the map's own share alight at that hour, counted here again from the rails: none before the first is lit, none once all are taken,
 *      none for who stays on past the turn;
 *   2. every one long enough to have a shape stands where one of the map's neighbours is, alight now; and those neighbours that the galaxy's own stars do not hide are there;
 *   3. in all the sky at most four have a shape, the nearest on the map; every other is a single cell;
 *   4. out in the gulf and at the galaxy's far end, where the sky is the web's own ovals: every one drawn is alight on the map now, every one alight is
 *      there, as strong as it is alight, and none stands there before the first is lit (LOOSE ENDS, 2026-12-23: all 160 did);
 * `--plants [0,1]`: each bug below put into a copy of the code, which must turn this check red.      Run: node Temp/check-omega-sky-map.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..');
const DIR = path.join('app', 'lib', 'backdrops');
const PLANTS = [
  ['the old curve in place of the map\'s share', 'starfieldplus/draw-behind.ts', '(farSky.share ?? hour.galaxies)', 'hour.galaxies'],
  ['neighbours shown whether they are alight or not', 'cyclical/nightmap.ts', 'const lit = alight(cycle, g.dot, f);', 'const lit = 1;'],
  ['neighbours in other places than the map\'s', 'cyclical/nightmap.ts', 'list.push({ x: g.x, y: g.y, z: g.z,', 'list.push({ x: g.z, y: g.y, z: -g.x,'],
  ['every neighbour with a shape', 'cyclical/nightmap.ts', '  shapes: 4,', '  shapes: 160,'],
  ['the gulf\'s sky as it was when you went in', 'cyclical/dive.ts', 'skyShown(state, state.sky ? skyLit(state.cosmos.cycle, state.sky, farSky.hour, inks, palette, env.ground ?? 0) : null)', 'skyShown(state)'],
  ['a neighbour drawn large', 'starfieldplus/nightsky.ts', '  cells: 3,', '  cells: 12,'],
];
if (process.argv.includes('--plants')) {
  let bad = 0;
  const only = process.argv[process.argv.indexOf('--plants') + 1];
  PLANTS.forEach(([name, file, from, to], n) => {
    if (only !== undefined && !only.split(',').includes(String(n))) return;
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sky-map-'));
    try {
      fs.cpSync(path.join(ROOT, 'app', 'lib'), path.join(tmp, 'app', 'lib'), { recursive: true });
      const at = path.join(tmp, DIR, file);
      const text = fs.readFileSync(at, 'utf8').replace(/\r\n/g, '\n');
      assert.equal(text.split(from).length, 2, `the plant "${name}" finds its line once in ${file}`);
      fs.writeFileSync(at, text.replace(from, () => to));
      const run = spawnSync(process.execPath, [__filename], { encoding: 'utf8', env: { ...process.env, NIGHT_SKY_TREE: tmp } });
      const said = (run.stderr.match(/AssertionError[^\n]*: ([^\n]*)/) ?? [])[1];
      const caught = run.status !== 0 && said !== undefined;
      if (!caught) bad += 1;
      console.log(`${caught ? 'caught' : 'MISSED'} ${n} ${name}${caught ? `: ${said.slice(0, 160)}` : ` (${run.status}) ${run.stderr.slice(0, 300)}`}`);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
  process.exit(bad === 0 ? 0 : 1);
}

const P = require('./NIGHT-SKY/pictures.cjs');
const { L, W, H } = P;
const C = L.of('cyclical/cycle.ts'), S = L.of('cyclical/sim.ts');
const N = L.of('starfieldplus/nightsky.ts'), A = L.of('starfieldplus/faraway.ts'), M = L.of('cyclical/nightmap.ts');
P.LAW.on = true;
let held = 0;
const claim = (what, run) => { run(); held += 1; console.log(`  ok  ${what}`); };
/** What the last picture's small galaxies were told, and what they put down, one patch at a time: its length, and its middle. */
const last = { look: null, camera: null, patches: [], drawn: 0 };
const small = N.drawSmall;
N.drawSmall = (px, w, h, camera, look) => {
  const was = px.slice();
  last.drawn = small(px, w, h, camera, look);
  Object.assign(last, { look, camera, patches: [] });
  const seen = new Uint8Array(px.length);
  for (let i = 0; i < px.length; i += 1) {
    if (seen[i] !== 0 || px[i] === was[i]) continue;
    const todo = [i], cells = [];
    seen[i] = 1;
    while (todo.length > 0) {
      const at = todo.pop(), x = at % W, y = (at - x) / W;
      cells.push([x, y]);
      for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) { const k = (y + dy) * W + x + dx; if (x + dx >= 0 && x + dx < W && y + dy >= 0 && y + dy < H && seen[k] === 0 && px[k] !== was[k]) { seen[k] = 1; todo.push(k); } }
    }
    const xs = cells.map(([x]) => x), ys = cells.map(([, y]) => y);
    last.patches.push({ long: Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) + 1, x: xs.reduce((a, b) => a + b, 0) / xs.length + 0.5, y: ys.reduce((a, b) => a + b, 0) / ys.length + 0.5 });
  }
  return last.drawn;
};
// (Kept in by hand past its hole taking it: nobody is left in one that is gone, `way-out.ts`; the sky's law is held at every hour all the same.)
L.of('cyclical/way-out.ts').whyGone = () => null;
let at = 0;
const clock = (m) => { at = m; S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * 3_600_000 + Math.round((m / 60) * 600_000); };
const on = (p, m, steps = 4) => { const from = at; for (let n = 1; n <= steps; n += 1) { clock(from + ((m - from) * n) / steps); if (at >= 60) p.st.phase = null; p.skip(2); p.draw(); } p.skip(70); Object.assign(last, { look: null, patches: [], drawn: 0 }); p.draw(); };
const place = (g) => { const c = last.camera, d = g.x * c.fx + g.y * c.fy + g.z * c.fz; return d < 0.2 ? null : [W / 2 + ((g.x * c.rx + g.y * c.ry + g.z * c.rz) / d) * c.focal, H / 2 - ((g.x * c.ux + g.y * c.uy + g.z * c.uz) / d) * c.focal]; };

at = 18;
const p = P.into({ kind: 'spiral', hour: 18 });
const k = P.near(p.sky, 0.97);
P.stand(p, k, { zoom: 0.05 });
const { cycle } = p.st.cosmos;
/** The map's share alight, counted here from the rails. */
const counted = (f) => { let [now, ever] = [0, 0]; for (let i = 0; i < cycle.matter.n; i += 1) if (cycle.ignite[i] < 1) { ever += 1; if (cycle.ignite[i] <= f && f < cycle.swallow[i]) now += 1; } return now / ever; };

claim('how many is the map\'s own share alight, at every hour', () => {
  for (const m of [18, 22, 27, 33, 40, 46]) {
    on(p, m);
    assert.ok(last.look !== null, `minute ${m}: the sky asks for its galaxies`);
    const share = last.look.share / A.farNow.along;
    const most = share / Math.max(1e-9, counted(m / 60));
    assert.ok(Math.abs(most - 0.16) < 0.01, `minute ${m}: ${share.toFixed(3)} of them, for ${counted(m / 60).toFixed(3)} alight on the map`);
  }
  assert.equal(M.shareAlight(cycle, 0.2), 0, 'none before the first is lit');
  assert.equal(M.nightOf(cycle, p.st.sky, 0.2, () => () => 1).length, 0, 'nor any of the neighbours');
});
claim('each one with a shape is one of the map\'s nearest four, where the map has it and alight; every other is a single cell', () => {
  let [shapes, there, asked] = [0, 0, 0];
  // (Two hours when most of the nearest are alight, and one when holes have taken them.)
  for (const m of [27, 23, 47]) {
    if (m < at) { clock(m - 1); p.skip(70); }
    on(p, m);
    // (Turned to look straight at each of the nearest four, and somewhere else.)
    for (const g of [...p.st.sky.slice(0, 4), { x: 1, y: 0.1, z: 0 }]) {
      Object.assign(p.st.galaxy.visit, { yaw: Math.atan2(g.x, g.z), pitch: Math.max(-1.2, Math.min(1.2, Math.atan2(g.y, Math.hypot(g.x, g.z)))) + 0.12 });
      delete p.st.galaxy.visit.aside;
      p.skip(2);
      p.draw();
      const real = (last.look.real ?? []);
      const lit = new Set(p.st.sky.filter((g) => cycle.ignite[g.dot] < m / 60 && m / 60 < cycle.swallow[g.dot]).map((g) => `${g.x.toFixed(6)},${g.y.toFixed(6)}`));
      const map = p.st.sky.slice(0, 4).filter((g) => lit.has(`${g.x.toFixed(6)},${g.y.toFixed(6)}`)).map(place).filter((c) => c !== null);
      assert.ok(real.filter((g) => g.shape > 0).length <= 4, `at most four in all the sky have a shape (${real.filter((g) => g.shape > 0).length})`);
      assert.ok(last.patches.every((one) => one.long <= 6), 'none is over six cells');
      for (const one of last.patches) {
        if (one.long <= 2) continue; // (two single ones may touch)
        shapes += 1;
        assert.ok(map.some(([x, y]) => Math.hypot(x - one.x, y - one.y) <= 4), `minute ${m}: one ${one.long} cells long at ${one.x.toFixed(0)}, ${one.y.toFixed(0)} is none of the map's nearest four alight now`);
      }
      for (const g of real) {
        const c = place(g);
        if (c === null || c[0] < 3 || c[0] > W - 3 || c[1] < 3 || c[1] > H - 3 || g.lit < 0.9 || last.look.before(g.x, g.y, g.z) > 0.2) continue;
        asked += 1;
        if (last.patches.some((one) => Math.hypot(c[0] - one.x, c[1] - one.y) <= 4)) there += 1;
      }
    }
  }
  assert.ok(shapes >= 3, `there are some to judge (${shapes})`);
  assert.ok(asked > 10 && there / asked > 0.7, `the neighbours nothing hides are seen (${there} of ${asked}; the rest behind a star or a world)`);
});
claim('none once all are taken, nor for who stays past the turn', () => {
  P.stand(p, k, { zoom: 0.05 });
  for (const m of [57, 62, 76]) { on(p, m, 6); assert.equal(last.drawn, 0, `minute ${m}: ${last.drawn} are drawn`); }
});
claim('out in the gulf and at the far end too: those alight on the map now, and no other', () => {
  const GX = L.of('starfieldplus/galaxy.ts');
  const whole = GX.drawGalaxy;
  let told = null;
  GX.drawGalaxy = (...a) => { told = GX.farSky.list; return whole(...a); };
  let [some, coming] = [0, 0];
  for (const zoom of [40, 400]) {
    clock(18);
    P.stand(p, k, { zoom: 1 });
    Object.assign(p.st.galaxy.visit, { zoom, shown: zoom });
    for (const m of [1, 3, 9, 14, 17, 22, 30, 46, 50, 57]) {
      clock(m);
      told = null;
      p.draw();
      const f = m / 60;
      assert.ok(Array.isArray(told), `minute ${m}, ${zoom} times out: the sky is handed a list`);
      const due = new Set(p.st.sky.filter((g) => cycle.ignite[g.dot] < f && f < cycle.swallow[g.dot]).map((g) => g.dot));
      const dark = told.filter((g) => !due.has(g.dot));
      assert.equal(dark.length, 0, `minute ${m}, ${zoom} times out: ${dark.length} galaxies stand in the sky that are not alight on the map`);
      // (At the far end the web's own picture takes over from them: none is handed there.)
      if (told.length === 0 && due.size > 0) { assert.ok(p.st.galaxy.outer.p >= 0.9, `minute ${m}, ${zoom} times out: ${due.size} are alight on the map and none is in the sky`); continue; }
      assert.equal(told.length, due.size, `minute ${m}, ${zoom} times out: every one alight on the map is there`);
      some += told.length;
      const light = (ink) => (ink & 255) + ((ink >> 8) & 255) + ((ink >> 16) & 255);
      for (const g of told) if (f - cycle.ignite[g.dot] < 0.003) { coming += 1; assert.ok(light(g.ink) < 90, `minute ${m}: one that has only just been lit is still faint (${light(g.ink)})`); }
    }
  }
  GX.drawGalaxy = whole;
  assert.ok(coming > 0, 'and one that has only just been lit');
  assert.ok(some > 50, `there are some to judge (${some}, ${coming} of them just lit)`);
});
console.log(`check-omega-sky-map: ${held} claims hold`);
