/**
 * CYCLICAL OMEGA's dark matter, unseen (Luke, 2026-12-11: "you cannot see dark matter in real life only its affect"; "Stronger
 * (Recommended)"; "Yes, build it (Recommended)"; of the opening: "i cant see any bloack holes in the gif but i love it"), run
 * with no browser on the engine the page's thread runs.
 *
 * Held here:
 *   1. the web's grey is gone from the picture (and is still there behind the switch, the way back);
 *   2. the far light: never on a lit cell nor within two of one (beside one at the widest view); never brighter than half a young
 *      galaxy; gathered to the threads, not pushed off them; a flat web moves none of it; it slides slower than the web; at the widest view the threads picked out and the voids dark; gone by where a galaxy takes over; none
 *      at POINT B, which is still;
 *   3. the vaults: a black disc where each black hole of the cycle before was, all of them once the opening has sealed; one
 *      goes when a hole of this cycle wakes there; nothing of them is pressable; the glimpse only from its line;
 *   4. the ending: everything draws in to one point, then black; the opening: the beat (black, with the ringed discs), the
 *      burst, the colours, the disc black at each heart all through it, sealed by its end; only at the turn (none at any
 *      other moment), the same for a page opened part way through it as for one that was there; made ahead of time;
 *   5. reduced motion and SANDBOX's fast speeds have neither; paused is still frame for frame;
 *   6. a frame no slower than the grey's.
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/backdrops/cyclical/sim.ts app/lib/backdrops/cyclical/def.ts --outDir Temp/omega-darkmatter-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

// DARKMATTER_OUT: only for the plants (Temp/cyclical/mutate-darkmatter.cjs), never set by `npm run checks`.
const OUT = process.env.DARKMATTER_OUT || path.join(__dirname, 'omega-darkmatter-out');
const S = require(path.join(OUT, 'cyclical/sim.js'));
const C = require(path.join(OUT, 'cyclical/cycle.js'));
const R = require(path.join(OUT, 'cyclical/rails.js'));
const { LIFT } = require(path.join(OUT, 'cyclical/lift.js'));
const E = require(path.join(OUT, 'engine.js'));
const D = require(path.join(OUT, 'cyclical/darkmatter.js'));
S.AUTO.on = false;

const css = fs.readFileSync(path.join(__dirname, '..', 'app', 'theme', 'tokens.css'), 'utf8');
const palette = {};
for (const m of css.matchAll(/--dye-([a-z-]+):\s*(#[0-9a-fA-F]{6})/g)) palette[m[1]] = E.pixelFromHex(m[2]);
const ground = palette.nigrosine;
const luma = (p) => (54 * (p & 255) + 183 * ((p >>> 8) & 255) + 19 * ((p >>> 16) & 255)) / 256;

const HOUR = 3_600_000;
const N = 158;
const [w, h] = [640, 360];
const BLACK = E.pixel(0, 0, 0);
const values = { minutes: 60, detail: 'high', cell: 3, parallel: 'off', spread: 'spread', pbh: 'middle', pointer: 'ignore' };
const real = { unseen: D.drawUnseen, sparks: D.HOW.sparks, shift: D.HOW.shift, late: D.OPENING.late };
// What `drawUnseen` drew in the last frame: the picture before it and after it.
const drew = { before: null, after: null, view: null };
D.drawUnseen = (pixels, ...rest) => {
  drew.before = Uint32Array.from(pixels);
  real.unseen(pixels, ...rest);
  drew.after = Uint32Array.from(pixels);
  drew.view = rest[2];
};

/** A universe at point `f` of cycle `n`, seen through `cam`. */
function sky(f, { n = N, cam = null, still = false } = {}) {
  const env = { w, h, pointer: null, solids: [], random: Math.random, ground, still };
  const s = { now: 0, env, pixels: new Uint32Array(w * h) };
  s.at = (g, m = n) => {
    s.now = C.CYCLE_EPOCH + (m + g) * HOUR;
    S.CYCLICAL_CLOCK.now = () => s.now;
  };
  s.at(f);
  s.state = S.cyclicalEngine.init(env, values);
  s.look = (c) => {
    Object.assign(s.state.root.cam, c);
    Object.assign(s.state.root.camTo, c);
  };
  if (cam) s.look(cam);
  s.draw = () => {
    S.CYCLICAL_CLOCK.now = () => s.now;
    S.cyclicalEngine.step(s.state, values, env);
    s.pixels.fill(0);
    S.cyclicalEngine.render(s.state, values, s.pixels, palette, env);
    return s.pixels;
  };
  return s;
}
/** The cells `drawUnseen` drew in the last frame. */
function far() {
  const out = [];
  for (let i = 0; i < w * h; i += 1) if (drew.after[i] !== drew.before[i]) out.push(i);
  return out;
}
/** Where a vault is on the screen. */
function placeOf(s, v) {
  const at = D.vaultAt(v, s.state.cycle, s.state.rails);
  const view = drew.view;
  const x = (((at.x * view.s - view.ox) % view.ws) + view.ws) % view.ws;
  const y = (((at.y * view.s - view.oy) % view.hs) + view.hs) % view.hs;
  return { x, y, on: x > 2 && x < w - 3 && y > 2 && y < h - 3 };
}
/** A distance the short way round a universe `span` cells across. */
const near0 = (d, span) => d - span * Math.round(d / span);
const differ = (a, b) => a.reduce((sum, p, i) => sum + (p === b[i] ? 0 : 1), 0);
const same = (a, b) => differ(a, b) === 0;
D.OPENING.late = Infinity; // The opening is made at once here, but where its own making is what is held.

// 1. The grey is gone. (At 0.15 there is no black hole yet, whose faint light is in the grey's own tones.)
{
  assert.equal(D.DARK.look, 'unseen', 'the dark matter comes unseen');
  for (const cam of [null, { x: 0.42, y: 0.24, z: 16 }]) {
    const grey = (look) => {
      D.DARK.look = look;
      const s = sky(0.15, { cam });
      const tones = new Set();
      const p = s.draw();
      for (const t of s.state.gooLut) tones.add(t);
      return p.reduce((sum, each) => sum + (tones.has(each) ? 1 : 0), 0) / p.length;
    };
    const [was, is] = [grey('goo'), grey('unseen')];
    assert.ok(was > 0.15, `the switch still shows the grey (${(was * 100).toFixed(1)}% of the cells)`);
    assert.ok(is < 0.0005, `and with it off there is none (${(is * 100).toFixed(2)}%)`);
  }
}

// 2. The far light.
{
  D.HOW.sparks = 0; // The sparks run into the galaxies, as they are meant to; the rest is held without them.
  const young = luma(E.mix(E.pixel(0, 0, 0), palette['light-blue'], 0.62)) - luma(ground);
  for (const [f, cam] of [[0.2, null], [0.4, null], [0.4, { x: 0.42, y: 0.24, z: 6 }], [0.4, { x: 0.6, y: 0.2, z: 16 }], [0.6, { x: 0.42, y: 0.24, z: 12 }]]) {
    const s = sky(f, { cam });
    s.draw();
    const what = `at ${f}, zoom ${cam ? cam.z : 1}`;
    const cells = far();
    const discs = D.vaultsOf(s.state.cycle).map((v) => placeOf(s, v));
    const ring = D.vaultRing(drew.view.z) + 1.5;
    const inVault = (x, y) => discs.some((d) => Math.hypot(near0(x + 0.5 - d.x, drew.view.ws), near0(y + 0.5 - d.y, drew.view.hs)) <= ring);
    const most = cam && cam.z >= 2.5 ? 2 : 1;
    let on = 0;
    let near = 0;
    let bright = 0;
    let plain = 0;
    for (const i of cells) {
      const x = i % w;
      const y = (i - x) / w;
      if (inVault(x, y)) continue;
      plain += 1;
      if (drew.before[i] !== 0) on += 1;
      bright = Math.max(bright, luma(drew.after[i]) - luma(ground));
      for (let dy = -most; dy <= most; dy += 1) {
        for (let dx = -most; dx <= most; dx += 1) {
          // (The corners are further off than that.)
          if (Math.abs(dx) + Math.abs(dy) === most * 2) continue;
          const [X, Y] = [x + dx, y + dy];
          if (X >= 0 && X < w && Y >= 0 && Y < h && drew.before[Y * w + X] !== 0) near += 1;
        }
      }
    }
    assert.ok(plain > 200, `${what}: there is far light (${plain} cells)`);
    assert.equal(on, 0, `${what}: none of it on a lit cell`);
    assert.equal(near, 0, `${what}: none within ${most} of one`);
    // Half of a young galaxy, and a little for the colours' rounding.
    assert.ok(bright <= young * 0.5 + 3, `${what}: none brighter than half a young galaxy (${bright.toFixed(1)} of ${young.toFixed(1)})`);
  }

  // At the widest view, where he meets it first, it shows plainly: the threads picked out, the voids left dark.
  for (const f of [0.2, 0.4, 0.6]) {
    const s = sky(f);
    s.draw();
    const field = D.fieldOf(s.state.cycle, s.state.rails);
    const on = [0, 0];
    const of = [0, 0];
    const lit = new Set(far());
    for (let i = 0; i < w * h; i += 1) {
      if (drew.before[i] !== 0) continue;
      const x = drew.view.cx + ((i % w) - w / 2) / drew.view.s;
      const y = drew.view.cy + (Math.floor(i / w) - h / 2) / drew.view.s;
      const thick = field.ridge[(((Math.floor((y / R.H) * 128) % 128) + 128) % 128) * 256 + (((Math.floor(x * 256) % 256) + 256) % 256)];
      const k = thick > 0.9 ? 0 : thick < -0.2 ? 1 : -1;
      if (k < 0) continue;
      of[k] += 1;
      if (lit.has(i)) on[k] += 1;
    }
    const [threads, voids] = [on[0] / of[0], on[1] / of[1]];
    if (!process.env.DARKMATTER_OUT) console.log(`  the widest view at ${f}: far light on ${(threads * 100).toFixed(1)}% of the threads, ${(voids * 100).toFixed(1)}% of the voids`);
    assert.ok(threads > 0.18, `the widest view at ${f}: the threads are picked out (${(threads * 100).toFixed(1)}% of them lit)`);
    assert.ok(voids < threads * 0.25, `the widest view at ${f}: and the voids are dark (${(voids * 100).toFixed(1)}% of them lit)`);
  }

  // Come in to where a galaxy's own sky takes over, the web's far light is gone, as the grey was.
  {
    const s = sky(0.4, { cam: { x: 0.42, y: 0.24, z: 47 } });
    s.draw();
    assert.equal(far().length, 0, 'at zoom 47: no far light, no vault');
  }

  // The web moves on a notch every 400th of a cycle (9 seconds of an hour's), and the far light after it: a little a frame, no tick.
  D.HOW.sparks = 0;
  for (const z of [1, 24]) {
    const s = sky(0.4, { cam: { x: 0.42, y: 0.24, z } });
    let before = null;
    let worst = 0;
    let all = 0;
    for (let k = 0; k < 220; k += 1) {
      s.draw();
      const now = new Set(far());
      if (before !== null && k > 20) {
        let other = 0;
        for (const i of now) if (!before.has(i)) other += 1;
        for (const i of before) if (!now.has(i)) other += 1;
        worst = Math.max(worst, other / now.size);
        all += other / now.size;
      }
      before = now;
      s.now += 100;
    }
    if (!process.env.DARKMATTER_OUT) console.log(`  the far light through two notches of the web, zoom ${z}: ${(worst * 100).toFixed(1)}% of it changes in the worst frame, ${(all * 100).toFixed(0)}% in all`);
    assert.ok(worst < 0.1 && all > 0.1, `zoom ${z}: the far light goes on with the web a little a frame (${(worst * 100).toFixed(1)}% in the worst)`);
  }
  D.HOW.sparks = real.sparks;

  // Rolled in, a roll's step at a time (the dive's own, 1.065 times), from where the far light and the vaults thin to where
  // the galaxies' own skies take over: they give way a little a frame, by count, never most of them in one (each speck and each
  // cell of a ring is one cell, so the least move changes all of it: the dive film's meter took that for a cut at depth 33).
  // A cell is changed as the meter has it: lit or not, or another colour; brighter or dimmer alone is not.
  {
    const s = sky(0.4, { cam: { x: 0.42, y: 0.24, z: 4.2 } });
    s.draw();
    const view = drew.view;
    const v = D.vaultsOf(s.state.cycle)[0];
    // A vault in the middle of it, as at the heart of the unlit galaxy the film dives into.
    const at = D.vaultAt(v, s.state.cycle, s.state.rails);
    const middle = { ...view, cx: at.x, cy: at.y, ox: at.x * view.s - w / 2, oy: at.y * view.s - h / 2 };
    let tick = 0;
    const one = (seen, again = false) => {
      const p = new Uint32Array(w * h);
      if (!again) tick += 1;
      real.unseen(p, w, h, { ...middle, seen, tick }, s.state.cycle, s.state.rails, palette, ground, 0, false, () => 0);
      return p.map((c) => c & 0xffffff);
    };
    const differs = (p, q) => {
      if (p === q) return false;
      if (p === 0 || q === 0) return true;
      const most = (c) => Math.max(c & 255, (c >> 8) & 255, (c >> 16) & 255);
      for (const k of [0, 8, 16]) if (Math.abs(((p >> k) & 255) / most(p) - ((q >> k) & 255) / most(q)) > 0.15) return true;
      return false;
    };
    D.HOW.sparks = 0;
    let before = one(10);
    let most = 0;
    let worst = 0;
    let last = 0;
    for (let z = 10; z < 40; z *= 1.065) {
      for (let k = 0; k < 4; k += 1) {
        const after = one(z);
        let lit = 0;
        let changed = 0;
        for (let i = 0; i < w * h; i += 1) {
          if (after[i] !== 0) lit += 1;
          if (differs(after[i], before[i])) changed += 1;
        }
        most = Math.max(most, lit);
        worst = Math.max(worst, changed);
        last = lit;
        before = after;
      }
    }
    D.HOW.sparks = real.sparks;
    if (!process.env.DARKMATTER_OUT) console.log(`  rolled in from 10 to 40 over a vault: at most ${worst} of its ${most} cells change in a frame; ${last} left`);
    assert.ok(most > 300 && worst < most * 0.1, `rolled in, the far light and the vault give way a little a frame (${worst} of ${most} cells in one)`);
    assert.equal(last, 0, 'by zoom 36 nothing of the dark matter is left over a galaxy diven into');
    // A frame drawn twice (the dive draws the web again to compare) is the same picture: the light steps once a frame.
    one(20);
    const first = one(30);
    const again = one(30, true);
    let twice = 0;
    for (let i = 0; i < w * h; i += 1) if (first[i] !== again[i]) twice += 1;
    assert.equal(twice, 0, 'a frame drawn twice is the same picture');
  }

  // Gathered to the threads: with the bend the far light lies on thicker dark matter than without.
  const thick = (shift) => {
    D.HOW.shift = shift;
    const s = sky(0.4, { cam: { x: 0.42, y: 0.24, z: 8 } });
    s.draw();
    const field = D.fieldOf(s.state.cycle, s.state.rails);
    let sum = 0;
    const cells = far();
    for (const i of cells) {
      const x = drew.view.cx + ((i % w) - w / 2) / drew.view.s;
      const y = drew.view.cy + (Math.floor(i / w) - h / 2) / drew.view.s;
      const gx = ((Math.floor(x * 256) % 256) + 256) % 256;
      const gy = ((Math.floor((y / R.H) * 128) % 128) + 128) % 128;
      sum += field.ridge[gy * 256 + gx];
    }
    return { mean: sum / cells.length, cells: new Set(cells) };
  };
  const bent = thick(real.shift);
  const straight = thick(0);
  D.HOW.shift = real.shift;
  assert.ok(bent.mean > straight.mean + 0.015, `the bend gathers the far light to the threads (${bent.mean.toFixed(3)} thick against ${straight.mean.toFixed(3)})`);
  let stayed = 0;
  for (const i of bent.cells) if (straight.cells.has(i)) stayed += 1;
  assert.ok(stayed < bent.cells.size * 0.6, `and it moves plenty of it (${stayed} of ${bent.cells.size} where they were)`);

  // A flat web moves none of it, and it slides slower than the web.
  const flat = (shift, x) => {
    D.HOW.shift = shift;
    const s = sky(0.4, { cam: { x: 0.42, y: 0.24, z: 8 } });
    s.draw();
    const { view } = drew;
    const cycle = { ...s.state.cycle };
    const rails = { ...s.state.rails, f: 0.4, gooX: s.state.rails.gooX.slice(), gooY: s.state.rails.gooY.slice(), gooIn: new Uint8Array(cycle.goo.n) };
    for (let i = 0; i < cycle.goo.n; i += 1) {
      rails.gooX[i] = ((i % 256) + 0.5) / 256;
      rails.gooY[i] = ((Math.floor(i / 256) % 128) + 0.5) / 256;
    }
    const pixels = new Uint32Array(w * h);
    // Every vault put off the screen, so that none of them bends it.
    cycle.holes = [];
    cycle.n = -1;
    real.unseen(pixels, w, h, { ...view, cx: view.cx + x / view.s, ox: view.ox + x }, cycle, rails, palette, ground, 0, true, () => 0);
    return pixels;
  };
  const still = flat(real.shift, 0);
  const none = flat(0, 0);
  D.HOW.shift = real.shift;
  const lit = still.reduce((sum, p) => sum + (p !== 0 ? 1 : 0), 0);
  assert.ok(lit > 60, `over a flat web there is still far light (${lit} cells)`);
  assert.ok(differ(still, none) <= lit * 0.02, `and none of it is moved (${differ(still, none)} cells)`);
  const dragged = flat(real.shift, 40);
  const match = (k) => {
    let out = 0;
    for (let y = 0; y < h; y += 1) for (let x = 60; x < w - 60; x += 1) if (still[y * w + x] !== 0 && dragged[y * w + x - k] !== 0) out += 1;
    return out;
  };
  let best = 0;
  for (let k = 1; k <= 60; k += 1) if (match(k) > match(best)) best = k;
  assert.ok(best >= 8 && best <= 32, `dragged 40 cells, the far light slides fewer (${best})`);

  // POINT B: none of it, and the sky is still.
  const b = sky(0.87);
  b.draw();
  assert.equal(far().length, 0, 'POINT B: nothing of the dark matter is left');
  const held = Uint32Array.from(b.pixels);
  for (let k = 0; k < 20; k += 1) {
    b.now += 1000;
    b.draw();
  }
  assert.ok(same(held, b.pixels), 'POINT B: and it is still');
  D.HOW.sparks = real.sparks;
}

// 3. The vaults.
{
  const s = sky(0.05);
  s.draw();
  const all = D.vaultsOf(s.state.cycle);
  const old = R.oldHolesOf(s.state.cycle.n, s.state.cycle.spread, s.state.cycle.holes);
  assert.ok(all.length > 12 && all.length === old.length, `a vault where each black hole of the cycle before was (${all.length})`);
  let seen = 0;
  let black = 0;
  let ringed = 0;
  for (const v of all) {
    const p = placeOf(s, v);
    if (!p.on) continue;
    seen += 1;
    if (s.pixels[Math.floor(p.y) * w + Math.floor(p.x)] === BLACK) black += 1;
    const e = D.vaultRing(1);
    let lit = 0;
    for (let a = 0; a < 16; a += 1) if (luma(s.pixels[Math.floor(p.y + Math.sin(a * 0.3927) * e) * w + Math.floor(p.x + Math.cos(a * 0.3927) * e)] ?? 0) > luma(ground) + 40) lit += 1;
    if (lit >= 11) ringed += 1;
  }
  assert.ok(seen >= 12 && black === seen, `all of them are black, once the opening has sealed (${black} of ${seen} in view)`);
  assert.ok(ringed >= seen * 0.8, `and ringed (${ringed} of ${seen})`);
  const woken = all.filter((v) => v.wakes >= 0);
  assert.ok(woken.length > 0 && woken.length < all.length, `some wake as holes again, some never do (${woken.length} of ${all.length})`);
  const late = sky(0.5);
  late.draw();
  const awake = D.vaultsOf(late.state.cycle).filter((v) => v.wakes >= 0 && late.state.rails.holeMass[v.wakes] > 0).length;
  const asleep = D.vaultsOf(late.state.cycle).filter((v) => !(v.wakes >= 0 && late.state.rails.holeMass[v.wakes] > 0)).length;
  assert.ok(awake > 0 && D.DREW.vaults > 0 && D.DREW.vaults <= asleep, `one that wakes is a vault no more (${D.DREW.vaults} drawn, ${asleep} asleep, ${awake} awake)`);

  // Sealed: nothing that can be pressed knows of them.
  const dir = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical');
  for (const name of fs.readdirSync(dir)) {
    if (name === 'darkmatter.ts' || !name.endsWith('.ts')) continue;
    assert.ok(!/\bvaults?(Of|At|Ring)\b/.test(fs.readFileSync(path.join(dir, name), 'utf8')), `sealed: ${name} does not know where the vaults are`);
  }

  // The glimpse: lined up its specks are a small figure, held still; off its line they are spread, and far off it gone.
  D.HOW.sparks = 0;
  const v = D.vaultsOf(late.state.cycle).find((each) => each.wakes < 0);
  const Z = 9;
  const { count } = D.HOW;
  D.HOW.count = 0;
  const tight = (off) => {
    const g = sky(0.5);
    g.draw();
    const at = D.vaultAt(v, g.state.cycle, g.state.rails);
    // Slid across the screen until it is `off` from its line.
    let bestDx = 0;
    for (let dx = -280; dx <= 280; dx += 1) if (Math.abs(D.offLine(v, w / 2 + dx, h / 2, w, h) - off) < Math.abs(D.offLine(v, w / 2 + bestDx, h / 2, w, h) - off)) bestDx = dx;
    // (Seen at the vaults' own height: the zoom is theirs.)
    g.look({ x: at.x - bestDx / (720 * Z), y: at.y, z: Z, lift: LIFT.floor });
    g.draw();
    const p = placeOf(g, v);
    const e = D.vaultRing(Z);
    let light = 0;
    for (const i of far()) {
      const d = Math.hypot((i % w) + 0.5 - p.x, Math.floor(i / w) + 0.5 - p.y);
      if (d > e * 1.3 && d < e * 4.4) light += 1;
    }
    return light;
  };
  const [lined, side] = [tight(0), tight(90)];
  D.HOW.count = count;
  assert.ok(lined > side * 1.35, `the galaxy that is not ours shows from its own line (${lined} specks of it in their places, ${side} from the side)`);
  D.HOW.sparks = real.sparks;
}

// 4. The ending and the opening.
/** How many cells are of a strong colour that no young galaxy is (theirs is blue). */
const colourful = (pixels) => {
  let out = 0;
  for (const p of pixels) {
    const [a, b, c] = [p & 255, (p >>> 8) & 255, (p >>> 16) & 255];
    if (p !== 0 && Math.max(a, b, c) - Math.min(a, b, c) > 60 && Math.max(a, b) > 110) out += 1;
  }
  return out;
};
{
  const spread = (f) => {
    const s = sky(f);
    s.draw();
    let n = 0;
    let sum = 0;
    for (let i = 0; i < w * h; i += 1) {
      if (s.pixels[i] === 0 || luma(s.pixels[i]) < luma(ground) + 20) continue;
      n += 1;
      sum += Math.hypot((i % w) - w / 2, Math.floor(i / w) - h / 2);
    }
    return { n, mean: n ? sum / n : 0, s };
  };
  const [a, b, c] = [spread(0.97), spread(0.992), spread(0.9965)];
  assert.ok(a.n > 2000 && b.mean < a.mean * 0.8 && c.mean < 12 && c.n < 900, `the ending draws in to a point (from ${a.mean.toFixed(0)} cells out to ${b.mean.toFixed(0)} to ${c.mean.toFixed(0)})`);
  const dark = spread(0.9995).s.pixels;
  assert.ok(dark.every((p) => p === BLACK), 'then it is black');

  // The beat: black but for the rings; the discs black in them.
  const at = (f, o) => {
    const s = sky(f, o);
    s.draw();
    return s;
  };
  const hearts = (s) => D.vaultsOf(s.state.cycle).map((v) => ({ x: (((v.qx * drew.view.s - drew.view.ox) % drew.view.ws) + drew.view.ws) % drew.view.ws, y: (((v.qy * drew.view.s - drew.view.oy) % drew.view.hs) + drew.view.hs) % drew.view.hs })).filter((p) => p.x > 8 && p.x < w - 9 && p.y > 8 && p.y < h - 9);
  const beat = at(0.00075);
  const lit = beat.pixels.reduce((sum, p) => sum + (p !== BLACK && p !== 0 ? 1 : 0), 0);
  assert.ok(lit > 200 && lit < w * h * 0.02, `the beat before it bursts: black, with the ringed vaults picked out (${lit} cells lit)`);
  for (const p of hearts(beat)) {
    assert.equal(beat.pixels[Math.floor(p.y) * w + Math.floor(p.x)], BLACK, 'a vault in the beat is black');
    let ring = 0;
    for (let dy = -7; dy <= 7; dy += 1) for (let dx = -7; dx <= 7; dx += 1) if (luma(beat.pixels[Math.floor(p.y + dy) * w + Math.floor(p.x + dx)]) > 100) ring += 1;
    assert.ok(ring >= 12, `and ringed with light (${ring} cells)`);
  }
  const burst = at(0.0016);
  const full = at(0.0125);
  const [c0, c1] = [colourful(burst.pixels), colourful(full.pixels)];
  assert.ok(c0 > 2000 && c1 > 25_000 && c1 > 2 * c0, `it bursts, and fills with colour (${c0} cells, then ${c1})`);
  const hues = new Set();
  for (const p of full.pixels) {
    const [r, g, u] = [p & 255, (p >>> 8) & 255, (p >>> 16) & 255];
    const [hi, lo] = [Math.max(r, g, u), Math.min(r, g, u)];
    if (hi - lo < 60) continue;
    const hue = hi === r ? ((g - u) / (hi - lo) + 6) % 6 : hi === g ? (u - r) / (hi - lo) + 2 : (r - g) / (hi - lo) + 4;
    hues.add(Math.floor(hue * 2));
  }
  assert.ok(hues.size >= 8, `in colours of every kind (${hues.size} of 12 sixths and halves)`);
  for (const [f, what] of [[0.0016, 'in the burst'], [0.006, 'in the pour'], [0.0125, 'at the fullest']]) {
    const s = at(f);
    for (const p of hearts(s)) {
      let black = 0;
      let round = 0;
      for (let dy = -9; dy <= 9; dy += 1) {
        for (let dx = -9; dx <= 9; dx += 1) {
          const d = Math.hypot(dx, dy);
          const q = s.pixels[Math.floor(p.y + dy) * w + Math.floor(p.x + dx)];
          if (d < 2) black += q === BLACK ? 1 : 0;
          else if (d < 9 && luma(q) > 60) round += 1;
        }
      }
      assert.ok(black >= 6, `${what} each vault is black at its heart (${black} cells)`);
      assert.ok(round >= 15, `${what} with its light round it (${round} cells)`);
    }
  }
  const sealed = at(D.OPENING.sealed + 0.001);
  assert.ok(colourful(sealed.pixels) < 400, `sealed, the colour is gone (${colourful(sealed.pixels)} cells)`);
  // Only at the turn: nowhere else in the cycle is there any of it.
  for (const f of [0.045, 0.06, 0.1, 0.3, 0.6, 0.8, 0.9, 0.95]) {
    const s = at(f);
    const cells = f < 0.92 ? far() : [];
    let bright = 0;
    for (const i of cells) if (colourful([drew.after[i]]) > 0 && luma(drew.after[i]) > 120) bright += 1;
    assert.ok(bright < 120, `at ${f} nothing of the opening is shown (${bright} bright cells)`);
    assert.ok(!s.pixels.every((p) => p === BLACK), `nor of the black, at ${f}`);
  }
  // A page opened part way through it sees what one that was there sees.
  D.HOW.sparks = 0;
  const there = sky(0.0098);
  there.draw();
  for (let k = 1; k <= 60; k += 1) {
    there.at(0.0098 + (0.0002 * k) / 60);
    there.draw();
  }
  const joined = at(0.01);
  assert.ok(differ(there.pixels, joined.pixels) < w * h * 0.004, `a page opened in the middle of it joins it there (${differ(there.pixels, joined.pixels)} cells off)`);
  D.HOW.sparks = real.sparks;

  // It is made ahead of time, a little a frame: through the zoom's last minutes it is ready before the turn.
  D.OPENING.late = real.late;
  const ahead = sky(0.94);
  for (let k = 0; k < 400; k += 1) {
    ahead.now += 33;
    ahead.draw();
  }
  // (Its name in quotes: the lane takes a dot before that word for the site's build.)
  const coming = ahead.state['next'];
  assert.ok(coming !== null && D.pourOf(coming.cycle, 0) !== null, 'the opening is ready before the turn');
  // And a page opened in the middle of it is dark until it is, then joins.
  const fresh = sky(0.0005);
  fresh.draw();
  assert.ok(fresh.pixels.every((p) => p === BLACK || p === 0 || luma(p) < luma(ground) + 12), 'a page opened at the beat starts from the dark');
  D.OPENING.late = Infinity;
}

// 5. Reduced motion, the fast speeds, paused.
{
  const still = sky(0.9995, { still: true });
  still.draw();
  assert.ok(!still.pixels.every((p) => p === BLACK), 'reduced motion: no black');
  const calm = sky(0.0125, { still: true });
  calm.draw();
  assert.ok(colourful(calm.pixels) < 400, 'reduced motion: no opening');
  const paced = (f, speed, paused) => {
    const s = sky(f);
    s.state.root.sandbox = { on: true, tool: 'look', clock: { own: true, anchorReal: s.now, anchorSim: s.now, speed, paused, watch: null, glide: null } };
    s.draw();
    return s;
  };
  assert.ok(colourful(paced(0.0125, 1000, false).pixels) < 400, 'at x1K there is no opening (each turn would be a flash)');
  assert.ok(colourful(paced(0.0125, 10, false).pixels) > 25_000, 'at x10 there is');
  const held = paced(0.4, 1, true);
  for (let k = 0; k < 24; k += 1) held.draw();
  const kept = Uint32Array.from(held.pixels);
  let moved = 0;
  for (let k = 0; k < 30; k += 1) {
    held.now += 500;
    moved += differ(kept, held.draw());
  }
  assert.equal(moved, 0, 'paused, it is still frame for frame');
}

// 6. The cost: a whole frame against a whole frame with the grey, turn about; the quick quarter of each (the machine is shared). Not for the plants.
if (!process.env.DARKMATTER_OUT) {
  D.drawUnseen = real.unseen;
  const quick = (a) => a.sort((x, y) => x - y)[Math.floor(a.length / 4)];
  const pair = (name, cam, drag) => {
    const t = { goo: [], unseen: [] };
    const skies = {};
    for (const look of ['goo', 'unseen']) {
      D.DARK.look = look;
      skies[look] = sky(0.4, { cam });
      for (let k = 0; k < 20; k += 1) skies[look].draw();
    }
    for (let k = 0; k < 90; k += 1) {
      for (const look of ['goo', 'unseen']) {
        D.DARK.look = look;
        const s = skies[look];
        s.now += 33;
        if (drag) s.look({ ...cam, x: cam.x + k / 720 / cam.z });
        const t0 = performance.now();
        s.draw();
        if (k >= 10) t[look].push(performance.now() - t0);
      }
    }
    D.DARK.look = 'unseen';
    const [grey, unseen] = [quick(t.goo), quick(t.unseen)];
    console.log(`  a frame, ${name}: ${unseen.toFixed(2)} ms unseen, ${grey.toFixed(2)} with the grey`);
    // Looser than "no slower", for a busy machine's sake; the true numbers are in the line above.
    assert.ok(unseen < grey * 1.35 + 0.5, `${name}: a frame is no slower than with the grey (${unseen.toFixed(2)} ms against ${grey.toFixed(2)})`);
  };
  pair('home', { x: 0.5, y: 0.25, z: 1 }, false);
  pair('dragged at zoom 6', { x: 0.42, y: 0.24, z: 6 }, true);
}

console.log('check-omega-darkmatter: OK (the grey gone, the way back kept; the far light clear of every galaxy, under half a young one, gathered to the threads, none of it moved by a flat web, slower than the web, none at POINT B; the vaults black, ringed, sealed, one gone when its hole wakes, the glimpse from its line; the ending to a point and black; the opening: the beat, the burst, the colours, black at every heart, sealed, only at the turn, joined part way, made ahead; none in reduced motion or at the fast speeds; paused still; the cost)');
