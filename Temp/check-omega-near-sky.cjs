/**
 * NEAR SKY (Luke, 2026-12-22, at a planet: "this close to a planet that the outer universe shouldnt be so visible or look so close"): close to a star or a
 * world nothing of the universe outside is drawn large, whatever the state you stand in: at every hour, from a system to a world's ground, in a galaxy
 * unlit, lit, fading, spent, swallowed, HOME or giant, with a card open, and staying on when a universe ends and the next begins. Measured on the pictures the
 * sky itself draws, by catching what each of the pieces that draw far things (the small far galaxies, the web's own, the ones round yours, a hole's
 * plumes) puts down: no galaxy more than `MOST` cells across, no plume without its hole.
 * `--only 0,2`: these states. `--plants [0,1]`: each bug below put into a copy of the code, which must turn this check red.
 * Run: node Temp/check-omega-near-sky.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..');
const DIR = path.join('app', 'lib', 'backdrops', 'starfieldplus');
const arg = (name) => (process.argv.includes(name) ? (process.argv[process.argv.indexOf(name) + 1] ?? '') : undefined);
/** [the bug, file, from, to, the state that must catch it] */
const PLANTS = [
  ['far galaxies as large as they were (Luke\'s picture)', 'nightsky.ts', '    pixels[cell] = overPage(look.black, inks[', '    smudge(pixels, w, h, at.x, at.y, 9, 6, 0, inks[0], 0.5, look.black);\n    pixels[cell] = overPage(look.black, inks[', 0], // (one of the map\'s own drawn large: check-omega-sky-map, plant 4)
  ['the old universe\'s galaxies still there after the turn', 'draw-behind.ts', '(farSky.share ?? hour.galaxies)', '1', 1],
  ['the plumes left standing when their hole has drawn off', 'draw-behind.ts', ' * holeLight(was, grandRadius(was.r) * heartShare, gcam), away: holeAway(was, gcam) }', ' }', 5],
  ['the plumes seen from a sun, pointing at a hole too small to see', 'draw-behind.ts', 'light: jets.light * (1 - beside) * wave, foot', 'light: Math.max(0.5, jets.light) * (1 - beside), foot', 5],
  ['the hole at its old size again', 'hole-far.ts', 'hole.truly === undefined ? grandRadius(hole.r) : drawnIn(hole.truly.dark * COME, hole.truly.gulf) / COME', 'grandRadius(hole.r)', 8],
  ['the web\'s own galaxies left at their size', 'draw-behind.ts', 'farSky.list = farDrawn(web ?? farGalaxies(), awayBy(along, Infinity));', 'farSky.list = web;', 2],
  ['the painted galaxies of a saved scene left at their size', 'draw-behind.ts', 'if (along > 0) farSky.list = farDrawn(web ?? farGalaxies(),', 'if (along > 0 && web !== null) farSky.list = farDrawn(web,', 7],
  ['a painted galaxy in the ink of the web\'s drawn before it', 'draw-behind.ts', ', ink: list[n].ink }', ' }', 7],
  ['plumes at their full length by a hole drawn far off', 'draw-behind.ts', ', away: holeAway(was, gcam) }', ' }', 8],
];
if (process.argv.includes('--plants')) {
  let bad = 0;
  const only = arg('--plants');
  PLANTS.forEach(([name, file, from, to, state], n) => {
    if (only !== '' && !only.split(',').includes(String(n))) return;
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'near-sky-'));
    try {
      fs.cpSync(path.join(ROOT, 'app', 'lib'), path.join(tmp, 'app', 'lib'), { recursive: true });
      const at = path.join(tmp, DIR, file);
      const text = fs.readFileSync(at, 'utf8').replace(/\r\n/g, '\n');
      assert.equal(text.split(from).length, 2, `the plant "${name}" finds its line once in ${file}`);
      fs.writeFileSync(at, text.replace(from, () => to));
      const run = spawnSync(process.execPath, [__filename, '--only', String(state)], { encoding: 'utf8', env: { ...process.env, NIGHT_SKY_TREE: tmp } });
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
const SIM = L.of('starfieldplus/sim.ts');
const N = L.of('starfieldplus/nightsky.ts'), G = L.of('starfieldplus/galaxy.ts'), J = L.of('starfieldplus/jets.ts'), A = L.of('starfieldplus/faraway.ts');
P.LAW.on = true;
/** The most cells across a far galaxy may be, close to a star. */
const MOST = 6;
const put = { far: 0, what: '', plumes: 0, away: 1 };
let gone = 0;
/** The longest run across of what a piece put down, one patch at a time. */
function longest(was, now) {
  const seen = new Uint8Array(now.length);
  let most = 0;
  for (let i = 0; i < now.length; i += 1) {
    if (seen[i] !== 0 || now[i] === was[i]) continue;
    const todo = [i];
    seen[i] = 1;
    let [x0, x1, y0, y1] = [W, 0, H, 0];
    while (todo.length > 0) {
      const at = todo.pop(), x = at % W, y = (at - x) / W;
      [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)];
      for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
        const k = ny * W + nx;
        if (nx >= 0 && nx < W && ny >= 0 && ny < H && seen[k] === 0 && now[k] !== was[k]) { seen[k] = 1; todo.push(k); }
      }
    }
    most = Math.max(most, x1 - x0 + 1, y1 - y0 + 1);
  }
  return most;
}
const watch = (mod, name, pixelsAt, what) => {
  const real = mod[name];
  mod[name] = (...a) => {
    const px = a[pixelsAt];
    if (px.length !== W * H) return real(...a);
    const was = px.slice();
    const said = real(...a);
    const long = longest(was, px);
    if (what === 'plumes') [put.plumes, put.away] = [put.plumes + px.reduce((n, c, i) => n + (c !== was[i] ? 1 : 0), 0), a[4].away ?? 1];
    else if (long > put.far) [put.far, put.what] = [long, what];
    return said;
  };
};
watch(N, 'drawSmall', 0, 'a small far galaxy');
watch(G, 'drawGalaxy', G.drawGalaxy.toString().slice(0, 400).split(',').findIndex((s) => /pixels/.test(s)), "one of the web's galaxies");
watch(S, 'renderNeighbours', 1, 'a galaxy round this one');
watch(J, 'drawJets', 0, 'plumes');
// (Those of the web, or the painted ones where it has no list: every one of them, whichever way you look, by the size it is told to be drawn at.)
const galaxies = G.drawGalaxy;
G.drawGalaxy = (camera, ...rest) => {
  for (const one of G.farSky.list ?? G.farGalaxies()) {
    const across = Math.round(2 * one.size * camera.focal);
    if (across > put.far) [put.far, put.what] = [across, "one of the web's galaxies, or a painted one,"];
  }
  galaxies(camera, ...rest);
};
let looked = 0;
/** THE HOLE IS FAR: this galaxy's hole as one told no true size (the plumes' own law, `draw-behind.ts` `was`, goes by it still). */
const untold = (p) => { const g = p.st.galaxy; g.holes = g.holes.map((q) => (q.giant ? { ...q, truly: undefined } : q)); return g.holes.find((q) => q.giant); };
/** One picture looked at: nothing far is large in it. */
function look(p, where) {
  Object.assign(put, { far: 0, what: '', plumes: 0, away: 1 });
  p.draw();
  looked += 1;
  assert.ok(A.farNow.along > 0.99, `${where}: the sky has drawn away (${A.farNow.along.toFixed(2)})`);
  assert.ok(put.far <= MOST, `${where}: ${put.what} is ${put.far} cells across`);
  const hole = p.st.galaxy.holes.find((q) => q.giant);
  // (THE HOLE IS FAR: how big a hole is drawn, its own file says; one told no true size, as it was.)
  const B = L.of('starfieldplus/draw-behind.ts');
  // (By the galaxy's own camera, as the drawing has it; in a galaxy with its heart grown.)
  if (hole !== undefined && J.hasJets(hole.r) && B.holeLight(hole, L.of('starfieldplus/hole-far.ts').darkOf(hole), SIM.galaxyCameraOf(p.st.galaxy)) === 0) {
    gone += 1;
    assert.equal(put.plumes, 0, `${where}: a hole too far to be seen has its plumes still standing (${put.plumes} cells)`);
  }
}
// (Since OUT BEFORE THE END, 2026-12-22, nobody is left in a galaxy that is gone: check-omega-way-out. The sky's own law is held here all the same, with
// somebody kept in it by hand: never put out, and once the cycle turns as the sky was then.)
L.of('cyclical/way-out.ts').whyGone = () => null;
let at = 0;
const clock = (m) => { at = m; S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * 3_600_000 + Math.round((m / 60) * 600_000); };
/** On to minute `m`, a little at a time. */
const on = (p, m, steps = 12) => { const from = at; for (let n = 1; n <= steps; n += 1) { clock(from + ((m - from) * n) / steps); if (at >= 60) p.st.phase = null; p.skip(2); p.draw(); } p.skip(20); };
const rim = (p) => P.near(p.sky, 0.97);
const atWorld = (p, k = rim(p), zoom = 1) => { P.stand(p, k, { planet: P.worldOf(p.sky.systems[k]), zoom }); return k; };
const enter = (hour, more = {}) => { at = hour; return P.into({ kind: 'spiral', hour, ...more }); };

const STATES = [
  ['at a world by the galaxy\'s rim, at every hour of the cycle', () => {
    const p = enter(18);
    atWorld(p);
    for (let m = 18; m < 60; m += 3) {
      on(p, m, 3);
      look(p, `minute ${m}`);
      // (And turned to the nearest galaxy on the map, a little above it, clear of the world.)
      const near = p.st.sky?.[0];
      if (near === undefined) continue;
      Object.assign(p.st.galaxy.visit, { yaw: Math.atan2(near.x, near.z) + 0.35, pitch: Math.atan2(near.y, Math.hypot(near.x, near.z)) });
      delete p.st.galaxy.visit.aside;
      p.skip(2);
      look(p, `minute ${m}, toward the nearest galaxy`);
    }
  }],
  ['staying on at a world when the universe ends and the next begins: an old galaxy\'s remains, and nothing outside it', () => {
    const p = enter(40);
    atWorld(p);
    for (const m of [52, 59, 61, 66, 76.2, 90]) {
      on(p, m, 6);
      look(p, `minute ${m}`);
      if (m > 60) assert.equal(put.far, 0, `minute ${m}, the next universe's: a galaxy is seen (${put.what}, ${put.far} cells)`);
    }
  }],
  ['at every scale, from a whole system to a world\'s ground, by its star too', () => {
    const p = enter(26);
    const k = rim(p);
    for (const zoom of [1, 0.3, 0.05]) { P.stand(p, k, { zoom }); look(p, `the star, ${zoom} of its arrival`); }
    for (const zoom of [3, 1, 0.4]) { atWorld(p, k, zoom); look(p, `the world, ${zoom} of its arrival`); }
    P.ground(p, k);
    look(p, 'on the ground');
  }],
  ['in a galaxy not lit yet, newly lit, fading and spent', () => {
    for (const [hour, lives] of [[10, [[10, 'unlit'], [18, 'young']]], [18, [[10, 'unlit'], [18, 'young']]], [30, undefined], [47, undefined]]) {
      const p = enter(hour, lives === undefined ? {} : { lives });
      P.stand(p, rim(p), { zoom: 0.05 });
      look(p, `minute ${hour}`);
    }
  }],
  ['in a galaxy its hole takes while you are in it, before and after', () => {
    let p, taken = 1;
    for (let nth = 0; nth < 6 && !(taken > 0.45 && taken < 0.8); nth += 1) { p = enter(24, { nth }); taken = p.st.cosmos.cycle.swallow[p.st.dot]; }
    assert.ok(taken > 0.45 && taken < 0.8, `one that is taken in time is found (${taken})`);
    atWorld(p);
    for (const m of [taken * 60 - 0.5, taken * 60 + 0.5, taken * 60 + 5]) { on(p, m, 5); look(p, `minute ${m.toFixed(1)}, taken at ${(taken * 60).toFixed(1)}`); }
  }],
  ['in a spiral, and in a giant whose hole throws plumes', () => {
    gone = 0;
    for (const kind of ['spiral', 'giant']) {
      const p = enter(26, { kind });
      P.stand(p, rim(p), { zoom: 0.05 });
      look(p, kind);
      P.stand(p, P.near(p.sky, 0.5), { zoom: 0.05 });
      look(p, `${kind}, half way out`);
    }
    const p = enter(24);
    const hole = p.sky.holes.find((q) => q.giant);
    assert.ok(hole !== undefined && J.hasJets(hole.r), 'and this spiral\'s hole throws plumes, so they are judged');
    atWorld(p);
    assert.ok(hole.truly !== undefined, 'a hole that knows its true size');
    look(p, 'a hole with plumes');
    assert.equal(gone, 5, `from no sun is a hole to be seen (${gone} of 5 pictures without it)`);
    // (And one that is told none: drawn off by the night sky's law, its plumes with it.)
    gone = 0;
    untold(p);
    look(p, 'a hole with plumes, told no true size');
    assert.ok(gone > 0, 'in one picture at the least the hole was out of sight, and its plumes with it');
  }],
  ['with a world\'s card open', () => {
    const p = enter(26);
    const k = atWorld(p);
    const E = L.of('cyclical/edit-live.ts');
    const g = p.st.galaxy;
    // (A press finds what the last picture drew; from the middle outward until it is on a body of this system.)
    p.draw();
    let card = null;
    for (let out = 0; out < 160 && card === null; out += 2) for (let n = 0; n < 24 && card === null; n += 1) {
      const hit = E.openEdit(g, W / 2 + out * Math.cos((n * Math.PI) / 12), H / 2 + out * Math.sin((n * Math.PI) / 12), null);
      if (hit !== null && hit.k === k) card = hit;
    }
    p.st.edit = card;
    assert.ok(p.st.edit !== null && p.st.edit !== undefined, `the card of the world followed is open (${k})`);
    p.st.editShut = false;
    p.skip(30);
    look(p, 'card open');
    on(p, 76.2, 10);
    look(p, 'card open, after the turn');
  }],
];
STATES.push(['in a galaxy put back from a saved scene', () => {
  const D = L.of('cyclical/dive.ts');
  const p = enter(26);
  atWorld(p);
  const kept = JSON.parse(JSON.stringify(D.sceneOut(p.st)));
  // (What the last picture handed the galaxy's drawing: the web's own have the web's inks, the painted ones none.)
  const F = L.of('starfieldplus/galaxy.ts');
  const { drawGalaxy } = F;
  let handed = [];
  F.drawGalaxy = (...a) => { handed = (F.farSky.list ?? []).map((g) => g.ink); return drawGalaxy(...a); };
  p.draw();
  assert.ok(handed.length > 9 && handed.every((ink) => ink !== undefined), `the web's own first, each in its ink (${handed.length})`);
  p.st.sky = null; // (As a page newly opened has it.)
  D.sceneIn(p.st, kept, p.v, p.env);
  p.sky = p.st.galaxy;
  p.skip(60);
  assert.ok(p.st.galaxy.visit?.planet >= 0, 'it is back at its world');
  assert.equal(D.skyShown(p.st), null, 'with no list of the web\'s galaxies');
  look(p, 'put back');
  F.drawGalaxy = drawGalaxy;
  assert.ok(handed.length === 9 && handed.every((ink) => ink === undefined), `a painted one wears no ink of the web's, drawn before it (${handed.filter((ink) => ink !== undefined).length} of ${handed.length} do)`);
  on(p, 76.2, 6);
  look(p, 'put back, after the turn');
}], ['by a star near enough to see the hole: its plumes are drawn off as it is', () => {
  const p = enter(24);
  const { galaxy: g } = p.st;
  let hole = g.holes.find((q) => q.giant);
  const [k] = g.systems.map((s, n) => [n, Math.hypot(s.x - hole.x, s.y - hole.y, s.z - hole.z)]).filter(([n]) => g.sb.how[n] === 0).sort((a, b) => a[1] - b[1])[0];
  P.stand(p, k, { zoom: 0.05, turn: 0, rise: 0 });
  // (THE HOLE IS FAR: at its true size it is not to be seen from the nearest star either, nor a plume of it.)
  gone = 0;
  look(p, 'the nearest star');
  assert.ok(J.hasJets(hole.r) && gone === 1 && put.plumes === 0, `from the nearest star, no hole and no plume (${gone}, ${put.plumes} cells)`);
  // (One told none is seen from there, and its plumes with it.)
  hole = untold(p);
  look(p, 'the nearest star, the hole told no true size');
  const away = L.of('starfieldplus/draw-behind.ts').holeAway(hole, SIM.galaxyCameraOf(g));
  assert.ok(put.plumes > 0 && J.hasJets(hole.r), 'its plumes are seen');
  assert.ok(away > 5 && Math.abs(put.away / away - 1) < 0.02, `they are drawn exactly as far off as it is (${put.away.toFixed(1)} times, the hole ${away.toFixed(1)})`);
}]);
const only = arg('--only');
let held = 0;
STATES.forEach(([what, run], n) => {
  if (only !== undefined && !only.split(',').includes(String(n))) return;
  run();
  held += 1;
  console.log(`  ok  ${what}`);
});
console.log(`check-omega-near-sky: ${held} states hold, ${looked} pictures looked at`);
