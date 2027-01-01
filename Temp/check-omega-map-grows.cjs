/*
 * CYCLICAL OMEGA's map, NOTHING POPS: a black hole comes from nothing and grows to its full disc. From the real drawing, picture by picture:
 *   1. from before its birth to minutes after, its black disc never jumps and never shrinks, nor does the light round it come at once, nor its warm rim;
 *   2. once grown it is exactly the disc its mass says, and stays so;
 *   3. it is pointed at, and kept clear of words, by the disc that is drawn; what it does to the web goes by that disc too;
 *   4. it grows by the law its words and its galaxy's heart go by.
 *   5. one just born takes no other hole's bend away.
 * `--plants`: each fault of the list is put in and must be caught.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const PLANTS = [
  ['a hole at its full size from nothing', 'cycle.n) * comeOf(cycle, f, k);', 'cycle.n) * 0 + (f >= cycle.holes[k].born ? 1 : 0);'],
  ['its ring and its bend as wide as it will be', '* grown, grown: (k) => grownOf(cycle, f, k),', '* grown, grown: () => 1,'],
  ['only so many bend', 'const lenses = shown.flatMap(', 'const lenses = shown.slice(0, 6).flatMap(', 'one-hole-map.ts'],
  ['pointed at by the disc it will have', 'const r = Math.max(holeDisc(cycle, rails, k, low.s / low.k, env.h), 1);', 'const r = Math.max(discOf(rails.holeMass[k], low.s / low.k, env.h), 1);'],
  ['the words on the disc it will have', 'Math.max(holeDisc(cycle, rails, k, low.s / low.k, env.h), 1) + 1.5', 'Math.max(discOf(rails.holeMass[k], low.s / low.k, env.h), 1) + 1.5'],
  ['its pull on the web not told', ' grown: (k) => grownOf(cycle, rails.f, k), copiesOf };', ' copiesOf };'],
  ['never grown', 'cycle.n) * comeOf(cycle, f, k);', 'cycle.n) * comeOf(cycle, f, k) * 0.8;'],
];
if (process.argv.includes('--plants')) {
  let bad = 0;
  PLANTS.forEach(([name, from, to, other], n) => {
    const FILE = path.join('app', 'lib', 'backdrops', 'cyclical', other ?? 'sim.ts');
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'map-grows-'));
    try {
      fs.cpSync(path.join(ROOT, 'app', 'lib'), path.join(tmp, 'app', 'lib'), { recursive: true });
      const text = fs.readFileSync(path.join(tmp, FILE), 'utf8').replace(/\r\n/g, '\n');
      assert.equal(text.split(from).length, 2, `the plant "${name}" finds its line once`);
      fs.writeFileSync(path.join(tmp, FILE), text.replace(from, () => to));
      const run = spawnSync(process.execPath, [__filename], { encoding: 'utf8', env: { ...process.env, NIGHT_SKY_TREE: tmp } });
      const said = (run.stderr.match(/AssertionError[^\n]*?: ([^\n]*)/) ?? [])[1];
      if (run.status === 0 || said === undefined) bad += 1;
      console.log(run.status !== 0 && said !== undefined ? `caught ${n} ${name}: ${said.slice(0, 160)}` : `MISSED ${n} ${name} (${run.status}) ${run.stderr.slice(0, 300)}`);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
  process.exit(bad === 0 ? 0 : 1);
}

const P = require('./NIGHT-SKY/pictures.cjs');
const { map } = require('./NIGHT-SKY/map-grows.cjs');
const { L, E } = P;
// (ONE BLACK HOLE on, whichever way it ships: what is asked of a hole here is asked of the new one.)
L.of('cyclical/one-hole.ts').ONE_HOLE.on = true;
const C = L.of('cyclical/cosmology.ts');
const m = map();
const { cycle, rails } = m.st.cosmos;
const env = { w: m.w, h: m.h };
const ZOOM = 6;
const HOLE = E.pixel(0, 0, 0);
m.go(33);
const order = cycle.holes.map((q, k) => k).sort((a, b) => rails.holeMass[b] - rails.holeMass[a]);
const mids = [m.w / 2, m.h / 2];
/** The picture with hole `k` in its middle, `d` minutes after its birth: its disc's radius by its black cells, the cells of light close round it, and the warm ones. */
function look(k, d) {
  const at = cycle.holes[k].born * 60 + d;
  m.go(at);
  m.at(rails.holeX[k], rails.holeY[k], ZOOM);
  m.go(at);
  const px = m.draw();
  let black = 0;
  const lit = [];
  for (let y = mids[1] - 45; y < mids[1] + 45; y += 1) for (let x = mids[0] - 45; x < mids[0] + 45; x += 1) {
    const c = px[y * m.w + x];
    if (c === HOLE) black += 1;
    else if (c !== 0) {
      // (How far off the middle, and how much redder than blue: all of its warmth is added up, so none of it is missed or comes over a line at once.)
      lit.push([Math.hypot(x + 0.5 - mids[0], y + 0.5 - mids[1]), Math.max(0, (c & 255) - ((c >>> 16) & 255))]);
    }
  }
  const r = Math.sqrt(black / Math.PI);
  const close = lit.filter(([off]) => off < r + 5);
  return { r, warm: close.reduce((n, [, red]) => n + red, 0), ring: close.length };
}
let passed = 0;
const claim = (name, fn) => { fn(); passed += 1; console.log(`  ok  ${name}`); };
const JUDGED = [order[0], order[3], order[Math.floor(order.length / 3)]];

claim('a hole comes from nothing: no jump of its disc, its light or its warm rim, and it never shrinks', () => {
  for (const k of JUDGED) {
    const grown = (C.grownAt(cycle.holes[k].born) - cycle.holes[k].born) * 60;
    let was = look(k, -0.05);
    assert.equal(was.r, 0, `hole ${k}: nothing before it is born`);
    const full = look(k, grown + 0.2);
    was = look(k, -0.05);
    for (let d = 0.03; d < grown + 0.2; d += 0.03) {
      const now = look(k, d);
      const when = `hole ${k}, ${d.toFixed(2)} minutes after its birth`;
      assert.ok(now.r - was.r < 1.2, `${when}: its disc grows little by little (${was.r.toFixed(1)} to ${now.r.toFixed(1)} cells, ${full.r.toFixed(1)} when grown)`);
      assert.ok(now.r >= was.r - 0.35, `${when}: it never shrinks (${was.r.toFixed(1)} to ${now.r.toFixed(1)})`);
      assert.ok(now.ring - was.ring < Math.max(d < 0.1 ? 6 : d < 0.3 ? 12 : 26, was.ring * 0.12), `${when}: its light comes little by little (${was.ring} to ${now.ring} cells)`);
      assert.ok(now.warm - was.warm < Math.max(900, full.warm * 0.3), `${when}: its warm rim comes little by little (${was.warm} to ${now.warm}, ${full.warm} when grown)`);
      was = now;
    }
  }
});
claim('grown, it is the disc its mass says, and stays it', () => {
  for (const k of JUDGED) {
    const grown = (C.grownAt(cycle.holes[k].born) - cycle.holes[k].born) * 60;
    for (const d of [grown + 0.1, grown + 4]) {
      const { r } = look(k, d);
      const shown = m.S.holesShown(m.st.cosmos, env).reduce((a, b) => (Math.hypot(b.x - mids[0], b.y - mids[1]) < Math.hypot(a.x - mids[0], a.y - mids[1]) ? b : a));
      assert.equal(m.S.grownOf(cycle, rails.f, k), 1, `hole ${k} is grown`);
      // (Cells to a unit of the universe where the holes lie, on the map's floor; the spread of space leaves a hole's size alone.)
      const { W, H } = L.of('cyclical/rails.ts'), { LIFT, refocus } = L.of('cyclical/lift.ts');
      const { cam } = m.st.cosmos.root;
      const full = m.S.discOf(rails.holeMass[k], Math.max(m.w / W, m.h / H) * refocus(cam.z, cam.lift ?? 0, LIFT.floor), m.h);
      assert.ok(Math.abs(r - full) < 0.6 && Math.abs(shown.r - full) < 0.6, `hole ${k}: ${r.toFixed(1)} cells drawn, ${full.toFixed(1)} by its mass`);
    }
  }
});
claim('it is pointed at by the disc that is drawn, at every size', () => {
  const k = JUDGED[0];
  for (const d of [0.6, 1.2, 2, 2.6]) {
    const { r } = look(k, d);
    const shown = m.S.holesShown(m.st.cosmos, env).reduce((a, b) => (Math.hypot(b.x - mids[0], b.y - mids[1]) < Math.hypot(a.x - mids[0], a.y - mids[1]) ? b : a));
    assert.ok(Math.abs(r - shown.r) < 1.1, `${d} minutes after its birth: ${r.toFixed(1)} cells drawn, ${shown.r.toFixed(1)} pointed at`);
    const said = (off) => /BLACK HOLE/.test(m.S.probeCyclical(m.st.cosmos, mids[0] + off, mids[1], env) ?? '');
    assert.ok(said(0) && !said(r + 4), `${d} minutes after its birth: the words are on its disc and not beside it (${said(0)}, ${said(r + 4)})`);
  }
});
claim('its pull on the web and the streams into it are told how far it has grown', () => {
  const { DARK } = L.of('cyclical/darkmatter.ts');
  const W = L.of('cyclical/web-bend.ts');
  const { bendWebToHoles } = W;
  const { look: was } = DARK;
  let frame = null;
  W.bendWebToHoles = (px, w, h, f) => { frame = f; return bendWebToHoles(px, w, h, f); };
  DARK.look = 'goo';
  look(JUDGED[0], 1.2);
  DARK.look = was;
  W.bendWebToHoles = bendWebToHoles;
  const now = m.S.grownOf(cycle, rails.f, JUDGED[0]);
  assert.ok(now > 0.1 && now < 0.9 && frame?.grown?.(JUDGED[0]) === now, `${frame?.grown?.(JUDGED[0])}, and it is ${now} grown`);
});
claim('one just born takes no other hole\'s bend away', () => {
  // (ONE BLACK HOLE, 1 January 2027: no share-out of bends any more, every hole of a cell or more bends what is behind it.)
  const B = L.of('cyclical/one-hole.ts');
  const M = L.of('cyclical/one-hole-map.ts');
  const { bendOne } = B;
  let rings = [];
  B.bendOne = (w, h, cx, cy, ring, thins) => { rings.push([cx, cy, ring]); return bendOne(w, h, cx, cy, ring, thins); };
  const bending = (at) => {
    m.go(at);
    m.at(0.5, 0.25, 1);
    m.go(at);
    rings = [];
    m.draw();
    const holes = M.LAST.shown.flatMap(({ discs }) => discs).filter(({ x, y, r }) => r >= 1 && x >= 0 && x < m.w && y >= 0 && y < m.h);
    for (const { x, y } of holes) assert.ok(rings.some(([cx, cy]) => Math.hypot(x - cx, y - cy) < 2), `minute ${at.toFixed(2)}: the hole at ${x.toFixed(0)}, ${y.toFixed(0)} bends nothing (${rings.length} bends, ${holes.length} holes)`);
    return rings.length;
  };
  let asked = 0;
  for (const { born } of cycle.holes) {
    if (!(born < 0.6)) continue;
    const [before, after] = [bending(born * 60 - 0.02), bending(born * 60 + 0.02)];
    if (before > 0) asked += 1;
    assert.ok(after >= before, `minute ${(born * 60).toFixed(1)}: ${before} bends in the sky before its birth, ${after} after`);
  }
  B.bendOne = bendOne;
  assert.ok(asked > 3, `births with others' bends in the sky (${asked})`);
});
claim('it grows by the law its words and its heart go by, after its first moment', () => {
  for (const q of cycle.holes.keys()) {
    const { born, id } = cycle.holes[q];
    if (!(born < 1)) continue;
    assert.equal(m.S.grownOf(cycle, born - 1e-6, q), 0);
    for (const f of [born + 0.013, born + 0.03, born + 0.2]) assert.equal(m.S.grownOf(cycle, f, q), C.heartShareAt(f, born, id, cycle.n));
  }
});
console.log(`check-omega-map-grows: ${passed} claims hold`);
