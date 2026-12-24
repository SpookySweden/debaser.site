/**
 * NIGHT SKY (Luke, 2026-12-22): as you come to a star everything far draws away, the more the farther off it is, and you stand
 * under a black sky with a river of stars. `starfieldplus/faraway.ts` (the law), `nightsky.ts` (the hour, the faint field, the small
 * galaxies). Held on the pure law, on every system of two real galaxies, and on pictures the sky itself draws:
 *   1. the law: none far out, whole before you arrive and all the way in, one smooth way between, the same share a roll at most;
 *      no clock, no dice, nothing kept;
 *   2. (THE HOLE IS FAR, 2026-12-24) a great hole is as big as its mass makes it, at its true distance: from no star is it seen, no dark, no light, no bend; and nothing
 *      draws it off. The law for one that is told no true size stands as it was (`untold`), for the plumes go by it still:
 *      the hole goes by its distance: smaller from every star farther off, seen from the near ones, out of sight from most;
 *   3. out in the galaxy nothing changes, cell for cell; rolled in and out again, every cell is back;
 *   4. at an ordinary star no hole is drawn; at the nearest neither, but one told no true size; flying to it the law lets go;
 *   5. the hour: black through the dark ages and the long middle, warm only while the universe draws in, black when it stands still;
 *      no star before the first suns;
 *   6. a small galaxy is soft: no cell of it as bright as a star's;
 *   7. nothing pops: a cloud's edge crossed, another star clicked, the galaxies coming of age;
 *   8. STARFIELDPLUS never hears of any of it.
 * `--plants`: each bug below put into a copy of the code, which must turn this check red.
 * Run: node Temp/check-omega-nightsky.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const X = require('./SPLIT-OMEGA/same-sky.cjs');

const ROOT = path.join(__dirname, '..');
const DIR = path.join('app', 'lib', 'backdrops', 'starfieldplus');
const PLANTS = [
  ['every far thing pushed off alike (the ban)', 'faraway.ts', 'AWAY.near * (off / AWAY.at) ** AWAY.grows', 'AWAY.most'],
  ['the law still winding inside a system', 'faraway.ts', '  whole: 4,', '  whole: -8,'],
  ['the law reaching out into the galaxy', 'faraway.ts', '  from: 30,', '  from: 60,'],
  ['the law in one step, not wound', 'faraway.ts', '  return 1 - gearAlong(n - AWAY.whole, rolls);', '  return n < 17 ? 1 : 0;'],
  ['the hole left at its size', 'draw-behind.ts', 'mainSize = (darkOf(grandHole) * heartShare) / holeAway(grandHole, gcam);', 'mainSize = darkOf(grandHole) * heartShare;'],
  ['an old hole as large as it has grown', 'faraway.ts', ' * grown ** farNow.along', ''],
  ['the hole at its old size again', 'hole-far.ts', 'hole.truly === undefined ? grandRadius(hole.r) : drawnIn(hole.truly.dark * COME, hole.truly.gulf) / COME', 'grandRadius(hole.r)'],
  ['a hole of its true size drawn off as well', 'faraway.ts', '  if (hole.truly !== undefined) return 1;\n', ''],
  ['the hole listed though it is out of sight', 'draw-holes.ts', 'if (holeLight(hole, darkOf(hole) * heartShare, camera) <= 0 && (hole.truly === undefined || wave <= 0)) continue;', ''],
  ["the hole's middle in the page's colour", 'draw-behind.ts', 'colour, white, black: f.black, light:', 'colour, white, black, light:'],
  ['a star passed on the way draws the hole off', 'draw-behind.ts', 'const want = state.visit?.heart === undefined || state.visit.heart.truly !== undefined ? along : along * (1 - Math.min(1, state.visit.arrive)) ** 4;', 'const want = along;'],
  ['stars out before the first suns', 'draw-behind.ts', 'const unlit = starless ? 1 - along : 1;', 'const unlit = 1;'],
  ['the sky warm all through the middle', 'nightsky.ts', 'const drawnIn = at < WIDTH.turn ? 0 :', 'const drawnIn = at < WIDTH.turn ? 0.5 :'],
  ['the darkest grains still specks', 'nightsky.ts', '+ black(x, y + 1) >= 2', '+ black(x, y + 1) >= 0'],
  ['a black disc lit through', 'nightsky.ts', '(dark(was) &&', '(black(x, y) === 2 &&'],
  ['faint grains as dark specks on the first glow', 'nightsky.ts', 'was === 0 ? light : brighter(was, light)', 'was === 0 ? light : was'],
  ['a galaxy as bright as a star', 'nightsky.ts', '  light: 0.5,', '  light: 1.6,'],
  ['a single one as bright as a star', 'nightsky.ts', '  dot: 0.34,', '  dot: 1.2,'],
  ['the law without its switch for STARFIELDPLUS', 'draw-behind.ts', 'if (!AWAY.on || g === 1 || state.rushing || state.portrait === null) {', 'if (g === 1) return 1;\n  if (!AWAY.on || g === 1 || state.rushing || state.portrait === null) {'],
  ['a cloud gone the moment you are past its edge', 'nebulae.ts', '(1 - smooth(c.r, c.r * 1.3, off))', '(off < c.r ? 1 : 0)'],
  ["a click on another star swaps the suns' glows", 'draw-systems.ts', 'const own = farNow.along > 0 ? ownSun(k) : 0;', 'const own = k === visiting ? 1 : 0;'],
  ['the sky bursting back on a flight from star to star', 'faraway.ts', '  pace: 1 / 50,', '  pace: 1,'],
  ['every galaxy recoloured at one moment', 'nightsky.ts', 'look.young > (g.ink * 7.31) % 1', 'look.young > 0.5'],
];

if (process.argv.includes('--plants')) {
  let bad = 0;
  const only = process.argv[process.argv.indexOf('--plants') + 1];
  PLANTS.forEach(([name, file, from, to], n) => {
    if (only !== undefined && !only.split(',').includes(String(n))) return;
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'night-sky-'));
    try {
      fs.cpSync(path.join(ROOT, 'app', 'lib'), path.join(tmp, 'app', 'lib'), { recursive: true });
      const at = path.join(tmp, DIR, file);
      const text = fs.readFileSync(at, 'utf8').replace(/\r\n/g, '\n');
      assert.equal(text.split(from).length, 2, `the plant "${name}" finds its line once in ${file}`);
      fs.writeFileSync(at, text.replace(from, () => to));
      const run = spawnSync(process.execPath, [__filename], { encoding: 'utf8', env: { ...process.env, NIGHT_SKY_ROOT: tmp } });
      const said = (run.stderr.match(/(?:Assertion|Type)Error[^\n]*?: ([^\n]*)/) ?? [])[1]; // (a crash of the drawing is red too)
      const caught = run.status !== 0 && said !== undefined;
      if (!caught) bad += 1;
      console.log(`${caught ? 'caught' : 'MISSED'} ${n} ${name}${caught ? `: ${said.slice(0, 150)}` : ` (${run.status}) ${run.stderr.slice(0, 300)}`}`);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
  process.exit(bad === 0 ? 0 : 1);
}

const HERE = process.env.NIGHT_SKY_ROOT ?? ROOT;
const L = X.loader(HERE);
const A = L.of('starfieldplus/faraway.ts');
const N = L.of('starfieldplus/nightsky.ts');
const G = L.of('starfieldplus/grand.ts');
const B = L.of('starfieldplus/draw-behind.ts');
const CARE = G.CARE;
CARE.on = false; // (How much of the hole's detail a slow machine has time for is another check's.)
let passed = 0;
const claim = (name, fn) => { fn(); passed += 1; console.log(`  ok  ${name}`); };
const FAR = 1e9;

claim('the law reads no clock and draws no dice', () => {
  for (const file of ['faraway.ts', 'nightsky.ts']) {
    const bare = fs.readFileSync(path.join(HERE, DIR, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    assert.ok(!/Math\.random|performance\.|Date\b/.test(bare), `${file} has no clock and no dice`);
  }
});
claim('none of it 30 rolls out and farther; whole from 4 rolls out to the very ground; one smooth way between', () => {
  const at = (rolls, heart = FAR) => A.awayAlong(1.25 ** rolls, 1, heart);
  for (const r of [30, 31, 45, 90]) assert.equal(at(r), 0, `${r} rolls out the law has not begun`);
  for (const r of [4, 2, 0, -5, -40]) assert.equal(at(r), 1, `${r} rolls out it is whole, so nothing stretches inside a system`);
  let [was, slope] = [at(30.5), 0];
  for (let r = 30.4; r >= 3.5; r -= 0.1) {
    const now = at(r);
    assert.ok(now >= was, `it never winds back on the way in (at ${r.toFixed(1)})`);
    assert.ok(now - was < 0.006, `no jump on the way in (at ${r.toFixed(1)}: ${(now - was).toFixed(4)} in a tenth of a roll)`);
    assert.ok(Math.abs(now - was - slope) < 0.0006, `no corner on the way in (at ${r.toFixed(1)})`);
    [was, slope] = [now, now - was];
  }
  for (let r = 30; r > 4; r -= 1) assert.ok(A.awayBy(at(r - 1), Infinity) / A.awayBy(at(r), Infinity) < 1.36, 'no roll draws the sky off by more than about a third');
  assert.ok(at(20, 40) < at(20), "near the galaxy's heart it begins later");
});
claim('how far a thing draws off goes by how far off it is, and it always looks smaller from farther', () => {
  for (const along of [0.2, 0.6, 1]) {
    let [by, look] = [0, Infinity];
    for (let d = 100; d < 9000; d *= 1.05) {
      const now = A.awayBy(along, d);
      assert.ok(now >= by && 1 / d / now < look, `at ${d.toFixed(0)} off, ${along} along`);
      [by, look] = [now, 1 / d / now];
    }
  }
  assert.ok(A.awayBy(1, 240) < A.awayBy(1, 1200) / 5, 'a near thing is drawn off far less than a far one: one law, not a ban');
  assert.equal(A.awayBy(1, Infinity), A.AWAY.most);
});

/* ---- real galaxies */
const draw = (p) => { const E = L.of('cyclical/dive.ts').omegaEngine; E.render(p.state, p.v, p.pixels, PALETTE, p.env); return p.pixels.slice(); };
const E = L.of('engine.ts');
const PALETTE = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 60) % 200 + 55, (n * 57 + 140) % 200 + 55, (n * 151 + 60) % 200 + 55)]));
const stand = (p, k, zoom) => { const g = p.sky(); X.SIM(L).goTo(g, k, p.gv()); p.skip(1); g.visit.arrive = 1; p.skip(2); Object.assign(g.visit, { zoom, shown: zoom, swing: 0 }); p.skip(2); return g; };
/** The view at a zoom, the sky's own time held where it was first asked (worlds go round and stars twinkle: not asked here). */
const held = new Map();
const still = (p, zoom) => {
  const g = p.sky();
  if (!held.has(g)) held.set(g, ['t', 'heldT', 'clock', 'simT'].map((k) => [k, g[k]]));
  Object.assign(g.visit, { zoom, shown: zoom, swing: 0 });
  p.skip(1);
  for (const [k, v] of held.get(g)) g[k] = v;
  return draw(p);
};
const heartOf = (g) => g.holes.find((q) => q.giant === true);
/** THE HOLE IS FAR: this galaxy's hole as one told no true size, while `fn` runs. */
const untold = (g, fn) => { const was = g.holes; g.holes = was.map((q) => (q.giant === true ? { ...q, truly: undefined } : q)); try { fn(heartOf(g)); } finally { g.holes = was; } };
const differ = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i]) n += 1; return n; };

const p = X.omega(L, {});
p.env.still = true; // (Motion off: every picture is worked out whole, so two of one view are one picture.)
const g = p.sky();
const hole = heartOf(g);
const offOf = (s) => Math.hypot(s.x - hole.x, s.y - hole.y, s.z - hole.z);
const byOff = g.systems.map((s, k) => [offOf(s), k]).sort((a, b) => a[0] - b[0]);

claim('a hole of its true size: from no star is there anything of it, and nothing draws it off', () => {
  const HF = L.of('starfieldplus/hole-far.ts');
  assert.ok(hole.truly !== undefined, 'it is told its true size');
  const dark = HF.darkOf(hole);
  const by = (d) => ({ x: hole.x, y: hole.y, z: hole.z - d, focal: 330 });
  for (const [d] of byOff) {
    assert.ok((dark * 330) / d < 0.01, `from ${d.toFixed(0)} off it is ${((dark * 330) / d).toFixed(4)} cells`);
    assert.equal(B.holeLight(hole, dark, by(d)), 0, `nor any light of it from ${d.toFixed(0)} off`);
  }
  assert.equal(B.holeLight(hole, dark, by(dark * 100)), 1, 'come to, it is all there');
  const along = A.farNow.along;
  for (const a of [0, 0.5, 1]) { A.farNow.along = a; for (const [d] of [byOff[0], [dark * 100]]) assert.equal(B.holeAway(hole, by(d)), 1, `it stands where it is, ${a} along`); }
  A.farNow.along = along;
  assert.equal(HF.darkOf({ ...hole, r: hole.r * 2.5, born: hole.r }), dark, 'and an old galaxy\'s is no larger drawn: only its mass says');
});
claim("the hole (told no true size) from a spiral's stars: seen from the near ones, smaller from each farther one, out of sight from most", () => {
  const focal = 600 * 0.55;
  const cells = (d) => (G.grandRadius(hole.r) * focal) / d / A.awayBy(1, d);
  const [near, middle] = [cells(byOff[0][0]), cells(byOff[byOff.length >> 1][0])];
  assert.ok(near > 2.5 && near < 12, `from the nearest it is a small disc (${near.toFixed(1)} cells), not the horizon and not nothing`);
  assert.ok(middle < 0.1, `from an ordinary star it is far under a cell (${middle.toFixed(3)})`);
  assert.ok(byOff.filter(([d]) => cells(d) < 0.5).length > byOff.length * 0.75, 'under half a cell from at least three stars in four');
  for (let n = 1; n < byOff.length; n += 1) assert.ok(cells(byOff[n][0]) <= cells(byOff[n - 1][0]), 'never bigger from a star farther off');
});
claim("the hole is no larger in an old galaxy's night than in a young one's, and as big as it has grown out in the galaxy", () => {
  const SKY = X.SIM(L);
  stand(p, byOff[0][1], 0.05);
  still(p, 0.05);
  // How wide its dark is, in degrees of the sky.
  const wide = (q) => { const c = SKY.galaxyCameraOf(g); return (G.grandRadius(q.r) / B.holeAway(q, c) / Math.hypot(q.x - c.x, q.y - c.y, q.z - c.z)) * (180 / Math.PI) * 2; };
  const young = { ...hole, born: undefined, truly: undefined };
  const old = { ...young, r: hole.r * 2.5, born: hole.r };
  assert.ok(Math.abs(wide(old) / wide(young) - 1) < 0.01, `grown to 2.5 times it is no larger in the night sky (${wide(old).toFixed(2)} against ${wide(young).toFixed(2)} degrees)`);
  assert.ok(wide(young) > 0.2 && wide(young) < 4, `a small thing in the sky (${wide(young).toFixed(2)} degrees)`);
  const along = A.farNow.along;
  A.farNow.along = 0;
  assert.equal(B.holeAway(old, SKY.galaxyCameraOf(g)), 1, 'out in the galaxy it is drawn as big as it has grown');
  A.farNow.along = along;
  // (And the sky that ages a hole says what it was born with.)
  const NS = L.of('starfieldplus/new-stars.ts');
  const sky = { ...g, sb: { ...g.sb, how: g.sb.how.slice() }, agedDwarf: g.agedDwarf.slice(), holesBorn: [young], holes: [young] };
  NS.ageStars(sky, 1);
  assert.ok(sky.holes[0].r > hole.r * 2 && sky.holes[0].born === hole.r, `it has grown (${sky.holes[0].r.toFixed(1)}) and knows its first size (${sky.holes[0].born})`);
});
claim('at an ordinary star no hole is drawn or found, nor at the nearest; one told no true size is, at the nearest', () => {
  stand(p, byOff[byOff.length >> 1][1], 0.05);
  still(p, 0.05);
  assert.equal(A.farNow.along, 1, 'close to a star the law is whole');
  const turn = (k) => { const s = g.systems[k]; g.visit.yaw = Math.atan2(hole.x - s.x, hole.z - s.z); g.visit.pitch = Math.max(-1, Math.min(1, Math.atan2(hole.y - s.y, Math.hypot(hole.x - s.x, hole.z - s.z)))) + 0.25; delete g.visit.aside; };
  turn(byOff[byOff.length >> 1][1]);
  still(p, 0.05);
  assert.equal(G.grand.drawn, false, 'looking straight toward it from an ordinary star, no hole is there');
  untold(g, (plain) => { assert.ok(B.holeLight(plain, G.grandRadius(plain.r), X.SIM(L).galaxyCameraOf(g)) === 0, 'nor any of its light, told no true size'); });
  stand(p, byOff[0][1], 0.05);
  turn(byOff[0][1]);
  still(p, 0.05);
  assert.ok(G.grand.drawn === false && G.grand.on === false, 'looking straight at it from the nearest star, there is no hole and no bend');
  untold(g, () => {
  still(p, 0.05);
  assert.equal(G.grand.drawn, true, 'from the nearest star it hangs in the sky');
  assert.ok(G.grand.edge > 0.003 && G.grand.edge < 0.06, `and as small as its distance makes it (${((G.grand.edge * 360) / Math.PI).toFixed(1)} degrees across)`);
  const was = p.env.ground;
  p.env.ground = E.pixel(80, 40, 120);
  const px = still(p, 0.05);
  p.env.ground = was;
  let [dark, page] = [0, 0];
  for (let y = -3; y <= 3; y += 1) for (let x = -3; x <= 3; x += 1) { const c = px[(Math.floor(G.grand.hy) + y) * p.env.w + Math.floor(G.grand.hx) + x]; if (c === E.pixel(0, 0, 0)) dark += 1; else if (c === E.pixel(80, 40, 120)) page += 1; }
  // (A faint ember in a gap of it is the page's colour, as the gap itself is: `on-page.ts`.)
  assert.ok(dark >= 5, `it is black on a violet page too, never the colour of the page (${dark} black cells, ${page} of the page's)`);
  });
});
claim('rolled in to the star and out again, every cell is back; out in the galaxy the law changes no cell', () => {
  const k = byOff[byOff.length >> 1][1];
  stand(p, k, 1);
  const { yaw, pitch } = g.visit;
  const view = (zoom) => { Object.assign(g.visit, { yaw, pitch }); return still(p, zoom); };
  const most = X.SIM(L).zoomMost(g, g.visit, p.gv());
  for (const zoom of [1.25 ** 12, 1.25 ** 20]) {
    view(zoom);
    const before = view(zoom);
    const along = A.farNow.along;
    assert.ok(along > 0 && along < 1, `on the way (${along.toFixed(2)})`);
    for (const z of [zoom / 4, 1, 0.05, 1, zoom / 4]) view(z);
    view(zoom); // (As before: the dust in front of the far sky eases over to a new place, `starsky.ts`, and is there by the second picture.)
    assert.equal(differ(before, view(zoom)), 0, `back at ${zoom.toFixed(0)} times out, every cell is as it was`);
  }
  const far = Math.min(most, 1.25 ** 38);
  view(far);
  const on = view(far);
  assert.equal(A.farNow.along, 0, 'far out the law has not begun');
  A.AWAY.on = false;
  const off = view(far);
  A.AWAY.on = true;
  assert.equal(differ(on, off), 0, 'and changes no cell of the galaxy');
  const at = view(0.05);
  A.AWAY.on = false;
  assert.ok(differ(at, view(0.05)) > at.length / 4, '(and close to the star it does change the picture)');
  A.AWAY.on = true;
});
claim('nothing pops: another star clicked changes no glow; a cloud comes and goes by how far in you are', () => {
  const k = byOff[byOff.length >> 1][1];
  stand(p, k, 0.05);
  still(p, 0.05);
  const before = still(p, 0.05);
  const was = g.visit;
  g.visit = { ...was, system: byOff[(byOff.length >> 1) + 9][1] };
  const after = draw(p);
  g.visit = was;
  const changed = differ(before, after);
  assert.ok(changed < before.length * 0.02, `the picture before the flight begins is the same but for the marks (${changed} cells of ${before.length})`);
  const Nb = L.of('starfieldplus/nebulae.ts');
  const cloud = g.portrait.clouds.find((c) => c.kind !== 'dark');
  const along = A.farNow.along;
  for (const a of [0.5, 1]) {
    A.farNow.along = a;
    let last = null;
    for (let off = 0.9; off < 1.5; off += 0.01) {
      const [one] = Nb.drawnOff([cloud], { x: cloud.x + cloud.r * off, y: cloud.y, z: cloud.z });
      const now = (one?.strength ?? 0) / (cloud.strength ?? 1);
      if (last !== null) assert.ok(Math.abs(now - last) < 0.06, `a cloud never comes or goes at a line (${last.toFixed(2)} to ${now.toFixed(2)} at ${off.toFixed(2)} of its size, ${a} along)`);
      last = now;
    }
    assert.ok(last > 0.99, 'outside it, it is whole');
  }
  A.farNow.along = along;
});
claim('a flight from star to star: the sky comes back and draws off again without a jump, and is whole on arrival', () => {
  stand(p, byOff[byOff.length >> 1][1], 1);
  still(p, 1);
  p.env.still = false;
  for (let n = 0; n < 60; n += 1) { p.skip(1); draw(p); }
  X.SIM(L).goTo(g, byOff[(byOff.length >> 1) + 20][1], p.gv());
  let [was, step, least] = [A.farNow.along, 0, 1];
  for (let n = 0; n < 700; n += 1) { p.skip(1); draw(p); step = Math.max(step, Math.abs(A.farNow.along - was)); was = A.farNow.along; least = Math.min(least, was); }
  p.env.still = true;
  assert.ok(least < 0.3, `between them the galaxy is seen again (${least.toFixed(2)})`);
  assert.ok(step <= 0.0201, `in no picture does it go more than a fiftieth of its way (${step.toFixed(3)})`);
  assert.equal(was, 1, 'and there it is whole');
});
claim('flying to the hole: come to it, no night is left and nothing draws it off', () => {
  stand(p, byOff[byOff.length >> 1][1], 1);
  X.SIM(L).goToHeart(g, 0, p.gv());
  for (let n = 0; n < 900 && !(n > 5 && g.visit.arrive >= 1); n += 1) { p.skip(1); if (n % 10 === 0) draw(p); }
  p.skip(120);
  draw(p);
  assert.ok(g.visit.heart === hole && g.visit.arrive === 1, 'it is come to');
  assert.equal(A.farNow.along, 0, `with no star near, no night (${A.farNow.along.toFixed(3)})`);
  assert.ok(G.grand.on && G.grand.drawn && G.grand.edge > 0.1, `it stands before you (${((G.grand.edge * 360) / Math.PI).toFixed(0)} degrees across)`);
  // (Whatever star is near: the night falls there, and the hole stays as it is.)
  assert.equal(B.holeAway(hole, { ...X.SIM(L).galaxyCameraOf(g) }), 1);
});
claim('flying to a hole told no true size, the law lets go: no star passed on the way draws it off', () => untold(g, () => {
  stand(p, byOff[byOff.length >> 1][1], 1);
  X.SIM(L).goToHeart(g, 0, p.gv());
  let most = 0;
  for (let n = 0; n < 520; n += 1) { p.skip(1); if (n > 100 && n % 10 === 0) { draw(p); most = Math.max(most, A.farNow.along); } }
  assert.ok(most < 0.02, `after the first moments nothing of it is left (${most.toFixed(3)})`);
  // (Parked right by a star, still on the way to the hole or there: the law stays out of it.)
  const s = g.systems[byOff[4][1]];
  X.SIM(L).setGalaxyCamera(g, { x: s.x + 1, y: s.y, z: s.z });
  g.visit.arrive = 1;
  draw(p);
  assert.equal(A.farNow.along, 0, 'arrived, it is as grand as it was, whatever star is near');
}));

claim("the sky by the universe's hour", () => {
  const at = (minute) => N.skyHour(minute / 60);
  assert.ok(at(1).glow > 0.3 && at(1).first, 'a glow all over at the first');
  for (const m of [6, 10, 14, 20, 28, 35]) assert.equal(at(m).glow, 0, `black at minute ${m}`);
  assert.ok(at(44).glow > 0.03 && at(44).glow < 0.25 && !at(44).first, 'a faint warmth while everything draws in');
  for (const m of [51, 55, 59]) assert.equal(at(m).glow, 0, `black again when all is still (minute ${m})`);
  assert.equal(at(12).galaxies, 0, 'no galaxies before the first suns');
  assert.ok(at(28).galaxies > 0.9 && at(50).galaxies < at(28).galaxies && at(48).grow > at(30).grow, 'fewer at the end, and bigger as they come nearer');
  let was = at(5.5);
  for (let m = 5.5; m < 60; m += 0.1) { const now = at(m); assert.ok(Math.abs(now.glow - was.glow) < 0.02 && Math.abs(now.galaxies - was.galaxies) < 0.045 && Math.abs(now.grow - was.grow) < 0.05, `nothing jumps (minute ${m.toFixed(1)})`); was = now; }
  assert.equal(N.skyHour(Infinity).glow, 0, 'a cycle that has rolled on is still and black');
  assert.deepEqual(N.skyHour(undefined), { glow: 0, first: false, galaxies: 1, grow: 1, young: 0 }, 'no hour told: the long middle');
});
claim('the first glow shines through what is faint: no dark speck on it, and a black disc stays black', () => {
  const [ground, ink] = [E.pixel(3, 7, 5), E.pixel(255, 150, 100)];
  const [grain, star] = [E.pixel(20, 40, 38), E.pixel(255, 255, 255)];
  const px = new Uint32Array(64);
  const black = E.pixel(0, 0, 0);
  px[9] = grain; px[10] = star; px[14] = black;
  const disc = [34, 35, 36, 42, 43, 44, 50, 51, 52];
  for (const n of disc) px[n] = black;
  N.drawGlow(px, 8, 8, ground, ink, 0.5, true);
  const parts = (c) => [c & 255, (c >> 8) & 255, (c >> 16) & 255];
  for (const at of [9, 14]) parts(px[at]).forEach((v, n) => assert.ok(v >= parts(px[0])[n] - 10, `a faint grain, however dark, is no darker than the sky beside it (${parts(px[at])} against ${parts(px[0])})`));
  assert.equal(px[10], star, 'a star keeps its light');
  assert.ok(disc.every((n) => px[n] === black), 'a black disc stays black');
  const late = Uint32Array.of(grain, 0);
  N.drawGlow(late, 2, 1, ground, ink, 0.1);
  assert.equal(late[0], grain, 'the last warmth lies behind things, as it did');
});
claim('a far galaxy is faint: one of the few with a shape is soft and some cells long, every other one cell, and none is as bright as a star', () => {
  const [w, h] = [600, 322];
  const px = new Uint32Array(w * h);
  const camera = { x: 0, y: 0, z: 0, focal: 330, fx: 0, fy: 0, fz: 1, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0 };
  const white = E.pixel(255, 255, 255);
  const drawn = N.drawSmall(px, w, h, camera, { seed: 5, share: 1, grow: 1, before: () => 0, inks: [white], youngInks: [white], young: 0, black: E.pixel(0, 0, 0) });
  assert.ok(drawn > 60, `an open sky has many (${drawn})`);
  let most = 0;
  for (const c of px) most = Math.max(most, c & 255);
  assert.ok(most > 60 && most < 200, `their brightest cell is well under a star's white (${most} of 255)`);
  // (And the nearest on the map, the only ones with a shape: one straight ahead, as large as they come.)
  px.fill(0);
  assert.equal(N.drawSmall(px, w, h, camera, { seed: 5, share: 0, grow: 1, real: [{ x: 0, y: 0, z: 1, shape: 1, flat: 0.6, lean: 0.4, ink: white, lit: 1 }], shown: 1, before: () => 0, inks: [white], youngInks: [white], young: 0, black: E.pixel(0, 0, 0) }), 1);
  const of = [...px].filter((c) => c !== 0).map((c) => c & 255);
  assert.ok(of.length > 4 && of.length < 30, `one with a shape is some cells large (${of.length})`);
  assert.ok(Math.max(...of) > 60 && Math.max(...of) < 200 && Math.min(...of) < Math.max(...of) * 0.6, `soft, from ${Math.max(...of)} of 255 in its middle to ${Math.min(...of)} at its edge`);
  px.fill(0);
  const blue = E.pixel(0, 0, 255);
  const half = (young) => { px.fill(0); N.drawSmall(px, w, h, camera, { seed: 5, share: 1, grow: 1, before: () => 0, inks: [white], youngInks: [blue], young, black: E.pixel(0, 0, 0) }); let n = 0; for (const c of px) if ((c & 0xffffff) !== 0 && (c & 255) === 0) n += 1; return n; };
  const [all, some, fewer, none] = [half(1), half(0.55), half(0.45), half(0)];
  assert.ok(all > some && some > fewer && fewer > none && none === 0 && some - fewer < all * 0.25, `they come of age one by one (${all}, ${some}, ${fewer}, ${none} blue cells)`);
  px.fill(0);
  assert.equal(N.drawSmall(px, w, h, camera, { seed: 5, share: 1, grow: 1, before: () => 1, inks: [white], youngInks: [white], young: 0, black: E.pixel(0, 0, 0) }), 0, "none through the galaxy's own thick of stars");
});

claim('before its first suns a galaxy has no star in its sky', () => {
  let q = null;
  for (let nth = 0; nth < 6 && q === null; nth += 1) { const one = X.omega(L, { at: 0.17 }, { nth: nth * 40 + 1 }); if (one.gv().starless === true) q = one; }
  assert.ok(q !== null, 'a galaxy with no sun lit yet');
  q.env.still = true;
  const sky = q.sky();
  stand(q, X.pick(sky, () => true), 0.05);
  const E2 = L.of('cyclical/dive.ts').omegaEngine;
  E2.render(q.state, q.v, q.pixels, PALETTE, q.env);
  assert.equal(A.farNow.along, 1);
  assert.equal(sky.sky.lit, 0, `no far star is lit (${sky.sky.lit} are)`);
});
claim('STARFIELDPLUS never hears of it: every cell the same with the law on and off', () => {
  const shots = [true, false].map((on) => { const M = X.loader(HERE); M.of('starfieldplus/faraway.ts').AWAY.on = on; const s = X.plus(M, {}); const v = s.sky(); s.run(4, 1e9); X.SIM(M).goTo(v, 3, s.v); s.run(20, 1e9); assert.equal(M.of('starfieldplus/faraway.ts').farNow.along, 0); return s.pixels.slice(); });
  assert.equal(differ(shots[0], shots[1]), 0);
});
console.log(`check-omega-nightsky: ${passed} claims hold`);
