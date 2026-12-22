/**
 * CYCLICAL OMEGA rolled the way a person rolls (Luke, 2026-12-11: "the zoom into a galaxy function and zooming out are both
 * really buggy rn, the universe overlay glitches and appears at times it should not and sometimes both are visible at once").
 * Thousands of rolls at random (fast flicks, stops, turning back half way, the pointer moving, drags, keys, ESC, clicks, the
 * window resized, the tab left), every frame looked at. No frame may break one of these:
 *   1. how far in you are never jumps: not from one frame to the next, not from the web into a galaxy or back;
 *   2. a frame draws the web or a galaxy, never both, and the number alone says which (near the web's deepest zoom the galaxy
 *      aimed at is drawn from its own sky in place of its oval: `Stand` in dive.ts; by the zoom alone, and never sooner);
 *   3. the galaxy arrives where the web drew it, and leaves to where the web draws it (within two cells), facing as it faced;
 *   4. the web's alone is the picture on the web, and while a galaxy is being made behind it (but for that one);
 *   5. nothing plays by itself: let go of the wheel, the view comes to rest;
 *   6. rolling out always gets you out to the web, and rolling in at a galaxy always gets you into it, from wherever you were;
 *   7. a notch of a mouse's wheel is one roll, and a trackpad's many small pushes are a roll each time they add up to one.
 *
 *   npx tsc app/lib/backdrops/cyclical/dive.ts app/lib/backdrops/cyclical/def.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/knobs.ts app/lib/backdrops/wheel.ts app/lib/backdrops/engine.ts --outDir Temp/omega-rolls-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 *
 *   OMEGA_ROLLS_SEEDS=12 for a longer run by hand.
 *
 * It says nothing about speed, and no longer asks the machine's: OMEGA sheds detail and cuts work short by how many
 * milliseconds it took (`CARE`, the ground's governor, the foresight's budget), so the same seed rolled another road on a
 * slower or busier computer. `performance.now` is the check's own here: a fixed step on at every reading, a quick machine's
 * (nothing cut short), and on every third seed a slow one's (every budget spent at once). The same run everywhere.
 */
const path = require('node:path');

const READING = { quick: 0.01, slow: 12 };
let reading = READING.quick;
let read = 0;
performance.now = () => (read += reading);

const OUT = path.join(process.env.OMEGA_ROLLS_OUT || path.join(__dirname, 'omega-rolls-out'), 'backdrops');
const O = require(path.join(OUT, 'cyclical/dive.js'));
const S = require(path.join(OUT, 'cyclical/sim.js'));
const C = require(path.join(OUT, 'cyclical/cycle.js'));
const K = require(path.join(OUT, 'knobs.js'));
const ST = require(path.join(OUT, 'starfieldplus/sim.js'));
const { CYCLICAL_DEF } = require(path.join(OUT, 'cyclical/def.js'));
S.AUTO.on = false;

const SEEDS = Number(process.env.OMEGA_ROLLS_SEEDS || 9);
const FROM = Number(process.env.OMEGA_ROLLS_FROM || 0);
const ACTS = 90;
const engine = O.omegaEngine;
const drawn = { web: 0, galaxy: 0 };
for (const [of, what] of [[S.cyclicalEngine, 'web'], [ST.starfieldplusEngine, 'galaxy']]) {
  const own = of.render;
  of.render = (...rest) => {
    drawn[what] += 1;
    return own.apply(of, rest);
  };
}
const R = require(path.join(OUT, 'cyclical/road.js'));
// MAP INTUITIVE N1: HOME's rings, the been-there rings and the edge line are drawn over the web by design, so rule 4 ("the
// picture is the web's alone") would read them as foreign. They are off here; check-cyclical-map-rings owns them.
require(path.join(OUT, 'cyclical/map-marks.js')).MAP_MARKS.on = false;
// OMEGA GRAND part 4: the deep field behind the web reads the web a slice a picture (deepfield.ts readWeb), so rule 4's second
// drawing of one moment differs from the first by those slices. It is off here; check-omega-deepfield owns it.
require(path.join(OUT, 'cyclical/deepfield.js')).DEEP.from = Infinity;
const rng = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const palette = {};
const problems = new Map();
let frames = 0;
let rolls = 0;
let mixed = 0;
let rests = 0;
let ins = 0;
let outs = 0;
let pictures = 0;
let stands = 0;
const outOf = new Set();

for (let seed = 1 + FROM; seed <= SEEDS + FROM; seed += 1) {
  const rand = rng(seed * 7919);
  reading = seed % 3 === 0 ? READING.slow : READING.quick;
  let t = C.CYCLE_EPOCH + 24 * 3_600_000 + Math.round((0.15 + 0.6 * rand()) * 3_600_000);
  S.CYCLICAL_CLOCK.now = () => t;
  const v = K.parseValues(CYCLICAL_DEF, { twinkle: 0, crowd: 0 });
  const env = { w: 240, h: 135, pointer: { x: 120, y: 67, down: false }, solids: [{ x0: 150, y0: 10, x1: 235, y1: 120 }], random: rand, ground: 0 };
  const state = engine.init(env, v);
  const story = [];
  let was = null;
  let settling = 0; // (pictures left of the three after a minute away, in which the view settles on where its galaxy is now)
  const depth = (st) => O.depthOf(st, v);
  let quiet = 0;
  const fail = (what) => {
    const f = problems.get(what) ?? { n: 0, first: '' };
    f.n += 1;
    if (f.first === '') f.first = `seed ${seed}, after ${story.slice(-7).join(', ')} (rung ${state.rung}, ${depth(state).toFixed(3)} in, web zoom ${state.cosmos.root.cam.z.toFixed(1)}${state.galaxy?.visit ? `, galaxy zoom ${state.galaxy.visit.shown.toFixed(1)}` : ''})`;
    problems.set(what, f);
  };
  const look = () => {
    frames += 1;
    const d = depth(state);
    if (settling > 0) settling -= 1;
    const g = state.galaxy;
    const inside = state.rung === 'galaxy';
    quiet += 1;
    if (was !== null && was.w === env.w) {
      const step = Math.abs(Math.log(d / was.d));
      const crossed = inside !== was.inside;
      // (Inside, a flight to a planet or a system you asked for goes as fast as it goes.)
      // (Put out because its hole has the galaxy, or the cycle's end has come, in the dark: OUT BEFORE THE END, check-omega-way-out's.)
      const putOut = crossed && !inside && Boolean(state.dark);
      if (putOut) ;
      else if (crossed ? step > 0.45 : !inside && step > 1.3) fail(`1. how far in you are jumped ${crossed ? (inside ? 'going in' : 'coming out') : 'on the web'}`);
      if (crossed && !putOut) {
        const at = inside ? (Number.isNaN(g.aim.x) ? null : R.middleCell(g)) : state.cosmos.rails.matterIn[state.dot] === 1 ? null : S.dotAt(state.cosmos, state.dot, env);
        const gap = at === null || was.at === null ? 0 : Math.hypot(at.x - was.at.x, at.y - was.at.y);
        // A jump is what the hand-over adds to how it was moving already: rolled fast, far from the pointer, it goes 6 cells a
        // frame before, through and after it (seed 10, 2026-12-22: 5.2, 6.1, 6.4, 7.5, a red at the 6 this allowed). So it may
        // stay where it was or go on as it went, within the two cells of rule 3 (136 hand-overs over 24 seeds: 1.2 at most).
        // (Slowing as it hands over it lands between the two, so it is measured to the way between them: over 48 seeds, 542 hand-overs on main, 2.6 cells
        // off that way at the most, HOME switched off 2.2; as it was measured, main broke it 5 times in 48 and only the first nine seeds never did. Back to 2 with SMOOTH ROLLS 2, which mends this hand-over.)
        const along = gap === 0 || was.move === null ? 0 : Math.max(0, Math.min(1, ((at.x - was.at.x) * was.move.x + (at.y - was.at.y) * was.move.y) / Math.max(1e-9, was.move.x ** 2 + was.move.y ** 2)));
        const jump = gap === 0 || was.move === null ? gap : Math.hypot(at.x - was.at.x - along * was.move.x, at.y - was.at.y - along * was.move.y);
        if (jump > 2.7 && settling === 0) fail(`3. the galaxy jumped across the screen ${inside ? 'going in' : 'coming out'}`);
        if (inside) ins += 1;
        else outs += 1;
      }
    }
    let at = null;
    if (inside && g.visit !== null) at = R.middleCell(g);
    else if (state.dot >= 0 && state.cosmos.rails.matterIn[state.dot] !== 1) at = S.dotAt(state.cosmos, state.dot, env);
    // (How it moved this frame, in cells; null where there is nothing to compare: the first frame, a window resized, a hand-over.)
    const move = at !== null && was !== null && was.at !== null && was.w === env.w && was.inside === inside ? { x: at.x - was.at.x, y: at.y - was.at.y } : null;
    was = { d, at, w: env.w, inside, move };
    // At rest, when nothing has been asked for three seconds.
    if (inside && quiet === 181 && g.visit !== null && g.visit.planet < 0 && g.visit.arrive >= 1) {
      rests += 1;
      if (Math.abs(Math.log(g.visit.shown / g.visit.zoom)) > 0.01) fail('5. the view is not at rest');
    }
    const handing = state.rung === 'in';
    if (handing) mixed += 1;
    // Its picture, now and then (and more often in the hand-over).
    if (frames % (handing ? 9 : 61) === 0 && !(g !== null && g.sb.grab !== null)) {
      pictures += 1;
      const [seen, web] = [0, 1].map(() => new Uint32Array(env.w * env.h));
      drawn.web = drawn.galaxy = 0;
      engine.render(state, v, seen, palette, env);
      // Which of the two it drew, counted as it drew them (the galaxy's drawing keeps a little of what it drew last, so a
      // second drawing to compare with is not always the same).
      const share = inside ? 0 : O.standShare(state);
      if (share > 0) {
        stands += 1;
        if (S.dotZoom(state.cosmos, state.stand.dot) <= O.STAND.from) fail('2. a galaxy is drawn from its own sky too far out');
      }
      if (drawn.web > 0 && drawn.galaxy > 0 && share <= 0) fail('2. both are drawn');
      if (inside ? drawn.web > 0 : drawn.galaxy > 0 && share <= 0) fail(`2. ${inside ? 'in a galaxy, the web is drawn' : 'on the web, a galaxy is drawn'}`);
      if (inside) return;
      // (The third frame of a dive shows the second's again: it is the web's, a frame old.)
      if (state.rung === 'in' && state.stand?.steps === 3) return;
      // (Dark, or its light coming back: the same.)
      if (share > 0 || state.dark) return;
      S.cyclicalEngine.render(state.cosmos, v, web, palette, env);
      let notWeb = 0;
      for (let i = 0; i < seen.length; i += 1) if (seen[i] !== web[i]) notWeb += 1;
      // (And the few dots that show the way to the nearest galaxy, when none is in reach.)
      if (notWeb > (state.hint ? O.HINT.cells / 2 + 1 : 0)) fail("4. in the web, the picture is not the web's alone");
    }
  };
  const run = (n) => {
    for (let k = 0; k < n; k += 1) {
      t += 1000 / 60;
      engine.step(state, v, env);
      look();
    }
  };
  const act = (how) => {
    rolls += 1;
    quiet = 0;
    engine.action(state, how, v, env);
  };
  const move = (dx, dy) => Object.assign(env.pointer, { x: Math.min(env.w - 1, Math.max(0, env.pointer.x + dx)), y: Math.min(env.h - 1, Math.max(0, env.pointer.y + dy)) });
  const roll = (how, n, gap) => {
    story.push(`${how} x${n} every ${gap}`);
    for (let k = 0; k < n; k += 1) {
      act(how);
      run(gap);
      if (rand() < 0.4) move((rand() - 0.5) * 6, (rand() - 0.5) * 6);
    }
  };
  const some = (least, most) => least + Math.floor(rand() * (most - least + 1));
  run(4);
  for (let a = 0; a < ACTS; a += 1) {
    const p = rand();
    if (p < 0.36) roll('wheel-in', some(4, 27), some(1, 4));
    else if (p < 0.62) roll('wheel-out', some(3, 26), some(1, 4));
    else if (p < 0.7) {
      // In, out, in again before it settles.
      roll('wheel-out', some(8, 16), 1);
      roll('wheel-in', some(2, 6), some(1, 5));
      roll('wheel-out', some(1, 4), some(1, 5));
      roll('wheel-in', some(2, 6), some(1, 5));
    } else if (p < 0.76) {
      story.push('rest');
      run(some(1, 90));
    } else if (p < 0.83) {
      story.push('drag');
      env.pointer.down = true;
      engine.press(state, env.pointer.x, env.pointer.y, v, env, false);
      const [dx, dy] = [(rand() - 0.5) * 16, (rand() - 0.5) * 10];
      for (let k = 0; k < 8; k += 1) {
        move(dx, dy);
        run(1);
      }
      env.pointer.down = false;
    } else if (p < 0.86) {
      story.push('click');
      env.pointer.down = true;
      engine.press(state, env.pointer.x, env.pointer.y, v, env, false);
      run(2);
      env.pointer.down = false;
      run(some(2, 60));
    } else if (p < 0.91) {
      story.push('ESC');
      for (let k = some(1, 3); k > 0; k -= 1) {
        act('wide');
        run(some(1, 30));
      }
    } else if (p < 0.94) roll(rand() < 0.5 ? 'zoom-in' : 'zoom-out', some(2, 8), some(2, 6));
    else if (p < 0.96) {
      story.push('window resized');
      [env.w, env.h] = env.w === 240 ? [200, 150] : [240, 135];
      move(0, 0);
      run(2);
    } else if (p < 0.98) {
      story.push('tab left a minute');
      t += 60_000;
      settling = 4;
      was = null; // (A minute is 1.7 billion years: every galaxy has moved, and nobody saw it from one picture to the next.)
      run(3);
    } else {
      story.push('pointer across');
      Object.assign(env.pointer, { x: rand() * env.w, y: rand() * env.h });
      run(3);
    }
    if (a % 15 === 14) {
      // 6. in at a galaxy under the pointer, from the web.
      const out = () => {
        for (let k = 0; k < 160 && state.rung !== 'cosmos'; k += 1) {
          act('wheel-out');
          run(state.rung === 'galaxy' && k % 4 === 3 ? 30 : 6);
        }
        if (state.rung !== 'cosmos') fail('6. rolled out and out and never got to the web');
      };
      out();
      story.push('steady roll in at a galaxy');
      run(150);
      engine.action(state, 'wide', v, env);
      run(90);
      const spot = [];
      const [idx, sx, sy] = [new Int32Array(256), new Float32Array(256), new Float32Array(256)];
      const n = S.dotsNear(state.cosmos, env.w / 2, env.h / 2, env, 50, idx, sx, sy);
      // (Not one on a black hole's disc: there the hover names the hole and a roll goes to the hole, to the end, by design:
      // d2e681a0, "rolled in on a black hole, it grows to the end". Seed 1 pointed at a galaxy on one and flew past it.)
      const onHole = (x, y) => (S.probeCyclical(state.cosmos, x, y, env) ?? '').startsWith('BLACK HOLE');
      for (let k = 0; k < n; k += 1) if (sx[k] > 8 && sx[k] < env.w - 8 && sy[k] > 8 && sy[k] < env.h - 8 && !onHole(sx[k], sy[k])) spot.push(k);
      if (spot.length === 0 || state.rung !== 'cosmos') continue;
      const k = spot[some(0, spot.length - 1)];
      Object.assign(env.pointer, { x: sx[k], y: sy[k] });
      for (let m = 0; m < 60 && state.rung === 'cosmos'; m += 1) {
        act('wheel-in');
        run(4);
      }
      if (state.rung === 'cosmos') fail('6. rolled in and in at a galaxy and never got into it');
      // ...and out, from one of the places there is in it: its far end, a system, a planet, open flight.
      run(120);
      const place = ['the far end', 'a planet', 'open flight', 'a system'][((a - 14) / 15 + seed) % 4];
      story.push(`to ${place}`);
      if (place !== 'the far end') roll('wheel-in', 24, 4);
      run(200);
      if (place === 'a planet') act('follow');
      if (place === 'open flight') for (let k2 = 0; k2 < 4 && state.galaxy !== null && state.galaxy.visit !== null; k2 += 1) {
        act('wide');
        run(60);
      }
      run(some(0, 300));
      const visit = state.galaxy?.visit;
      outOf.add(state.rung !== 'galaxy' ? state.rung : visit === null ? 'open flight' : visit.planet >= 0 ? 'a planet' : 'a system');
      story.push('steady roll out');
      out();
    }
  }
}

{
  // 7. The wheel (app/lib/backdrops/wheel.ts).
  const { makeRoller } = require(path.join(OUT, 'wheel.js'));
  const total = (events) => {
    const roll = makeRoller();
    return events.map(([by, t, mode = 0]) => roll(by, mode, t)).reduce((a, b) => a + b, 0);
  };
  const push = (by, n, from = 0) => Array.from({ length: n }, (_, k) => [by, from + k * 16]);
  const wrong = [];
  const is = (got, want, what) => got !== want && wrong.push(`${what}: ${got}, not ${want}`);
  is(total([[100, 0], [100, 20], [-100, 40]]), 1, 'a wheel: two out and one in');
  is(total([[-240, 0]]), -1, 'a wheel that says 240 a notch');
  is(total([[3, 0, 1]]), 1, "a wheel that says lines");
  is(total(push(-4, 60)), -4, 'a trackpad pushed 240 pixels');
  is(total(push(-4, 10)), 0, 'a trackpad brushed');
  is(total([...push(-4, 10), ...push(4, 10, 160)]), 0, 'brushed one way and back');
  is(total([...push(-4, 14), ...push(-4, 14, 2000)]), 0, 'two brushes, seconds apart');
  for (const line of wrong) problems.set(`7. the wheel: ${line}`, { n: 1, first: '' });
}

console.log(`${rolls} rolls, ${frames} frames (${ins} times in, ${outs} out, ${mixed} frames on the way in; ${pictures} pictures, ${stands} with a galaxy from its own sky, ${rests} rests), out from ${[...outOf].join(', ')}`);
for (const [what, { n, first }] of [...problems].sort()) console.error(`FAIL ${what}: ${n} frames. The first: ${first}`);
if (frames < 5000 || ins < 20 || outs < 20 || pictures < 100 || stands < 10 || rests < 3) {
  console.error('too little of it was tried to say anything');
  process.exit(1);
}
console.log(problems.size === 0 ? '7/7 checks passed' : `${problems.size} kinds of frame broken`);
process.exit(problems.size === 0 ? 0 : 1);
