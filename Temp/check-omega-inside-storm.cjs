/**
 * INSIDE A STORM (Luke, 2026-12-23: dark and close, the light going greenish grey, cloud racing past, lightning lighting it from inside;
 * `app/lib/backdrops/starfieldplus/inside.ts`, docs/lanes/storm-inside/), on the engine the page and its thread run, at places with a storm.
 *
 * Held:
 *   1. its switch: off as shipped, and off nothing of it runs;
 *   2. the light: darker by day than the same view without it, never near black, the blue going out of a water world's; a giant's keeps its own colour;
 *   3. closeness: less is left of what is behind the farther it is; the stronger the storm, the less; out of the storm, nothing changes. Riding switches
 *      nothing: let go, the very same picture;
 *   4. the eye: over it the sky is clear, round it the wall stands, nothing falls in it, and the wind's decks stand open;
 *   5. lightning: never two within GAP real seconds, whatever TIME; no picture of a flash brighter than the clear day there (or a mean of 120 of 255); none with motion reduced;
 *      the thunder heard is the flash seen;
 *   6. from orbit: by day not a cell changes; on the night side a flash shows;
 *   7. steady: rain and flashes aside, at most SPARE more of the picture changes from one to the next than today, and never all at once;
 *   8. paused, it stands; what falls is the world's own;
 *   9. the work a picture (STORM FAST, docs/lanes/storm-fast/): counted, not timed, so it holds on any machine: how much of the grid is worked out, how often the cloud's
 *      noise is read; the sky far behind left out while none of it is seen, with no cell changed for it, and back at once; a clear sky only glanced over.
 *
 *   npx tsc app/lib/backdrops/cyclical/dive.ts app/lib/backdrops/cyclical/def.ts app/lib/backdrops/engine.ts app/lib/backdrops/knobs.ts --outDir Temp/omega-inside-storm-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 *
 * Each claim seen red: `node Temp/storm-inside/prove.cjs`. Alone: `node Temp/check-omega-inside-storm.cjs [out]`.
 */
const fs = require('node:fs');
const path = require('node:path');
const { loadOf, sceneAt, sky } = require('./weather/place.cjs');

// (In parts, side by side: each is its own process and its own sky, none waits for another.)
const PARTS = ['law:0', 'law:1', 'eye', 'flash:0', 'flash:1', 'flash:2', 'glow', 'orbit', 'steady:0', 'steady:1', 'steady:2', 'paused', 'work:0', 'work:1'];
const part = process.argv[3] ?? null;
if (part === null) {
  const { spawn } = require('node:child_process');
  const todo = [...PARTS];
  const all = { passed: 0, faults: [] };
  const next = async () => {
    for (let one = todo.shift(); one !== undefined; one = todo.shift()) await new Promise((done) => {
      const child = spawn(process.execPath, [__filename, process.argv[2] ?? path.join(__dirname, 'omega-inside-storm-out'), one], { stdio: ['ignore', 'pipe', 'pipe'] });
      let said = '';
      for (const from of [child.stdout, child.stderr]) from.on('data', (d) => (said += d));
      child.on('close', () => {
        const line = said.split('\n').find((l) => l.startsWith('PART '));
        if (line === undefined) all.faults.push(`${one} fell over: ${said.slice(0, 600)}`);
        else {
          const got = JSON.parse(line.slice(5));
          all.passed += got.passed;
          all.faults.push(...got.faults);
          if (process.env.TELL) console.log(got.said.join('\n'));
        }
        done();
      });
    });
  };
  Promise.all(Array.from({ length: Math.min(4, require('node:os').cpus().length) }, next)).then(() => {
    if (all.faults.length > 0) {
      console.error(`${all.faults.length} of ${all.passed + all.faults.length} failed:\n- ${all.faults.join('\n- ')}`);
      process.exit(1);
    }
    console.log(`ok: ${all.passed} assertions (inside a storm: the light, the closeness, the eye, the lightning, from orbit, steady, paused, the work a picture)`);
  });
  return;
}
const [doing, which] = part.split(':');

const given = path.resolve(process.argv[2] ?? path.join(__dirname, 'omega-inside-storm-out'));
const OUT = fs.existsSync(path.join(given, 'backdrops')) ? path.join(given, 'backdrops') : given;
const E = require(path.join(OUT, 'engine.js'));
const IN = require(path.join(OUT, 'starfieldplus/inside.js'));
const B = require(path.join(OUT, 'cyclical/sandbox.js'));
const { INSIDE } = IN;
const { engine, values, env } = sky(OUT);
const css = fs.readFileSync(path.join(__dirname, '../app/theme/tokens.css'), 'utf8');
const palette = {};
for (const m of css.matchAll(/--dye-([a-z-]+): *(#[0-9a-f]+)/gi)) palette[m[1]] ??= E.pixelFromHex(m[2]);
const [W, H] = [env.w, env.h];
/** The share more of the picture that may change from one to the next than today, and the most in any one picture. */
const SPARE = 0.05;
const AT_ONCE = 0.2;
/** The most a stormy picture may work out: shares of the grid's places looked along and worked out whole, and reads of the cloud's noise a place. As it was before STORM FAST: 1, 1 and over 9. */
const LOOKS = 0.45;
const WHOLE = 0.8;
const NOISES = 3.5;
/** Shared among pictures: how much of the grid is worked at a picture; and how many places' shadows are looked for in any one. */
const MADE = 0.55;
const SHADOWS = 0.16;

let passed = 0;
const faults = [];
const said = [];
const ok = (condition, message) => { said.push(`${condition ? 'ok ' : 'BAD'} ${message}`); if (condition) passed += 1; else faults.push(message); };
ok(INSIDE.on === true, 'it ships switched on (Luke, 2026-12-23)');

/** Every look through a storm, as `draw-bodies.ts` asks for it. */
let last = null;
let looks = 0;
const drawInside = IN.drawInside;
IN.drawInside = (...args) => { last = args; looks += 1; return drawInside(...args); };

const lum = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
const meanOf = (p, of = lum) => { let sum = 0; for (let i = 0; i < p.length; i += 1) sum += of(p[i]); return sum / p.length; };
const changed = (a, b, by = 0) => { let n = 0; for (let i = 0; i < a.length; i += 1) if (a[i] !== b[i] && (by === 0 || Math.abs((a[i] & 255) - (b[i] & 255)) > by || Math.abs(((a[i] >>> 8) & 255) - ((b[i] >>> 8) & 255)) > by || Math.abs(((a[i] >>> 16) & 255) - ((b[i] >>> 16) & 255)) > by)) n += 1; return n / a.length; };
const draw = (s, v = values, e = env) => { const p = new Uint32Array(W * H); engine.render(s, v, p, palette, e); return p; };
const run = (s, n, v = values, each = () => {}) => { for (let k = 0; k < n; k += 1) { engine.step(s, v, env); each(k); } };
/** A ride: at a place, `wait` steps in, `ride` steps down into the storm. */
const riding = ({ place, wait, ride }) => {
  const s = engine.init(env, values);
  engine.action(s, loadOf(sceneAt(...place)), values, env);
  run(s, wait);
  const storm = s.galaxy.storms.list.filter((o) => !o.over && o.light >= 1).sort((a, b) => b.top - a.top)[0];
  if (storm === undefined) throw new Error(`no storm at ${place}`);
  engine.action(s, `storm:${storm.name}`, values, env);
  run(s, ride);
  for (let n = 0; n < 40; n += 1) { run(s, 1); draw(s); }
  return s;
};
/** The same moment looked through again, straight: a plain picture of `ink` behind, the storm as `change` leaves it. */
const through = (args, ink, change = null, spread = null) => {
  const [storms, grid, , w, h, view] = args;
  const p = new Uint32Array(w * h);
  for (let i = 0; i < p.length; i += 1) p[i] = typeof ink === 'function' ? ink(i % w, (i / w) | 0) : ink;
  const mine = { ...storms, list: storms.list.map((o) => ({ ...o, ...(change === null ? {} : change(o)) })), inside: { ...structuredClone(storms.inside), shown: new Map() } };
  drawInside(mine, grid, p, w, h, { ...view, ...spread });
  return p;
};
/** How much of what is behind is left, by row: a white and a black picture told apart. */
const leftOf = (args, change = null, spread = null) => {
  const [white, black] = [through(args, 0xffffffff, change, spread), through(args, 0xff000000, change, spread)];
  return (x0, x1, y0, y1) => { let [sum, n] = [0, 0]; for (let y = y0; y < y1; y += 1) for (let x = x0; x < x1; x += 1) { sum += lum(white[y * W + x]) - lum(black[y * W + x]); n += 1; } return sum / n / 255; };
};

/** How many cells are read off places on the grid this look did not fill: found by spoiling the grid first (`IN.spoil`). */
const stale = (args, change) => {
  const clean = through(args, 0xff8090a0, change);
  IN.spoil();
  return Math.round(changed(clean, through(args, 0xff8090a0, change)) * W * H);
};
const ROUGH = { place: [3, 2, 0], wait: 600, ride: 660 };
const EYE = { place: [23, 1, 4], wait: 880, ride: 700 };
const GIANT = { place: [10, 0, 2], wait: 600, ride: 660 };

/* ------------------------------------------------------------------ 1, 2, 3 */
for (const [word, where] of doing === 'law' ? [[['a water world', ROUGH], ['a giant', GIANT]][which]] : []) {
  INSIDE.on = false;
  looks = 0;
  const s = riding(where);
  const plain = draw(s);
  ok(looks === 0 && s.galaxy.storms.inside.count === 0, `${word}: off, nothing of it runs (${looks} looks)`);
  INSIDE.on = true;
  Object.assign(INSIDE, { falls: false, flashes: false });
  const dark = draw(s);
  const [was, now] = [meanOf(plain), meanOf(dark)];
  ok(now < was * 0.85 && now > was * 0.25, `${word}: by day the light goes, never to black (${was.toFixed(0)} to ${now.toFixed(0)})`);
  if (where === ROUGH) {
    const blue = (c) => ((c >>> 16) & 255) - ((c >>> 8) & 255);
    ok(meanOf(dark, blue) < meanOf(plain, blue) * 0.5, `${word}: the blue goes out of it (${meanOf(plain, blue).toFixed(0)} to ${meanOf(dark, blue).toFixed(0)} more blue than green)`);
  } else {
    const [r, g, b] = [0, 8, 16].map((n) => meanOf(dark, (c) => (c >>> n) & 255));
    const own = [0, 8, 16].map((n) => (last[5].colour >>> n) & 255);
    ok([r, g, b].indexOf(Math.max(r, g, b)) === own.indexOf(Math.max(...own)), `${word}: its storm keeps the giant's own colour (${[r, g, b].map((v) => v.toFixed(0))} of ${own})`);
  }
  // Riding switches nothing.
  const { ride } = s.galaxy.storms;
  const ridden = last;
  const a = through(ridden, 0xffc08040);
  // (With the sky far behind drawn in both. STORM FAST leaves it out of most pictures, and a few faint stars that shine through the cloud go with it: that is no
  // work of the ride's, and the WORK part below holds how little of it may be told. It was in the first picture here and not in the second: all of the 0.091% this claim
  // was let off, and of the 0.109% once THE HOLE IS FAR stood more faint stars behind that storm. Drawn in both, not a cell may differ.)
  const { far } = s.galaxy.storms.inside;
  const withSky = () => { Object.assign(far, { shut: 0, wait: 99, at: s.galaxy.clock }); const p = draw(s); if (!far.drawn) throw new Error('the sky far behind was left out'); return p; };
  withSky(); // (The cloud's net is laid anew over the first pictures of a standstill.)
  withSky();
  const riding_ = withSky();
  s.galaxy.storms.ride = null;
  const free = withSky();
  // (The water world's own ground goes on being made from picture to picture: there the storm alone is compared.)
  ok(changed(a, through(ridden, 0xffc08040)) === 0 && (where === ROUGH || changed(riding_, free) === 0), `${word}: let go of, the very same storm (${changed(riding_, free) * W * H} cells differ)`);
  s.galaxy.storms.ride = ride;
  const args = last;
  // (As if it had no eye, and it alone: the law of its depth.)
  const one = (top) => (o) => (o.name === ride.storm.name ? { top, light: 1 } : { light: 0 });
  const bare = leftOf(args, () => ({ light: 0 }))(0, W, 0, H);
  ok(bare === 1, `${word}: with no storm, nothing is dimmed or hidden (${bare})`);
  const tops = where === ROUGH ? [0.12, 0.18, 0.26] : [0.18, 0.3, 0.5];
  const lefts = tops.map((top) => leftOf(args, one(top))(0, W, 0, H));
  ok(lefts[0] > lefts[1] + 0.03 && lefts[1] > lefts[2] + 0.03, `${word}: the stronger the storm, the less is seen through it (${lefts.map((v) => v.toFixed(2))})`);
  const see = leftOf(args, one(tops[2]));
  const line = Math.round(H * 0.45);
  const [near, middle] = [see(200, 400, H - 24, H), see(200, 400, line, line + 24)];
  ok(near > middle * 1.5 && near > 0.09, `${word}: the far land goes first (${near.toFixed(2)} of the nearest left, ${middle.toFixed(2)} of the farther)`);
  // The great shapes stay: the light of the ground right under you is never put out.
  const white = through(args, 0xffffffff, one(tops[2]));
  let least = 255;
  for (let i = W * (H - 20); i < W * H; i += 1) least = Math.min(least, lum(white[i]));
  ok(least > 24, `${word}: in the very worst of storms the ground is never black by day (${least.toFixed(0)} of 255 at the least)`);
  // Every cell reads only what this picture worked out: the same whatever was looked at before it.
  const old = stale(args, one(tops[2]));
  ok(old === 0, `${word}: no cell is read off an earlier picture (${old} are)`);
  // Far off the storm, untouched.
  const off = leftOf(args, (o) => (o.name === ride.storm.name ? { x: -o.x, y: -o.y, z: -o.z, light: 1 } : { light: 0 }))(0, W, 0, H);
  ok(off === 1, `${word}: on the other side of the world from it, not a cell changes (${off})`);
}

/* ------------------------------------------------------------------ 4. the eye */
if (doing === 'eye') {
  Object.assign(INSIDE, { on: true, falls: true, flashes: false });
  const s = riding(EYE);
  draw(s);
  const { ride } = s.galaxy.storms;
  const args = last;
  const at = (top) => (o) => (o.name === ride.storm.name ? { top, light: 1 } : { light: 0 });
  const [open, shut] = [leftOf(args, at(0.5)), leftOf(args, at(0.26))];
  const line = Math.round(H * 0.34);
  ok(open(150, 450, H - 60, H) > 0.85 && shut(150, 450, H - 60, H) < 0.6, `the eye: the air under you is clear (${open(150, 450, H - 60, H).toFixed(2)} left; with no eye ${shut(150, 450, H - 60, H).toFixed(2)})`);
  ok(open(150, 450, 0, 12) > 0.6, `the eye: the sky over it is open (${open(150, 450, 0, 12).toFixed(2)})`);
  ok(open(0, W, line - 40, line - 24) < 0.35, `the eye: a wall of cloud stands round it (${open(0, W, line - 40, line - 24).toFixed(2)} left through it)`);
  const falling = (top) => { INSIDE.falls = true; const a = through(args, 0xff406080, at(top)); INSIDE.falls = false; const b = through(args, 0xff406080, at(top)); INSIDE.falls = true; return changed(a, b); };
  ok(falling(0.5) === 0 && falling(0.26) > 0.0005 && falling(0.26) < 0.02, `the eye: nothing falls in it, and outside it a few clear strokes (${(falling(0.26) * 100).toFixed(2)}% of the cells)`);
}

/* ------------------------------------------------------------------ 5. lightning */
for (const [word, where, time] of doing === 'flash' ? [[['TIME 1', GIANT, 1], ['TIME 3', GIANT, 3], ['TIME 1, on a water world', ROUGH, 1]][which]] : []) {
  Object.assign(INSIDE, { on: true, falls: false, flashes: true });
  const v = { ...values, time };
  INSIDE.on = false;
  let clear = 0;
  const fair = riding(where);
  for (let n = 0; n < 15; n += 1) { run(fair, 100, v); clear = Math.max(clear, meanOf(draw(fair, v))); }
  INSIDE.on = true;
  const s = riding(where);
  const struck = [];
  let count = s.galaxy.storms.inside.count;
  let [worst, heardWrong] = [0, 0];
  for (let n = 0; n < 1500; n += 1) {
    engine.step(s, v, env);
    if (n % 2) continue;
    const { hear } = s.galaxy;
    const was = hear.flashes;
    const p = draw(s, v);
    const { inside } = s.galaxy.storms;
    if (inside.count !== count) {
      struck.push(n / 60);
      count = inside.count;
      if (hear.flashes - was !== (IN.FELT.lit > 0 ? 1 : 0)) heardWrong += 1;
      worst = Math.max(worst, meanOf(p));
    } else if (hear.flashes !== was) heardWrong += 1;
  }
  const gaps = struck.slice(1).map((t, n) => t - struck[n]);
  ok(struck.length >= 2 && Math.min(...gaps) >= 2.5, `lightning, ${word}: at most a few in ten seconds (${struck.length} in 25 s, the nearest two ${Math.min(...gaps).toFixed(1)} s apart)`);
  ok(worst <= Math.max(clear, 120), `lightning, ${word}: no flash brighter than the clear day there, or than a page's mean of 120 over a dark sea (${worst.toFixed(0)} against ${clear.toFixed(0)})`);
  if (values.skysound !== undefined) ok(heardWrong === 0, `lightning, ${word}: thunder for each flash seen, and no other (${heardWrong} wrong)`);
}
if (doing === 'glow') {
  Object.assign(INSIDE, { on: true, falls: false, flashes: true });
  const s = riding(GIANT);
  ok(s.galaxy.storms.tags.some((tag) => tag.riding), 'the name of the storm you ride is still written');
  {
    // The rings lie over the cloud, not under it: what is left of their dots at the end of the picture.
    draw(s);
    const { marked, picture } = s.galaxy.storms;
    let [there, all] = [0, 0];
    for (const list of marked.values()) for (let n = 0; n < list.length; n += 2) { all += 1; if (picture[list[n]] === list[n + 1]) there += 1; }
    ok(all > 0 && there > all * 0.8, `the storms' rings are drawn over their cloud (${there} of ${all} dots)`);
  }
  const still = { ...env, still: true };
  const { inside } = s.galaxy.storms;
  const count = inside.count;
  let [low, high, jump, was] = [Infinity, 0, 0, null];
  for (let n = 0; n < 480; n += 4) {
    run(s, 4);
    draw(s, values, still);
    const p = through(last, 0xff406080);
    const m = meanOf(p);
    if (was !== null) jump = Math.max(jump, Math.abs(m - was));
    [low, high, was] = [Math.min(low, m), Math.max(high, m), m];
  }
  ok(inside.count === count && high > low && jump < 3, `motion reduced: no flash, a slow glow (light ${low.toFixed(1)} to ${high.toFixed(1)}, never more than ${jump.toFixed(2)} at once)`);
}

/* ------------------------------------------------------------------ 6. from orbit */
if (doing === 'orbit') {
  Object.assign(INSIDE, { on: true, falls: true, flashes: true });
  let s;
  const orbit = [false, false, true].map((on) => {
    Object.assign(INSIDE, { on, flashes: false });
    s = engine.init(env, values);
    engine.action(s, loadOf(sceneAt(1, 0, 1)), values, env);
    run(s, 600);
    looks = 0;
    return draw(s);
  });
  // (Two runs of today's own differ by a few cells of dust and stars: `env.random` is fixed, the clock of the machine is not.)
  const by = [changed(orbit[0], orbit[1]), changed(orbit[1], orbit[2])];
  ok(looks === 1 && by[1] <= by[0] + 0.0002, `from orbit, flashes aside, not a cell more changes than between two runs of today's (${by.map((v) => (v * 100).toFixed(3))}%)`);
  INSIDE.flashes = true;
  // A flash put where its storm is, by day and by night (the storm's own sun turned round it).
  INSIDE.on = true;
  run(s, 1);
  draw(s);
  const [storms, grid, , w, h, view] = last;
  const lit = (sign) => {
    let most = 0;
    for (let turn = 0; turn < 24; turn += 1) {
      const p = new Uint32Array(w * h).fill(0xff202020);
      const mine = { ...storms, list: [], inside: structuredClone(storms.inside) };
      const slot = 1000;
      const start = (slot + 0.5 * require(path.join(OUT, 'starfieldplus/sky.js')).hash(storms.key, slot, 61)) * IN.SLOT;
      const f = view.frame;
      // (On the face toward the camera, a little aside.)
      const [ax, az] = [Math.cos(turn), Math.sin(turn)];
      const at = [0, 1, 2].map((n) => -f[n * 3 + 2] * 0.94 + f[n * 3] * ax * 0.24 + f[n * 3 + 1] * az * 0.24);
      Object.assign(mine.inside, { age: 0, real: view.real });
      Object.assign(mine.inside.flash, { slot, x: at[0], y: at[1], z: at[2], bolt: false, power: 1 });
      drawInside(mine, grid, p, w, h, { ...view, lx: 0, ly: 0, lz: sign, clock: start + 0.01 });
      most = Math.max(most, p.reduce((n, c) => n + (c !== 0xff202020 ? 1 : 0), 0));
    }
    return most;
  };
  ok(lit(-1) === 0, `from orbit, a flash is not seen by day (${lit(-1)} cells)`);
  ok(lit(1) > 3, `from orbit, on the night side it is (${lit(1)} cells)`);
}

/* ------------------------------------------------------------------ 7, 8. steady; paused */
for (const [word, where] of doing === 'steady' ? [[['a water world', ROUGH], ['in an eye', EYE], ['a giant', GIANT]][which]] : []) {
  const share = [];
  for (const on of [false, true]) {
    Object.assign(INSIDE, { on, falls: false, flashes: false });
    const s = riding(where);
    // (Drawn on for a while: its ground, not looked at on the way down, is still being made.)
    for (let n = 0; n < 80; n += 1) { run(s, 1); draw(s); }
    let [was, sum, most] = [draw(s), 0, 0];
    for (let n = 0; n < 120; n += 1) {
      run(s, 1);
      const p = draw(s);
      const c = changed(was, p, 12);
      sum += c / 120;
      most = Math.max(most, c);
      was = p;
    }
    share.push([sum, most]);
  }
  // The weather goes in steps, and a storm hops at each: its cloud glides there.
  const [storms, grid, , w, h, view] = last;
  const one = { ...storms, list: storms.list.map((o) => ({ ...o })), inside: { ...structuredClone(storms.inside), shown: new Map() } };
  const look = (clock) => { const p = new Uint32Array(w * h).fill(0xffffffff); drawInside(one, grid, p, w, h, { ...view, clock }); return p; };
  const before = look(view.clock);
  // (Shoved a good way along the ground, whatever its latitude.)
  for (const o of one.list) {
    const l = Math.hypot(o.x + 0.012, o.y - 0.012 * Math.sign(o.y || 1), o.z + 0.012);
    [o.x, o.y, o.z] = [(o.x + 0.012) / l, (o.y - 0.012 * Math.sign(o.y || 1)) / l, (o.z + 0.012) / l];
  }
  const hop = changed(before, look(view.clock + 1 / 60), 12);
  ok(hop < 0.12, `${word}: a storm that hops with the weather's step glides on the picture (${(hop * 100).toFixed(1)}% at once)`);
  ok(share[1][0] <= share[0][0] + SPARE && share[1][1] <= share[0][1] + AT_ONCE, `${word}: steady, ${(share[1][0] * 100).toFixed(1)}% of it changes a picture (today ${(share[0][0] * 100).toFixed(1)}%; the most ${(share[1][1] * 100).toFixed(1)}% and ${(share[0][1] * 100).toFixed(1)}%)`);
}
/* ------------------------------------------------------------------ 9. the work */
for (const [word, where] of doing === 'work' ? [[['a water world', ROUGH], ['a giant', GIANT]][which]] : []) {
  Object.assign(INSIDE, { on: true, falls: true, flashes: false });
  const s = riding(where);
  const places = (Math.ceil(W / 4) + 1) * (Math.ceil(H / 4) + 1);
  const { WORK } = IN;
  const { far } = s.galaxy.storms.inside;
  const count = (n) => {
    for (const key of Object.keys(WORK)) WORK[key] = 0;
    let [shut, all, most] = [0, 0, 0];
    for (let k = 0; k < n; k += 1) { const was = WORK.looks + WORK.whole; run(s, 1); draw(s); if (!far.drawn) shut += 1; all = WORK.looks + WORK.whole - was; most = Math.max(most, all); }
    return { most, ...Object.fromEntries(Object.entries(WORK).map(([key, v]) => [key, v / n])), shut: shut / n };
  };
  IN.SHARED.most = 1;
  const now = count(120);
  IN.SHARED.most = 4;
  const share = (v) => `${((v / places) * 100).toFixed(0)}%`;
  ok(now.whole > places * 0.1 && now.looks < places * LOOKS && now.whole < places * WHOLE, `${word}, the work: of ${places} places on the grid ${share(now.looks)} are looked along and ${share(now.whole)} worked out whole (at most ${LOOKS * 100}% and ${WHOLE * 100}%)`);
  ok(now.noise < places * NOISES, `${word}, the work: the cloud's noise is read ${(now.noise / places).toFixed(1)} times a place (at most ${NOISES})`);
  ok(now.shut > 0.8, `${word}, the work: the sky far behind, which nobody sees, is left out of ${(now.shut * 100).toFixed(0)}% of the pictures`);
  // A giant under thick cloud is drawn a row in eight there: nothing of that can be told.
  if (where === GIANT) {
    run(s, 1);
    draw(s);
    const V = require(path.join(OUT, 'starfieldplus/veil.js'));
    const squares = V.VEIL.is.mask.reduce((n, v) => n + v, 0);
    // (The very same moment, with the mask and without.)
    const again = (on) => { V.VEIL.any = on; return draw(s); };
    const mask = V.VEIL.is.mask.slice();
    const a = again(true);
    V.VEIL.is.mask.set(mask);
    const b = again(false);
    const apart = a.reduce((n, c, i) => n + Math.abs(lum(c) - lum(b[i])), 0) / a.length;
    ok(squares > 60 && apart < 0.6 && changed(a, b, 12) < 0.004, `${word}, the work: under thick cloud it is drawn a row in eight (${squares} squares of it), and it cannot be told (${apart.toFixed(2)} of 255 between them, ${(changed(a, b, 12) * 100).toFixed(2)}% by more than 12)`);
  }
  // The very same moment with that sky and without.
  const again = (shut) => { Object.assign(far, { shut: shut ? 9 : 0, wait: 99, at: s.galaxy.clock }); return draw(s); };
  const [without, withIt] = [again(true), again(false)];
  ok(changed(without, withIt, 12) < 0.0015, `${word}, the work: without that sky the picture is the same (${(changed(without, withIt, 12) * 100).toFixed(3)}% of it told apart)`);
  Object.assign(far, { shut: 30, at: s.galaxy.clock - 1 });
  ok(IN.farSkyShut(s.galaxy) === false && far.shut === 0, `${word}, the work: it is back in the first picture not looked at through a storm`);
  // The same storm with every place looked at for itself, and as it is: with a flash near and with none.
  const soft = { ...IN.SOFT };
  const apartBy = (flash) => {
    const args = [...last];
    const { inside } = args[0];
    const kept = { ...inside };
    // (A flash in its first moment, over the ground before you.)
    const f = last[5].camera ?? { px: last[5].rays.eye[0], py: last[5].rays.eye[1], pz: last[5].rays.eye[2] };
    const l = Math.hypot(f.px, f.py, f.pz);
    if (flash) Object.assign(inside, { age: 0, real: last[5].real, clock: last[5].clock, flash: { ...inside.flash, x: f.px / l, y: f.py / l, z: f.pz / l, power: 1, bolt: false } });
    INSIDE.flashes = flash;
    const [as, whole] = [1, 0].map((on) => { IN.SOFT.fine = on ? soft.fine : -1; return through(args, 0xff607060); });
    INSIDE.flashes = false;
    IN.SOFT.fine = soft.fine;
    Object.assign(inside, kept);
    return [as.reduce((n, c, i) => n + Math.abs(lum(c) - lum(whole[i])), 0) / as.length, meanOf(as)];
  };
  const [calm, lit] = [apartBy(false), apartBy(true)];
  ok(calm[0] < 0.4 && lit[0] < 0.4 && lit[1] > calm[1] + 1, `${word}, the work: the picture is as if every place were worked out (${calm[0].toFixed(2)} of 255 between them; by lightning ${lit[0].toFixed(2)}, the light ${calm[1].toFixed(0)} to ${lit[1].toFixed(0)})`);
  // Shared out: riding, no one picture makes a net on its own; and the lightning's shadows are ready before it strikes, a part in each picture.
  {
    INSIDE.flashes = true;
    const { inside } = s.galaxy.storms;
    let [most, sum, shadows, kept, strikes] = [0, 0, 0, 0, inside.count];
    for (let n = 0; n < 600; n += 1) {
      for (const key of Object.keys(WORK)) WORK[key] = 0;
      run(s, 1);
      draw(s);
      const made = WORK.looks + WORK.whole;
      most = Math.max(most, made);
      sum += made / 600;
      shadows = Math.max(shadows, WORK.struck);
      if (made < now.most * 0.6) kept += 1 / 600;
    }
    strikes = inside.count - strikes;
    // (And one over the ground before you, about to strike.)
    const c = last[5].camera;
    if (c !== null) {
      const l = Math.hypot(c.px, c.py, c.pz);
      const to = [c.px / l + c.fx * 0.02, c.py / l + c.fy * 0.02, c.pz / l + c.fz * 0.02];
      const m = Math.hypot(...to);
      Object.assign(inside, { age: -0.075, flash: { slot: 1e6, x: to[0] / m, y: to[1] / m, z: to[2] / m, bolt: true, power: 1 } });
      for (let n = 0; n < 12; n += 1) { WORK.struck = 0; run(s, 1); draw(s); shadows = Math.max(shadows, WORK.struck); }
    }
    INSIDE.flashes = false;
    ok(strikes > 0 && sum < places * MADE && kept > (where === GIANT ? 0.6 : 0.4), `${word}, the work: a net of the cloud is shared among pictures (${share(sum)} of the grid worked at a picture, lightning and all, at most ${Math.round(MADE * 100)}%; ${(kept * 100).toFixed(0)}% of the pictures do no more than part of one)`);
    ok(where !== ROUGH || (shadows > 0 && shadows < places * SHADOWS), `${word}, the work: the lightning's shadows on the hills are looked for a part at a time (at most ${share(shadows)} of the places in any picture of ${strikes} strikes)`);
  }
  // On the far side of the world from every storm that is still in the list; the first picture finds none, the next ones only glance.
  const args = last;
  const [storms, grid, , w, h, view] = args;
  const mine = { ...storms, list: storms.list.map((o) => ({ ...o })), inside: { ...structuredClone(storms.inside), shown: new Map() } };
  const glance = () => { WORK.looks = WORK.whole = 0; const p = new Uint32Array(w * h).fill(0xffc08040); drawInside(mine, grid, p, w, h, view); return [WORK.looks, p.every((c) => c === 0xffc08040)]; };
  const { ride } = s.galaxy.storms;
  // (Just over the horizon: near enough to be asked after, too far to be seen.)
  const own = mine.list.find((o) => o.name === ride.storm.name);
  mine.list = [own];
  const start = { x: own.x, z: own.z };
  let found = null;
  // (A giant has no hills, and what is asked after there is what can be seen.)
  for (let turn = 0.05; where === ROUGH && turn < 3 && found === null; turn += 0.004) {
    Object.assign(own, { x: start.x * Math.cos(turn) - start.z * Math.sin(turn), z: start.x * Math.sin(turn) + start.z * Math.cos(turn) });
    mine.inside.shown = new Map();
    mine.inside.none = 0;
    const first = glance();
    if (first[1] && first[0] > 0 && WORK.whole === 0) found = [first, glance(), glance(), glance(), glance()];
  }
  if (where === ROUGH) ok(found !== null && found.slice(1).every(([looks, same]) => same && looks > 0 && looks < places * 0.3), `${word}, the work: with a storm over the horizon the sky is only glanced over (${found?.map(([looks]) => looks)} looks)`);
}
if (doing === 'paused') {
  // At REAL TIME (the air 3,600 times slower) a flash is as short as ever.
  Object.assign(INSIDE, { on: true, falls: false, flashes: true });
  const f = riding(GIANT);
  let at = Date.now();
  const count = f.galaxy.storms.inside.count;
  for (let n = 0; n < 1200 && f.galaxy.storms.inside.count === count; n += 1) { run(f, 1); draw(f); }
  f.cosmos.root.sandbox.clock = B.setPace(B.openSlow(B.SHARED, at, 60), at, 1, 60);
  let lit = 0;
  for (let n = 0; n < 120; n += 1) { run(f, 1, values, () => (at += 1000 / 60)); draw(f); if (IN.FELT.lit > 0) lit += 1; }
  ok(f.galaxy.storms.inside.count > count && lit > 5 && lit < 60, `at REAL TIME a flash is over in less than a second (${(lit / 60).toFixed(2)} s)`);
  f.cosmos.root.sandbox.clock = B.SHARED;
  Object.assign(INSIDE, { on: true, falls: true, flashes: true });
  const s = riding(ROUGH);
  let real = Date.now();
  s.cosmos.root.sandbox.clock = B.togglePause({ ...B.SHARED, own: true, pace: B.HOUR_S, at: 0, since: real }, real);
  // (Your own flight finishes first.)
  run(s, 900, values, () => (real += 1000 / 60));
  draw(s);
  const { clock } = last[5];
  const one = through(last, 0xff406080);
  run(s, 120, values, () => (real += 1000 / 60));
  draw(s);
  ok(Math.abs(last[5].clock - clock) < 1e-6 && changed(one, through(last, 0xff406080), 12) < 0.001, `paused, the storm stands: its cloud, its rain, its light (${(changed(one, through(last, 0xff406080), 12) * 100).toFixed(3)}% in 2 seconds)`);
  s.cosmos.root.sandbox.clock = B.SHARED;
}
ok(IN.fallOf('gas') === 'ammonia' && IN.fallOf('desert') === 'dust' && IN.fallOf('ice') === 'hail' && IN.fallOf('ocean') === 'rain' && IN.fallOf('eye') === 'rain', 'what falls is the world\'s own');
ok(['gas', 'desert', 'ice', 'ocean', 'volcanic', 'metal'].every((kind) => IN.filterOf(kind, 0xff40c0ff).every((c) => c > 0.15 && c < 0.7)) && IN.filterOf('ocean', 0)[1] > IN.filterOf('ocean', 0)[0], 'every world\'s storm lets some of each colour through, and water the green before the red');

console.log(`PART ${JSON.stringify({ passed, faults, said })}`);
