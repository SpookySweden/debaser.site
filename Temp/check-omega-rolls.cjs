/**
 * CYCLICAL OMEGA rolled the way a person rolls (Luke, 2026-12-11: "the zoom into a galaxy function and zooming out are both
 * really buggy rn, the universe overlay glitches and appears at times it should not and sometimes both are visible at once").
 * Thousands of rolls at random (fast flicks, stops, turning back half way, the pointer moving, drags, keys, ESC, clicks, the
 * window resized, the tab left), every frame looked at. No frame may break one of these:
 *   1. one number says how far in you are (0 the web, 1 the galaxy), and it never jumps;
 *   2. the web and the galaxy are in one picture only in the hand-over, and only with the web drawn all the way in and the
 *      galaxy all the way out, never over a system, a planet or open flight;
 *   3. a roll the other way in the hand-over turns it round at once;
 *   4. the picture is what the number says: the web's alone at 0, the galaxy's alone at 1, each cell one or the other between;
 *   5. the web never jumps under you in the hand-over: your dot moves across the screen a step at a time;
 *   6. rolling out always gets you out to the web, and rolling in at a galaxy always gets you into it, from wherever you were;
 *   7. a notch of a mouse's wheel is one roll, and a trackpad's many small pushes are a roll each time they add up to one.
 *
 *   npx tsc app/lib/backdrops/cyclical/dive.ts app/lib/backdrops/cyclical/def.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/knobs.ts app/lib/backdrops/wheel.ts app/lib/backdrops/engine.ts --outDir Temp/omega-rolls-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 *
 *   OMEGA_ROLLS_SEEDS=12 for a longer run by hand.
 */
const path = require('node:path');

const OUT = path.join(process.env.OMEGA_ROLLS_OUT || path.join(__dirname, 'omega-rolls-out'), 'backdrops');
const O = require(path.join(OUT, 'cyclical/dive.js'));
const S = require(path.join(OUT, 'cyclical/sim.js'));
const C = require(path.join(OUT, 'cyclical/cycle.js'));
const K = require(path.join(OUT, 'knobs.js'));
const ST = require(path.join(OUT, 'starfieldplus/sim.js'));
const { CYCLICAL_DEF } = require(path.join(OUT, 'cyclical/def.js'));
S.AUTO.on = false;

const SEEDS = Number(process.env.OMEGA_ROLLS_SEEDS || 6);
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
const depth = O.depthOf ?? O.galaxyShare;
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
let pictures = 0;
let turned = 0;
const outOf = new Set();

for (let seed = 1; seed <= SEEDS; seed += 1) {
  const rand = rng(seed * 7919);
  let t = C.CYCLE_EPOCH + 24 * 3_600_000 + Math.round((0.15 + 0.6 * rand()) * 3_600_000);
  S.CYCLICAL_CLOCK.now = () => t;
  const v = K.parseValues(CYCLICAL_DEF, { twinkle: 0, crowd: 0 });
  const env = { w: 240, h: 135, pointer: { x: 120, y: 67, down: false }, solids: [{ x0: 150, y0: 10, x1: 235, y1: 120 }], random: rand, ground: 0 };
  const state = engine.init(env, v);
  const story = [];
  let was = null;
  let wanted = 0;
  const fail = (what) => {
    const f = problems.get(what) ?? { n: 0, first: '' };
    f.n += 1;
    if (f.first === '') f.first = `seed ${seed}, after ${story.slice(-7).join(', ')} (rung ${state.rung}, ${depth(state).toFixed(3)} in, web zoom ${state.cosmos.root.cam.z.toFixed(1)}${state.galaxy?.visit ? `, galaxy zoom ${state.galaxy.visit.shown.toFixed(1)}` : ''})`;
    problems.set(what, f);
  };
  const look = () => {
    frames += 1;
    const d = depth(state);
    const share = O.galaxyShare(state);
    const g = state.galaxy;
    const cam = state.cosmos.root.cam;
    if (was !== null) {
      if (Math.abs(d - was.d) > 2 / O.DIVE.steps + 1e-9) fail('1. how far in you are jumped');
      if (wanted !== 0 && (wanted > 0 ? d < was.d : d > was.d)) fail('3. a roll the other way did not turn it round');
    }
    if (wanted !== 0) turned += 1;
    wanted = 0;
    const handing = state.rung === 'in' || state.rung === 'out';
    if (share > 0 && share < 1) {
      mixed += 1;
      if (!handing) fail('2. both in one picture with no hand-over');
      if (cam.z < S.ZOOM.most * 0.97) fail('2. both in one picture, the web not yet rolled in');
      const visit = g?.visit ?? null;
      if (visit === null || visit.planet >= 0) fail('2. the web over open flight or a planet');
      else if (visit.arrive < 1 || visit.shown < ST.zoomMost(g, visit, O.galaxyValues(state, v)) * 0.88) fail('2. the web over a galaxy not yet drawn far out');
    }
    // The dot's place on the screen, hand-over frame to frame.
    let at = null;
    if (handing && S.dotAt !== undefined && state.cosmos.rails.matterIn[state.dot] !== 1) at = S.dotAt(state.cosmos, state.dot, env);
    if (at !== null && was !== null && was.at !== null && was.w === env.w && Math.hypot(at.x - was.at.x, at.y - was.at.y) > 0.11 * env.w) fail('5. the web jumped under you');
    was = { d, at, w: env.w };
    // Its picture, now and then (and more often in the hand-over).
    if (frames % (handing ? 9 : 61) === 0 && !(g !== null && g.sb.grab !== null)) {
      pictures += 1;
      const [seen, web, galaxy] = [0, 1, 2].map(() => new Uint32Array(env.w * env.h));
      drawn.web = drawn.galaxy = 0;
      engine.render(state, v, seen, palette, env);
      // Which of the two it drew, counted as it drew them (the galaxy's drawing keeps a little of what it drew last, so a
      // second drawing to compare with is not always the same).
      if (share === 1 && drawn.web > 0) fail('4. in the galaxy, the web is drawn too');
      if (share === 0 && drawn.galaxy > 0) fail('4. on the web, a galaxy is drawn too');
      if (share === 1) return;
      // (The third frame of a dive shows the second's again: it is the web's, a frame old.)
      if (state.rung === 'in' && state.fade === 3) return;
      S.cyclicalEngine.render(state.cosmos, v, web, palette, env);
      if (share > 0) ST.starfieldplusEngine.render(g, O.galaxyValues(state, v), galaxy, palette, env);
      let [notWeb, neither] = [0, 0];
      for (let i = 0; i < seen.length; i += 1) {
        if (seen[i] !== web[i]) notWeb += 1;
        if (seen[i] !== web[i] && seen[i] !== galaxy[i]) neither += 1;
      }
      if (share === 0 && notWeb > 0) fail("4. in the web, the picture is not the web's alone");
      // (STARFIELDPLUS's drawing keeps a little of what it drew, a shooting star's trail: drawn a second time a cell may differ.)
      if (share > 0 && share < 1 && neither > 8) fail('4. a cell that is neither');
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
    const going = state.rung;
    engine.action(state, how, v, env);
    const way = how === 'wheel-in' || how === 'zoom-in' ? 1 : -1;
    if ((going === 'in' && way < 0) || (going === 'out' && way > 0)) wanted = way;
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
      for (let k = 0; k < n; k += 1) if (sx[k] > 8 && sx[k] < env.w - 8 && sy[k] > 8 && sy[k] < env.h - 8) spot.push(k);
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

console.log(`${rolls} rolls, ${frames} frames (${mixed} in the hand-over, ${turned} of them turned back; ${pictures} pictures), out from ${[...outOf].join(', ')}`);
for (const [what, { n, first }] of [...problems].sort()) console.error(`FAIL ${what}: ${n} frames. The first: ${first}`);
if (frames < 5000 || mixed < 200 || pictures < 100 || turned < 10) {
  console.error('too little of it was tried to say anything');
  process.exit(1);
}
console.log(problems.size === 0 ? '7/7 checks passed' : `${problems.size} kinds of frame broken`);
process.exit(problems.size === 0 ? 0 : 1);
