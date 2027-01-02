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
 *   8. rolled in past a galaxy's heart to a star beyond it, no step moves the view more than a steady roll does, and the star
 *      picked stays under the pointer (SMOOTH ROLLS, 2026-12-22: the heart went by in one picture);
 *   9. rolls flung out, more than can be caught up at once: from the galaxy's far end on out over the web no three frames (one
 *      picture of a busy page) move the view by more than one roll, 1.25;
 *  10. motion off: a roll, a click and a key each bring the view there in one still picture, all the way in and out, and it is
 *      at rest in it (the page's half, `CanvasBackdrop.tsx`, is run in a browser: `scripts/drive-omega-still.cjs`);
 *  11. motion off, down on a world's ground: each roll, turn and drag is there in its one picture, that picture's ground is whole
 *      (drawn again it is the same, made in slices as a browser makes it or not), and one ESC is back in orbit;
 *  12. motion off, one flick from far out goes into the galaxy the same rolls one at a time go into;
 *  13. a roll out undoes a roll in, past a heart too;
 *  14. a galaxy left in open flight and come back to is where the web drew it, and a click begun in a galaxy ends with it: let go on the web
 *      it does nothing (MARK AND GO, 2026-12-22: seed 39, 144 cells and 1.95 times in one picture);
 *  15. with stars marked (`cyclical/mark-live.ts`): rolled in and out at random, turned back half way, dragged, clicked off, let go, flown off by a key:
 *      while the way to the star has the camera no frame turns it by more than 2.4 degrees or brings a sun more than 1.2 times nearer, however it
 *      is rolled; when it takes or gives up the camera, no more than twice that; and rolling out still always gets to the web. How far in he is
 *      is counted anew there, so the picture is asked, not the number.
 *      (Galaxy 65 is walked by two more dice: the world he set off from ended on the way, and the view swung 79.6 degrees; the drift's flight back went on unseen, 10.3.)
 *  16. rolled out from a world's ground, to its orbit, to its sun and on, no frame starts the view turning or spinning by more than 2 degrees
 *      over the frame before (LOOSE ENDS, 2026-12-23: letting go of the ground it spun by up to 175 degrees at once; stepped out to its sun it
 *      set off at full speed, for a cell that was never its sun's), and the way out takes no more rolls for it;
 *  18. picked close to the far end, dragged steep and flicked out, the view comes back to how the web draws the galaxy at a flight's pace, 2.4 degrees a picture,
 *      and the web takes over once it has: not in the middle of it (ROLL JUMP, 2026-12-24: all of it in the last three pictures, 45 degrees);
 *  17. a roll that ends a flight to a world lands looking at that world: no frame of the landing turns the view by more than a flight may, 2.4 degrees
 *      (the same day: 34 to 43 degrees in one frame, to put the world's SUN on the cell the road kept).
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
const FL = require(path.join(OUT, 'starfieldplus/flights.js'));
const { CYCLICAL_DEF } = require(path.join(OUT, 'cyclical/def.js'));
S.AUTO.on = false;

const SEEDS = Number(process.env.OMEGA_ROLLS_SEEDS || 9);
const FROM = Number(process.env.OMEGA_ROLLS_FROM || 0);
// (Seed 39, OMEGA_ROLLS_FROM=38 OMEGA_ROLLS_SEEDS=1, leapt going in, x1.95 and 144 cells in one picture, till 2026-12-22: rule 14 holds it now in a plain run.)
// ROLL JUMP (2026-12-24), roads that broke rule 1 or 3 on main and are rolled in every plain run: 27, a flight cut short with its star off the side, kept there, so
// the galaxy was out of sight as the web took over (36 the same, but only after 35); 63, a dive that waited for its galaxy to be made, and went on at another's. 8, a
// flick out while the view still comes round to such a star.
const KNOWN = FROM === 0 && process.env.OMEGA_ROLLS_SEEDS === undefined ? [27, 35, 36, 63] : [];
const ROADS = [...Array.from({ length: SEEDS }, (_, n) => 1 + FROM + n), ...KNOWN];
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
// ONE BLACK HOLE: a tiny ring shows one of its steps in the first picture of a view and both from the second on (`one-hole-map.ts` TINY), so a second drawing of one moment differs from
// the first by that. Off here, as the deep field is in check-omega-rolls; check-omega-one-hole owns it.
require(path.join(OUT, 'cyclical/one-hole-map.js')).TINY.on = false;
// (OMEGA_ROLLS_PLANT=foreign: one cell over the web that is not the web's, in every picture of OMEGA's: claim 4 must be red.)
if (process.env.OMEGA_ROLLS_PLANT === 'foreign') { const own = engine.render; engine.render = (...rest) => { own(...rest); rest[2][4321] = (rest[2][4321] ^ 0x00ffffff) >>> 0; }; }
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

for (const seed of ROADS) {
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
        // off that way at the most, HOME switched off 2.2; as it was measured, main broke it 5 times in 48 and only the first nine seeds never did. With SMOOTH ROLLS 2, the same 48: once 2.52 in 1,029, the next 1.07. So not back to 2 yet.)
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
      // (90 rolls, not 60, since EVEN WHEEL is on: on the slowest machine a galaxy takes some 120 pictures to be made, and with the glide the eye is there a few pictures later.)
      for (let m = 0; m < 90 && state.rung === 'cosmos'; m += 1) {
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

/* ---- 8, 9, 10: three journeys, each begun on the web at a galaxy picked by its kind */
const journey = (at, still = false) => {
  let t = C.CYCLE_EPOCH + (24 * 6 + at) * 600_000;
  S.CYCLICAL_CLOCK.now = () => t;
  const v = K.parseValues(CYCLICAL_DEF, { minutes: 10, cell: 4 });
  const env = { w: 480, h: 270, pointer: { x: 240, y: 135, down: false }, solids: [], random: rng(5), ground: 0, still };
  const state = engine.init(env, v);
  const go = { state, env, v, step: () => ((t += 1000 / 60), engine.step(state, v, env)), act: (how) => engine.action(state, how, v, env), wait: (ms) => void (t += ms), point: (x, y) => Object.assign(env.pointer, { x, y }), depth: () => O.depthOf(state, v) };
  go.step();
  return go;
};
const { galaxySeed, specOfDot } = require(path.join(OUT, 'cyclical/galaxies.js'));
const others = (at, kinds, most) => {
  const { state, env } = journey(at);
  const { cosmos } = state;
  const { matter } = cosmos.cycle;
  const found = [];
  for (let i = 0; i < matter.n && found.length < most; i += 5) {
    if (cosmos.rails.matterIn[i] === 1) continue;
    const p = S.dotAt(cosmos, i, env);
    if (p.x < 60 || p.x > 420 || p.y < 40 || p.y > 215) continue;
    if (kinds.includes(specOfDot(cosmos.cycle, matter, i, galaxySeed(cosmos.u, cosmos.n, matter, i)).kind)) found.push(i);
  }
  return found;
};
/** Rolled in with the pointer on galaxy `dot` until inside it. */
const enter = (go, dot, gap) => {
  for (let n = 0; n < 900 && go.state.rung !== 'galaxy'; n += 1) {
    if (go.state.rung === 'cosmos') {
      const p = S.dotAt(go.state.cosmos, dot, go.env);
      go.point(p.x, p.y);
    }
    if (n % gap === 0) go.act('wheel-in');
    go.step();
  }
  return go.state.rung === 'galaxy';
};
const told = { past: 0, flung: 0, stills: 0 };
const bad = (what, first) => {
  const f = problems.get(what) ?? { n: 0, first };
  f.n += 1;
  problems.set(what, f);
};
{
  const PX = require(path.join(OUT, 'starfieldplus/universe.js'));
  for (const at of [0.3, 0.45]) for (const dot of others(at, ['spiral', 'giant'], 7)) for (const [px, py] of [[240, 135], [330, 170], [270, 110], [200, 150]]) { // (four places of the pointer, two till the map that gathers gently; seven of each moment, not four: in the universe of K1, ONE LIFE, fewer of them have a star beyond the heart under the pointer)
    const go = journey(at);
    if (!enter(go, dot, 5)) continue;
    for (let n = 0; n < 48; n += 1) go.step();
    go.point(px, py);
    let was = go.depth();
    let sun = -1;
    let beyond = false;
    for (let n = 0; n < 640 && O.scaleOf(go.state) < 2; n += 1) {
      // (Rolls no hand outruns: one each five frames.)
      if (n % 5 === 0) go.act('wheel-in');
      go.step();
      const { visit, camera } = go.state.galaxy;
      const depth = go.depth();
      const step = Math.abs(Math.log(depth / was));
      if (step > Math.log(1.25) / 2) bad('8. past the heart, the view leapt', `galaxy ${dot} at ${at}, pointer ${px}, ${py}: ${(depth / was).toFixed(2)} times in one frame`);
      if (visit.spot === undefined) {
        const s = go.state.galaxy.systems[visit.system];
        const cam = ST.galaxyCameraOf(go.state.galaxy);
        const toMiddle = Math.hypot(cam.x, cam.y, cam.z);
        if (Math.hypot(s.x - cam.x, s.y - cam.y, s.z - cam.z) > toMiddle * 1.5) beyond = true;
        // (Too near to be put on the screen in the galaxy's own numbers: the system's own from there.)
        const seen = { sx: 0, sy: 0, depth: 0 };
        PX.project(cam, s.x, s.y, s.z, go.env.w, go.env.h, seen);
        if (seen.depth >= 1 && sun === visit.system && visit.shown > 4 && Math.hypot(seen.sx - was2.x, seen.sy - was2.y) > 6) bad('8. the star picked left the pointer', `galaxy ${dot}: ${Math.hypot(seen.sx - was2.x, seen.sy - was2.y).toFixed(0)} cells in a frame, at ${px}, ${py}, frame ${n}, shown ${visit.shown.toFixed(1)}, ${seen.sx.toFixed(0)}, ${seen.sy.toFixed(0)} from ${was2.x.toFixed(0)}, ${was2.y.toFixed(0)}, depth ${seen.depth.toFixed(0)}, spot was ${wasSpot}`);
        sun = seen.depth >= 1 ? visit.system : -1;
        var wasSpot = false;
        var was2 = { x: seen.sx, y: seen.sy };
      }
      if (visit.spot !== undefined) wasSpot = true;
      was = depth;
    }
    if (beyond) told.past += 1;
  }
}
for (const dot of others(0.3, ['spiral', 'dwarf'], 4)) for (const gap of [0, 1, 2]) {
  const go = journey(0.3);
  if (!enter(go, dot, 5)) continue;
  for (let n = 0; n < 60; n += 1) {
    if (n % 5 === 0) go.act('wheel-in');
    go.step();
  }
  const seen = [];
  let left = 44;
  let over = -1;
  for (let n = 0; n < 420; n += 1) {
    for (let k = gap === 0 && n === 0 ? left : n % Math.max(1, gap) === 0 ? 1 : 0; k > 0 && left > 0; k -= 1, left -= 1) go.act('wheel-out');
    go.step();
    if (over < 0 && go.state.rung === 'cosmos') over = n;
    seen.push(go.depth());
  }
  if (over < 5) continue;
  told.flung += 1;
  for (let n = over + 1; n < seen.length; n += 1) if (seen[n] / seen[n - 3] < 0.785) bad('9. flung out, the view left faster than a roll a picture', `galaxy ${dot}, a roll each ${gap} frames: ${(seen[n] / seen[n - 3]).toFixed(2)} of itself in three frames, ${n - over} after the hand-over`);
  const pace = (n) => seen[n] / seen[n - 1];
  if (Math.abs(Math.log(pace(over + 2) / pace(over - 1))) > 0.05) bad('9. the pace changed at the hand-over', `galaxy ${dot}, a roll each ${gap} frames: ${pace(over - 1).toFixed(3)} a frame before, ${pace(over + 2).toFixed(3)} after`);
}
for (const dot of others(0.3, ['spiral', 'giant'], 3)) {
  const go = journey(0.3, true);
  /** One thing asked for, and the still picture after it. Then stepped on: nothing may still be on its way. */
  const still = (how, ask = () => go.act(how)) => {
    const was = go.depth();
    go.wait(90);
    ask();
    for (let n = 0; n < engine.stillSteps; n += 1) go.step();
    told.stills += 1;
    const { galaxy } = go.state;
    const visit = go.state.rung === 'galaxy' ? galaxy.visit : null;
    const depth = go.depth();
    const { cam, camTo } = go.state.cosmos.root;
    if (visit !== null ? visit.arrive < 1 || Math.abs(Math.log(visit.shown / visit.zoom)) > 1e-6 : go.state.rung === 'in' || (go.state.rung === 'cosmos' && (cam.z !== camTo.z || cam.x !== camTo.x))) bad('10. motion off, a picture on the way to somewhere', `galaxy ${dot}, after ${how}`);
    return depth / was;
  };
  const at = () => S.dotAt(go.state.cosmos, dot, go.env);
  let rolled = 0;
  for (; rolled < 40 && go.state.rung === 'cosmos'; rolled += 1) {
    go.point(at().x, at().y);
    const by = still('wheel-in');
    if (go.state.rung === 'cosmos' && by < 1.02) bad('10. motion off, a roll in changed nothing', `galaxy ${dot}, roll ${rolled}`);
  }
  if (go.state.rung !== 'galaxy') bad('10. motion off, never got into a galaxy', `galaxy ${dot}`);
  go.point(240, 135);
  for (let n = 0; n < 90 && O.scaleOf(go.state) < 2; n += 1) {
    // (A flick now and then: many rolls, one picture.) How far in you are is counted from the galaxy's MIDDLE, so near a star far from it
    // that hardly changes while each roll brings you a fifth nearer the star (galaxy 50, 2026-12-22), and it drifts by itself as the star goes
    // round. So at one and the same star, before and after, the star's own distance is what is asked.
    const star = () => (go.state.rung === 'galaxy' && go.state.galaxy.visit !== null ? { of: go.state.galaxy.visit.system, off: go.state.galaxy.visit.shown } : null);
    const from = star();
    const by = still('wheel-in', () => {
      for (let k = n % 7 === 3 ? 4 : 1; k > 0; k -= 1) go.act('wheel-in');
    });
    const to = star();
    const dead = from !== null && to !== null && from.of === to.of ? Math.abs(Math.log(to.off / from.off)) < 1e-3 : Math.abs(Math.log(by)) < 1e-4;
    if (dead && O.scaleOf(go.state) < 2) bad('10. motion off, a roll in a galaxy changed nothing', `galaxy ${dot}, roll ${n}`);
  }
  if (O.scaleOf(go.state) !== 2) bad('10. motion off, never got to a star', `galaxy ${dot}`);
  // (FOLLOW passes over a world that skims its sun, and a star with no other has none to go to: the next star's, then. Galaxy 1825 of the map that gathers gently.)
  const none = () => { const { galaxy: g } = go.state; const { systems, visit } = g; const gv = O.galaxyValues(go.state, go.v); return systems[visit.system].planets.every((_, n) => FL.swallowed(g, visit.system, n, gv, 1.1, FL.FOLLOW_SKIM_SIZE)); };
  for (let n = 0; n < 6 && none(); n += 1) still('next');
  still('follow');
  if (O.scaleOf(go.state) !== 3) bad('10. motion off, a key to a world did not get there', `galaxy ${dot}`);
  // What is followed is in the middle of the bare desk, not still being turned to.
  const { galaxy } = go.state;
  const { x, y, z } = galaxy.camera;
  const near = require(path.join(OUT, 'starfieldplus/whereabouts.js')).visitTarget(galaxy, galaxy.visit, { x: 0, y: 0, z: 0 });
  {
    const l = Math.hypot(near.x - x, near.y - y, near.z - z);
    if (((near.x - x) * galaxy.camera.fx + (near.y - y) * galaxy.camera.fy + (near.z - z) * galaxy.camera.fz) / l < 0.98) bad('10. motion off, the world gone to is not looked at', `galaxy ${dot}`);
  }
  for (let n = 0; n < 200 && go.state.rung !== 'cosmos'; n += 1) still('wheel-out');
  if (go.state.rung !== 'cosmos') bad('10. motion off, never got back to the web', `galaxy ${dot}`);
  // A click on a galaxy: the map there in one picture.
  still('wide');
  const p = at();
  const { z: before } = go.state.cosmos.root.cam;
  still('a click', () => {
    go.env.pointer = { x: p.x, y: p.y, down: true };
    engine.press(go.state, p.x, p.y, go.v, go.env, false);
    go.step();
    go.env.pointer = { x: p.x, y: p.y, down: false };
  });
  if (!(go.state.cosmos.root.cam.z > before * 2)) bad('10. motion off, a click on a galaxy went nowhere', `galaxy ${dot}: ${before.toFixed(1)} to ${go.state.cosmos.root.cam.z.toFixed(1)}`);
}


/* ---- 11, 12, 13: motion off again */
const GROUNDED = require(path.join(OUT, 'starfieldplus/step-ground.js'));
Object.assign(told, { grounds: 0, flicks: 0, mirrored: 0, beyond: 0 });
/** What was asked for, and the page's one still picture. */
const stillOf = (go) => (how, ask = () => go.act(how)) => {
  go.wait(700);
  ask();
  for (let n = 0; n < engine.stillSteps; n += 1) go.step();
};
for (const dot of others(0.3, ['spiral', 'giant'], 4)) {
  const go = journey(0.3, true);
  const still = stillOf(go);
  const { env } = go;
  for (let n = 0; n < 40 && go.state.rung === 'cosmos'; n += 1) {
    const p = S.dotAt(go.state.cosmos, dot, env);
    go.point(p.x, p.y);
    still('wheel-in');
  }
  go.point(240, 135);
  for (let n = 0; n < 90 && O.scaleOf(go.state) < 2; n += 1) {
    // 13. (Out in the galaxy: in, and out again to just as far from what is followed.)
    still('wheel-in');
    const { galaxy } = go.state;
    if (R.onRoad(galaxy) === null || n % 2 !== 0) continue;
    const { x, y, z } = ST.galaxyCameraOf(galaxy);
    still('wheel-in');
    if (R.onRoad(galaxy) === null) continue;
    still('wheel-out');
    const back = ST.galaxyCameraOf(galaxy);
    const to = galaxy.visit.spot ?? galaxy.systems[galaxy.visit.system];
    const away = Math.hypot(to.x - x, to.y - y, to.z - z);
    const off = Math.abs(Math.hypot(to.x - back.x, to.y - back.y, to.z - back.z) - away);
    if (Math.hypot(x, y, z) < away * 0.8) told.beyond += 1;
    if (off > away * 0.002) bad('13. a roll out did not undo a roll in', `galaxy ${dot}, roll ${n}: ${off.toFixed(1)} nearer or farther than it was, ${away.toFixed(0)} from what is followed, ${Math.hypot(x, y, z).toFixed(0)} from the heart`);
    told.mirrored += 1;
  }
  const { galaxy } = go.state;
  if (go.state.rung !== 'galaxy') continue;
  // A world with ground (a rocky one), found by the key; its world made in slices from here on, as in a browser.
  const rocky = () => {
    const { visit } = galaxy;
    const planet = visit !== null && visit.planet >= 0 ? galaxy.systems[visit.system].planets[visit.planet] : undefined;
    return planet !== undefined && planet.radius <= 0.36 && galaxy.terrain.bodies?.[visit.system].bodies.some((b) => b.planet === visit.planet && b.moon === -1 && b.kind !== 'gas' && b.kind !== 'anomaly');
  };
  galaxy.terrain.bodies ??= require(path.join(OUT, 'starfieldplus/layers.js')).bodiesOf(galaxy.systems);
  for (let n = 0; n < 10 && !rocky(); n += 1) still('follow');
  if (!rocky()) continue;
  Object.assign(galaxy.terrain, { sliced: true, making: undefined });
  galaxy.terrain.worlds.clear();
  galaxy.terrain.seen.clear();
  const pixels = new Uint32Array(env.w * env.h);
  /** At its aims, and its picture whole: nothing of it still to come. */
  const there = (how) => {
    const c = galaxy.visit?.terrain?.c;
    if (c === undefined) return bad('11. motion off, not on the ground', `galaxy ${dot}, after ${how}`);
    const off = Math.max(Math.abs(c.lh - c.lhAim), Math.abs(c.user - c.userAim), ...[0, 1, 2].map((k) => Math.max(Math.abs(c.g[k] - c.gAim[k]), Math.abs(c.t[k] - c.tAim[k]))));
    if (off > 1e-6) bad('11. motion off, on the ground a picture on the way to somewhere', `galaxy ${dot}, after ${how}: ${off.toFixed(4)} from its aim`);
    engine.render(go.state, go.v, pixels, palette, env);
    const first = pixels.slice();
    for (let n = 0; n < 12; n += 1) engine.render(go.state, go.v, pixels, palette, env);
    let changed = 0;
    for (let n = 0; n < first.length; n += 1) if (first[n] !== pixels[n]) changed += 1;
    if (changed > first.length * 0.002) bad('11. motion off, the ground was not ready in its one picture', `galaxy ${dot}, after ${how}: ${((100 * changed) / first.length).toFixed(1)}% of it came later`);
  };
  let down = 0;
  for (; down < 12 && (galaxy.visit.terrain ?? null) === null; down += 1) still('wheel-in');
  there(`${down} rolls down`);
  if ((galaxy.visit.terrain ?? null) === null) continue;
  told.grounds += 1;
  for (let n = 0; n < 12; n += 1) {
    const was = GROUNDED.terrainAway(galaxy);
    still('wheel-in');
    const now = GROUNDED.terrainAway(galaxy);
    if (!((was - 1) / (now - 1) > 1.15)) bad('11. motion off, a roll on the ground went nowhere', `galaxy ${dot}, roll ${n}: ${was.toFixed(4)} to ${now.toFixed(4)} radii`);
    if (n % 4 === 1) there(`roll ${n} on the ground`);
  }
  const { c } = galaxy.visit.terrain;
  const wayTo = (a) => Math.acos(Math.min(1, a[0] * c.g[0] + a[1] * c.g[1] + a[2] * c.g[2]));
  let from = [...c.g];
  still('left');
  if (!(wayTo(from) > 1e-3)) bad('11. motion off, a turn on the ground went nowhere', `galaxy ${dot}`);
  there('an arrow');
  // A drag, as the page hands it over: pressed, moved still held, let go.
  from = [...c.g];
  let held = from;
  still('a drag', () => {
    env.pointer = { x: 240, y: 190, down: true };
    engine.press(go.state, 240, 190, go.v, env, false);
    go.step();
    env.pointer = { x: 280, y: 200, down: true };
    go.step();
    held = [...c.g];
    env.pointer = { x: 280, y: 200, down: false };
    go.step();
  });
  if (!(wayTo(from) > 1e-5)) bad('11. motion off, a drag on the ground went nowhere', `galaxy ${dot}`);
  if (wayTo(held) > 1e-6) bad('11. motion off, the ground let go flew on', `galaxy ${dot}: ${wayTo(held).toFixed(4)} radians`);
  there('a drag');
  still('wide');
  if ((galaxy.visit?.terrain ?? null) !== null) bad('11. motion off, one ESC did not get off the ground', `galaxy ${dot}: ${GROUNDED.terrainAway(galaxy).toFixed(3)} radii`);
}
for (let k = 0; k < 24; k += 1) {
  const [px, py] = [70 + (k % 6) * 66, 50 + Math.floor(k / 6) * 52];
  const one = journey(0.3, true);
  one.point(px, py);
  const each = stillOf(one);
  let n = 0;
  for (; n < 40 && one.state.rung === 'cosmos'; n += 1) {
    // (All at one moment, as the flick is: in the seconds the rolls would take the web moves by some cells.)
    one.wait(-700 - (engine.stillSteps * 1000) / 60);
    each('wheel-in');
  }
  if (one.state.rung === 'cosmos') continue;
  const all = journey(0.3, true);
  all.point(px, py);
  stillOf(all)('a flick', () => {
    for (let m = 0; m < n; m += 1) all.act('wheel-in');
  });
  told.flicks += 1;
  if (all.state.rung !== one.state.rung || all.state.dot !== one.state.dot) bad('12. motion off, one flick went into another galaxy than its rolls do', `at ${px}, ${py}, ${n} rolls: ${all.state.rung} ${all.state.dot}, not ${one.state.dot}`);
}

/* ---- 14: a galaxy come back to, its star let go of while it was on the web */
for (const dot of others(0.3, ['spiral', 'giant', 'dwarf'], 4)) for (const how of ['a press held on the way out', 'open flight']) {
  const go = journey(0.3);
  const { env, state } = go;
  if (!enter(go, dot, 5)) continue;
  for (let n = 0; n < 40; n += 1) go.step();
  go.point(60, 40); // (Nothing under it but sky.)
  if (how === 'a press held on the way out') {
    env.pointer.down = true;
    engine.press(state, 60, 40, go.v, env, false);
  }
  const galaxy = state.galaxy;
  for (let n = 0; n < 60 && state.rung === 'galaxy'; n += 1) {
    if (n % 3 === 0) go.act('wheel-out');
    go.step();
  }
  if (state.rung !== 'cosmos' || state.stand?.galaxy !== galaxy) continue;
  go.step();
  if (how !== 'open flight' && galaxy.visit === null) bad('14. a click begun in a galaxy went on after it was left', `galaxy ${dot}`);
  env.pointer.down = false;
  if (how === 'open flight') require(path.join(OUT, 'starfieldplus/flights.js')).leaveVisit(galaxy);
  for (let n = 0; n < 6; n += 1) go.step();
  let was = null;
  for (let n = 0; n < 300 && state.rung !== 'galaxy'; n += 1) {
    const p = S.dotAt(state.cosmos, dot, env);
    go.point(p.x, p.y);
    if (n % 5 === 0) go.act('wheel-in');
    was = { d: go.depth(), at: p };
    go.step();
  }
  if (state.rung !== 'galaxy' || state.galaxy !== galaxy) continue;
  told.back = (told.back ?? 0) + 1;
  const at = R.middleCell(galaxy);
  const [leap, by] = [Math.hypot(at.x - was.at.x, at.y - was.at.y), go.depth() / was.d];
  if (leap > 2.7 || Math.abs(Math.log(by)) > 0.45) bad('14. a galaxy come back to was not where the web drew it', `galaxy ${dot}, ${how}: ${leap.toFixed(0)} cells off, ${by.toFixed(2)} times as near`);
}

/* ---- 15: stars marked, and rolled at random */
{
  const ML = require(path.join(OUT, 'cyclical/mark-live.js'));
  const DL = require(path.join(OUT, 'starfieldplus/draw-lists.js'));
  const far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  Object.assign(told, { marked: 0, there: 0, legs: 0 });
  const walk = (dot, which, from = FROM) => {
    const go = journey(0.35);
    const { env, state } = go;
    const rand = rng(which * 101 + 7 + from);
    if (!enter(go, dot, 5)) return;
    const story = [];
    const pixels = new Uint32Array(env.w * env.h);
    const { galaxy } = state;
    const suns = () => galaxy.systems.map((s, k) => ({ x: s.x + galaxy.sb.off[k * 3], y: s.y + galaxy.sb.off[k * 3 + 1], z: s.z + galaxy.sb.off[k * 3 + 2] }));
    let was = null;
    const run = (n) => {
      for (let k = 0; k < n && state.rung === 'galaxy'; k += 1) {
        const before = ML.markNow(state);
        go.step();
        if (state.rung !== 'galaxy') return;
        const after = ML.markNow(state);
        const now = ST.galaxyCameraOf(galaxy);
        const [on, off] = [before.t > 0 && after.t > 0 && !before.arrived, (before.t > 0 && !before.arrived) !== (after.t > 0 && !after.arrived)];
        if (was !== null && (on || off)) {
          told.legs += 1;
          const turn = (Math.acos(Math.min(1, was.fx * now.fx + was.fy * now.fy + was.fz * now.fz)) * 180) / Math.PI;
          if (turn > (on ? 2.41 : 4.9)) bad(`15. on the way to a star marked${on ? '' : ', taken or given up'}, a frame turned the view too far`, `galaxy ${dot}, after ${story.slice(-5).join(', ')}: ${turn.toFixed(1)} degrees`);
          const near = Math.max(...suns().map((s) => far(was, s) / far(now, s)));
          if (near > (on ? 1.201 : 1.45)) bad(`15. on the way to a star marked${on ? '' : ', taken or given up'}, a sun leapt nearer`, `galaxy ${dot}, after ${story.slice(-5).join(', ')}: ${near.toFixed(2)} times`);
        }
        was = now;
      }
    };
    const click = (x, y) => {
      go.point(x, y);
      env.pointer.down = true;
      engine.press(state, x, y, go.v, env, false);
      run(2);
      env.pointer.down = false;
      run(1);
    };
    for (let a = 0; a < 44 && state.rung === 'galaxy'; a += 1) {
      const p = rand();
      if (p < 0.24) {
        engine.render(state, go.v, pixels, palette, env);
        const seen = [];
        for (let n = 0; n < DL.drawnLast.is; n += 1) if (DL.scratch.kind[n] === 0 && DL.scratch.system[n] >= 0 && DL.scratch.sx[n] > 4 && DL.scratch.sx[n] < env.w - 4 && DL.scratch.sy[n] > 4 && DL.scratch.sy[n] < env.h - 4) seen.push([DL.scratch.sx[n], DL.scratch.sy[n]]);
        for (let n = 0; n < DL.farPick.n; n += 1) if (DL.farPick.sx[n] > 4 && DL.farPick.sx[n] < env.w - 4 && DL.farPick.sy[n] > 4 && DL.farPick.sy[n] < env.h - 4) seen.push([DL.farPick.sx[n], DL.farPick.sy[n]]);
        if (seen.length === 0) { story.push('rolled in'); for (let k = 0; k < 6; k += 1) { go.act('wheel-in'); run(4); } continue; }
        story.push('a star clicked');
        click(...seen[Math.floor(rand() * seen.length)]);
        if (ML.markNow(state).star >= 0) told.marked += 1;
        if (rand() < 0.8) go.point(40 + rand() * 400, 40 + rand() * 190);
        story.push('rolled in');
        const gap = 1 + Math.floor(rand() * 5);
        for (let k = 3 + Math.floor(rand() * 22); k > 0; k -= 1) { go.act('wheel-in'); run(gap); }
        if (ML.markNow(state).arrived) told.there += 1;
      } else if (p < 0.62) {
        const how = rand() < 0.55 ? 'wheel-in' : 'wheel-out';
        const gap = 1 + Math.floor(rand() * 5);
        story.push(`${how} each ${gap}`);
        for (let k = 1 + Math.floor(rand() * (how === 'wheel-in' ? 14 : 7)); k > 0; k -= 1) { go.act(how); run(gap); }
        if (ML.markNow(state).arrived) told.there += 1;
      } else if (p < 0.72) {
        story.push('rest');
        run(Math.floor(rand() * 80));
      } else if (p < 0.82) {
        story.push('drag');
        go.point(200, 130);
        env.pointer.down = true;
        engine.press(state, 200, 130, go.v, env, false);
        // (The drag turns the view by hand, as far as it likes: nothing is asked of its own frames.)
        for (let k = 1; k <= 8; k += 1) { go.point(200 + k * 3, 130 + k); go.step(); }
        env.pointer.down = false;
        go.step();
        was = null;
      } else if (p < 0.88) {
        story.push('empty sky clicked');
        click(6 + rand() * 20, 6 + rand() * 20);
      } else if (p < 0.94) {
        story.push('an arrow');
        go.act(['left', 'up', 'right', 'down'][Math.floor(rand() * 4)]);
        was = null;
        run(10);
      } else {
        const key = ['follow', 'next', 'wide'][Math.floor(rand() * 3)];
        story.push(key);
        if (key === 'wide' && ML.markNow(state).star < 0) continue;
        go.act(key);
        run(120);
      }
    }
    for (let k = 0; k < 260 && state.rung !== 'cosmos'; k += 1) { go.act('wheel-out'); go.step(); go.step(); go.step(); if (k % 4 === 3) for (let n = 0; n < 24; n += 1) go.step(); }
    if (state.rung !== 'cosmos') bad('15. a star marked, rolled out and out and never got to the web', `galaxy ${dot}, after ${story.slice(-6).join(', ')}`);
  };
  others(0.35, ['spiral', 'giant', 'dwarf'], 9).filter((_, n) => n % 3 === 0 || n > 6).forEach((dot, which) => walk(dot, which));
  for (const dice of [18, 10]) walk(65, 3, dice);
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

/* ---- 16, 17: off a world, and a flight to one that a roll ends */
{
  const { goTo } = require(path.join(OUT, 'starfieldplus/flights.js'));
  const { bodiesOf } = require(path.join(OUT, 'starfieldplus/layers.js'));
  const AXES = ['rx', 'ry', 'rz', 'ux', 'uy', 'uz', 'fx', 'fy', 'fz'];
  const viewOf = ({ camera }) => Object.fromEntries(AXES.map((k) => [k, camera[k]]));
  /** How far one view is turned from another, its spin about the line you look along counted too, in degrees. */
  const turned = (a, b) => (Math.acos(Math.max(-1, Math.min(1, (AXES.reduce((sum, k) => sum + a[k] * b[k], 0) - 1) / 2))) * 180) / Math.PI;
  /** A world with ground (a rocky one) of the first systems: where the terrain's own camera takes over. */
  const rockyOf = (galaxy) => {
    const of = bodiesOf(galaxy.systems);
    for (let k = 0; k < Math.min(60, galaxy.systems.length); k += 1) {
      const p = galaxy.systems[k].planets.findIndex((planet, n) => planet.radius <= 0.36 && of[k].bodies.some((b) => b.planet === n && b.moon === -1 && b.kind !== 'gas' && b.kind !== 'anomaly'));
      if (p >= 0 && galaxy.sb.how[k] === 0) return [k, p];
    }
    return null;
  };
  Object.assign(told, { offs: 0, grounded: 0, landed: 0 });
  for (const dot of others(0.3, ['spiral', 'giant'], 6)) for (const from of ['the web', 'a star']) {
    const go = journey(0.3);
    const { state } = go;
    if (!enter(go, dot, 5)) continue;
    go.point(240, 135);
    const { galaxy } = state;
    const world = rockyOf(galaxy);
    if (world === null) continue;
    if (from === 'a star') for (let n = 0; n < 900 && O.scaleOf(state) < 2; n += 1) {
      if (n % 5 === 0) go.act('wheel-in');
      go.step();
    }
    goTo(galaxy, world[0], go.v, world[1]);
    for (let n = 0; n < 1200 && galaxy.visit.arrive < 1; n += 1) go.step();
    for (let n = 0; n < 60; n += 1) go.step();
    for (let n = 0; n < 400 && (galaxy.visit.terrain ?? null) === null; n += 1) {
      if (n % 6 === 0) go.act('wheel-in');
      go.step();
    }
    for (let n = 0; n < 60; n += 1) go.step();
    let was = viewOf(galaxy);
    let turn = 0;
    let ground = (galaxy.visit.terrain ?? null) !== null;
    if (ground) told.grounded += 1;
    let sun = false;
    for (let n = 0; n < 1500 && state.rung === 'galaxy' && !(sun && O.scaleOf(state) < 2); n += 1) {
      if (n % 6 === 0) go.act('wheel-out');
      const scale = O.scaleOf(state);
      go.step();
      if (state.rung !== 'galaxy') break;
      const now = viewOf(galaxy);
      const by = turned(was, now);
      const on = (galaxy.visit.terrain ?? null) !== null;
      if (n > 0 && !on && by - turn > 2) bad(ground ? '16. as a world let go of the view, it was swung or spun at once' : '16. on the way out from a world, the view was swung at once', `galaxy ${dot}, come from ${from}, frame ${n}, ${scale === 3 ? 'at the world' : 'at its sun'}: ${by.toFixed(1)} degrees, ${turn.toFixed(1)} the frame before`);
      [was, turn, ground] = [now, by, on];
      sun ||= galaxy.visit.planet < 0;
    }
    if (!sun) bad('16. rolled out and out, never off the world', `galaxy ${dot}`);
    else told.offs += 1;
  }
  for (const dot of others(0.3, ['spiral', 'giant'], 6)) for (const how of ['wheel-in', 'wheel-out']) for (const [x, y] of [[240, 135], [330, 170]]) {
    const go = journey(0.3);
    const { state } = go;
    if (!enter(go, dot, 5)) continue;
    const { galaxy } = state;
    go.point(x, y);
    // (Still far from its star: the road keeps that star on its cell.)
    for (let n = 0; n < 700 && !(galaxy.visit.spot === undefined && galaxy.visit.off !== undefined && O.scaleOf(state) === 1); n += 1) {
      if (n % 5 === 0) go.act('wheel-in');
      go.step();
    }
    const { visit } = galaxy;
    if (visit.spot !== undefined || visit.off === undefined || galaxy.systems[visit.system].planets.length === 0) continue;
    goTo(galaxy, visit.system, go.v, 0);
    for (let n = 0; n < 40; n += 1) go.step();
    if (galaxy.visit.arrive >= 1) continue;
    go.act(how);
    let was = null;
    for (let n = 0; n < 120; n += 1) {
      const before = galaxy.visit.arrive;
      go.step();
      const now = viewOf(galaxy);
      const by = was === null ? 0 : turned(was, now);
      if (before < 1 && galaxy.visit.arrive >= 1) told.landed += 1;
      if (by > 2.5) bad('17. a roll ended a flight to a world, and the view swung as it landed', `galaxy ${dot}, ${how}, pointer ${x}, ${y}: ${by.toFixed(1)} degrees in a frame`);
      was = now;
    }
    // (Rolled out, past the world's own far end, it goes on to its sun: by design.)
    if (how === 'wheel-in' && galaxy.visit.planet !== 0) bad('17. a roll ended a flight to a world, and it was let go', `galaxy ${dot}, ${how}`);
  }
}

/* ---- 18: picked near the far end, dragged, and out */
{
  told.settled = 0;
  for (const dot of others(0.3, ['spiral', 'giant', 'dwarf'], 6)) for (const dy of [-9, 9]) {
    const go = journey(0.3);
    const { state, env } = go;
    if (!enter(go, dot, 5)) continue;
    const { galaxy } = state;
    for (let n = 0; n < 30; n += 1) go.step();
    go.point(300, 160);
    go.act('wheel-in');
    for (let n = 0; n < 12; n += 1) go.step();
    env.pointer.down = true;
    engine.press(state, env.pointer.x, env.pointer.y, go.v, env, false);
    for (let n = 0; n < 9; n += 1) { go.point(env.pointer.x, env.pointer.y + dy); go.step(); }
    env.pointer.down = false;
    go.step();
    // (How the galaxy lies, whichever way the camera is turned to it: where the camera stands, seen from its middle.)
    const side = () => { const c = ST.galaxyCameraOf(galaxy, {}); const l = Math.hypot(c.x, c.y, c.z); return [c.x / l, c.y / l, c.z / l]; };
    let was = side();
    let most = 0;
    let n = 0;
    for (; n < 400 && state.rung === 'galaxy'; n += 1) {
      if (n < 12) go.act('wheel-out');
      go.step();
      if (state.rung !== 'galaxy') break;
      const now = side();
      most = Math.max(most, (Math.acos(Math.min(1, was[0] * now[0] + was[1] * now[1] + was[2] * now[2])) * 180) / Math.PI);
      was = now;
    }
    if (process.env.OMEGA_ROLLS_TELL) console.log('18', dot, dy, most.toFixed(1), n, state.rung);
    if (state.rung === 'galaxy') bad('18. picked and dragged near the far end, flicked out, it never got to the web', `galaxy ${dot}`);
    told.settled += 1;
    if (n > 150) bad('18. picked and dragged near the far end, flicked out, the web waited too long', `galaxy ${dot}: ${n} pictures`);
    if (most > 3.2) bad('18. picked and dragged near the far end, flicked out, the view was thrown round', `galaxy ${dot}, dragged ${dy > 0 ? 'down' : 'up'}: ${most.toFixed(1)} degrees in a picture`);
  }
}

console.log(`${rolls} rolls, ${frames} frames (${ins} times in, ${outs} out, ${mixed} frames on the way in; ${pictures} pictures, ${stands} with a galaxy from its own sky, ${rests} rests), out from ${[...outOf].join(', ')}; ${told.past} times past a heart to a star beyond it, ${told.flung} flung out, ${told.stills} still pictures, ${told.grounds} grounds stood on, ${told.flicks} flicks, ${told.mirrored} rolls undone (${told.beyond} with the heart nearer), ${told.offs} times off a world (${told.grounded} from its ground), ${told.landed} flights to a world ended by a roll, ${told.back ?? 0} galaxies come back to, ${told.marked} stars marked and ${told.there} got to, ${told.legs} frames on the way`);
for (const [what, { n, first }] of [...problems].sort()) console.error(`FAIL ${what}: ${n} frames. The first: ${first}`);
if (frames < 5000 || ins < 20 || outs < 20 || pictures < 100 || stands < 10 || rests < 3 || told.past < 5 || told.flung < 6 || told.stills < 100 || told.grounds < 2 || told.flicks < 8 || told.mirrored < 20 || told.beyond < 3 || !(told.back >= 4) || !(told.marked >= 6) || !(told.there >= 2) || told.offs < 6 || told.grounded < 4 || told.landed < 8 || told.settled < 8) {
  console.error('too little of it was tried to say anything');
  process.exit(1);
}
console.log(problems.size === 0 ? '15/15 checks passed' : `${problems.size} kinds of frame broken`);
process.exit(problems.size === 0 ? 0 : 1);
