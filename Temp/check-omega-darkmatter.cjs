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
 *   3. the vaults (Luke's cosmology, 2026-12-12, "Follow the model"; COSMOLOGY.md C5): a place where each black hole of the
 *      cycle before was, and none of them drawn after the dispersal, moving or calm; nothing pressable knows of them;
 *   4. (COSMOLOGY.md C3, C4) THE RULE, "initial black holes that shouldnt be there": at 60 moments from the bounce to f 0.20,
 *      wide and close, moving and calm, made and not made, no cell set black and every old hole's heart lit; the pinch draws
 *      in to a point in the old holes' own colours, banded at the middle, and the point holds through the black, stepping
 *      through them; the bounce flies them out; each a pulsing area, its rings by the clock (held still when calm); the
 *      dispersal fills with colour of every kind and is gone by f 0.08; joined part way; made ahead; a bloom where not made;
 *      and (Luke, 2026-12-12, WATCH at ten minutes: "expands from the corners and glitches") a page that never passed the
 *      turn, WATCHed or scrubbed there at his settings, never shows a bare frame nor the pour all at once: the bloom gives way
 *      over many frames, scattered, no frame jumping more than 5% of the screen;
 *   5. reduced motion and SANDBOX's fast speeds have the opening with its rings held still, and no black; paused is still;
 *   6. a frame no slower than the grey's.
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/backdrops/cyclical/sim.ts app/lib/backdrops/cyclical/def.ts --outDir Temp/omega-darkmatter-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 */
const assert = require('node:assert/strict');
const { inTime } = require('./speed.cjs');
const fs = require('node:fs');
const path = require('node:path');

// DARKMATTER_OUT: only for the plants (Temp/cyclical/mutate-darkmatter.cjs), never set by `npm run checks`.
const OUT = process.env.DARKMATTER_OUT || path.join(__dirname, 'omega-darkmatter-out');
const S = require(path.join(OUT, 'cyclical/sim.js'));
// GL6b (2026-12-18): the spread (galaxies drawn up to 3x further apart, minute 4:48 to POINT B) is check-cyclical-spread's,
// its far light too (claim 9: still as the spread steps but for its own sub-cell drift); this check's still-camera far light
// at zoom 24 (10% a frame) is at today's distances, so the spread is off here.
require(path.join(OUT, 'cyclical/cosmology.js')).SPREAD.on = false;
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
function sky(f, { n = N, cam = null, still = false, under = ground } = {}) {
  const env = { w, h, pointer: null, solids: [], random: Math.random, ground: under, still };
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

  // The web moves on a notch every 400th of a cycle (9 seconds of an hour's), and the far light after it: a little a frame, no tick. (At the widest view (zoom 1) the laid threads glide into the next set, speck by speck, so more cells move a frame, never a swap of most: under 0.4.)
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
    assert.ok(worst < (z === 1 ? 0.4 : 0.1) && all > 0.1, `zoom ${z}: the far light goes on with the web a little a frame (${(worst * 100).toFixed(1)}% in the worst)`);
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
    // (SAME FOR ALL: the field is worked out from the cycle itself, for a moment of its own: so there too each grain stands in its square and stays.)
    const none = () => new Float32Array(cycle.goo.n);
    cycle.goo = { ...cycle.goo, qx: rails.gooX, qy: rails.gooY, px: none(), py: none(), ex: none(), ey: none(), d1: none().fill(9), d2: none().fill(9), slide: none() };
    cycle.gooSwallow = none().fill(9);
    cycle.takes = [];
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

// 3. The vaults (Luke's cosmology, 2026-12-12: "Follow the model"; COSMOLOGY.md C5): the places stay, nothing is drawn there.
{
  const s = sky(0.12);
  s.draw();
  const all = D.vaultsOf(s.state.cycle);
  const old = R.oldHolesOf(s.state.cycle.n, s.state.cycle.spread, s.state.cycle.holes);
  assert.ok(all.length > 12 && all.length === old.length, `a place where each black hole of the cycle before was (${all.length})`);
  const woken = all.filter((v) => v.wakes >= 0);
  assert.ok(woken.length > 0 && woken.length < all.length, `some wake as holes again, some never do (${woken.length} of ${all.length})`);
  // No sealed vault, no black disc the dark matter draws, at any moment after the dispersal, moving or calm.
  for (const f of [0.09, 0.12, 0.2, 0.3, 0.5, 0.84]) {
    for (const still of [false, true]) {
      const t = sky(f, { still });
      t.draw();
      const black = far().filter((i) => drew.after[i] === BLACK).length;
      assert.ok(D.DREW.vaults === 0 && black === 0, `at ${f}${still ? ', calm,' : ''} no vault is drawn (${D.DREW.vaults} drawn, ${black} cells set black)`);
    }
  }

  // Sealed: nothing that can be pressed knows of them.
  const dir = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical');
  for (const name of fs.readdirSync(dir)) {
    if (name === 'darkmatter.ts' || !name.endsWith('.ts')) continue;
    assert.ok(!/\bvaults?(Of|At|Ring)\b/.test(fs.readFileSync(path.join(dir, name), 'utf8')), `sealed: ${name} does not know where the vaults are`);
  }
}

// 4. The pinch, the bounce, the infant universe, the dispersal (COSMOLOGY.md C3, C4).
/** How many cells are of a strong colour that no young galaxy is (theirs is blue). */
const colourful = (pixels) => {
  let out = 0;
  for (const p of pixels) {
    const [a, b, c] = [p & 255, (p >>> 8) & 255, (p >>> 16) & 255];
    if (p !== 0 && Math.max(a, b, c) - Math.min(a, b, c) > 60 && Math.max(a, b) > 110) out += 1;
  }
  return out;
};
/** The hue family of a strong colour (twelve), or -1. */
const family = (p) => {
  const [r, g, u] = [p & 255, (p >>> 8) & 255, (p >>> 16) & 255];
  const [hi, lo] = [Math.max(r, g, u), Math.min(r, g, u)];
  if (p === 0 || hi - lo < 60) return -1;
  const hue = hi === r ? ((g - u) / (hi - lo) + 6) % 6 : hi === g ? (u - r) / (hi - lo) + 2 : (r - g) / (hi - lo) + 4;
  return Math.floor(hue * 2);
};
/** Where each old hole's place is on the screen (the opening's places do not move), as the frame just drawn saw it. */
const placesOn = (s, edge) =>
  R.oldHolesOf(s.state.cycle.n, s.state.cycle.spread, s.state.cycle.holes)
    .map((hole) => ({ x: (((hole.qx * drew.view.s - drew.view.ox) % drew.view.ws) + drew.view.ws) % drew.view.ws, y: (((hole.qy * drew.view.s - drew.view.oy) % drew.view.hs) + drew.view.hs) % drew.view.hs }))
    .filter((p) => p.x > edge && p.x < w - edge - 1 && p.y > edge && p.y < h - edge - 1);
const lumaAt = (pixels, x, y) => luma(pixels[Math.floor(y) * w + Math.floor(x)] ?? 0);
{
  // THE RULE (Luke, 2026-12-12: "there are initial black holes that shouldnt be there"): at 60 moments from the bounce to f
  // 0.20, wide and close, moving and calm, the opening's picture made and not made, the dark matter sets no cell black, and
  // once the old holes are in place each one's heart is never darker than the ring of cells one ring of light out.
  let checked = 0;
  for (const [zoom, z] of [['wide', 1], ['close', 4]]) {
    for (const still of [false, true]) {
      for (const made of [true, false]) {
        D.OPENING.late = made ? Infinity : 0;
        const s = sky(0, { still, n: made ? N : N + 1 });
        if (z !== 1) {
          s.draw();
          const first = R.oldHolesOf(s.state.cycle.n, s.state.cycle.spread, s.state.cycle.holes)[3];
          s.look({ x: first.qx, y: first.qy, z, lift: LIFT.floor });
        }
        for (let k = 0; k < 60; k += 1) {
          const f = (0.2 * k) / 59;
          s.at(f, made ? N : N + 1);
          s.draw();
          const black = far().filter((i) => drew.after[i] === BLACK).length;
          assert.equal(black, 0, `${zoom}, ${still ? 'calm' : 'moving'}, ${made ? 'made' : 'not made'}, at ${f.toFixed(4)}: no cell set black (${black})`);
          if (f < 0.0045 && !still) continue;
          if (f >= 0.03) continue;
          const r = (10.5 * drew.view.s * R.W) / 768; // one ring of light (about 10.5 squares of the pour), in cells
          for (const at of placesOn(s, Math.ceil(r) + 2)) {
            // (MOMENTUM, 2026-12-23, `COAST`: moving, it is still gliding to its place, and its heart with it.)
            const [dx, dy] = [at.x - w / 2, at.y - h / 2];
            const [gx, gy] = D.COAST.on && !still ? D.coastKnot(dx, dy, w / 2, h / 2, D.coastLeft(f, Math.min(1, Math.hypot(dx, dy) / (w / 2)))) : [at.x, at.y];
            const p = { x: gx, y: gy };
            let sum = 0;
            for (let a = 0; a < 24; a += 1) sum += lumaAt(s.pixels, p.x + Math.cos((a * Math.PI) / 12) * r, p.y + Math.sin((a * Math.PI) / 12) * r);
            const heart = Math.max(lumaAt(s.pixels, p.x, p.y), lumaAt(s.pixels, p.x + 1, p.y), lumaAt(s.pixels, p.x, p.y + 1), lumaAt(s.pixels, p.x + 1, p.y + 1));
            assert.ok(heart >= sum / 24, `${zoom}, ${still ? 'calm' : 'moving'}, ${made ? 'made' : 'not made'}, at ${f.toFixed(4)}: an old hole's heart is lit, not dark (${heart.toFixed(0)} against ${(sum / 24).toFixed(0)} a ring out)`);
            checked += 1;
          }
        }
      }
    }
  }
  D.OPENING.late = Infinity;
  assert.ok(checked > 600, `the hearts looked at (${checked}; 832 when written: the nine moments to f 0.03, eight ways)`);
  if (!process.env.DARKMATTER_OUT) console.log(`  no black cell and a lit heart, at 60 moments, wide and close, moving and calm, made and not: ${checked} hearts`);

  // THE COLLAPSE'S COLOUR (Luke, 2026-12-12: "the moment it collapses is now multi coloured unlike blue in the gif, can it vary
  // and also sometimes be yellow or orange"): one colour a cycle, by the cycle it falls into, the same on every reader; over 200
  // cycles each within 5 points of its weight.
  const first = sky(0.97);
  first.draw();
  const into = first.state.next.cycle;
  assert.equal(into.n, N + 1, 'the pinch falls into the next cycle');
  const dealtNow = [];
  for (let m = 0; m < 200; m += 1) dealtNow.push(D.collapseOf({ u: into.u, n: N + 1 + m }));
  const clocks = { date: Date.now, perf: performance.now };
  Date.now = () => 4_102_444_800_000 + 7_777;
  performance.now = () => 987_654.321;
  const dealtLater = [];
  for (let m = 0; m < 200; m += 1) dealtLater.push(D.collapseOf({ u: into.u, n: N + 1 + m }));
  [Date.now, performance.now] = [clocks.date, clocks.perf];
  assert.ok(
    dealtNow.every((c, m) => c === dealtLater[m] && c === D.collapseOf({ ...into, n: N + 1 + m })),
    'the collapse is the same colour for the same cycle on every reader (another clock, another call)',
  );
  const weightSum = Object.values(D.COLLAPSE).reduce((p, q) => p + q, 0);
  for (const [name, weight] of Object.entries(D.COLLAPSE)) {
    const share = dealtNow.filter((c) => c === name).length / 200;
    assert.ok(Math.abs(share - weight / weightSum) <= 0.05, `the collapse is ${name} in ${(100 * share).toFixed(1)}% of 200 cycles (its weight ${(100 * weight / weightSum).toFixed(1)}%)`);
  }
  const nOf = (name) => N + dealtNow.indexOf(name);
  const manyN = nOf('many');

  // The pinch: the ending draws in to a point, in the old holes' own colours (a `many` cycle); the point holds through the black.
  const spread = (f, cycleN = manyN) => {
    const s = sky(f, { n: cycleN });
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
  const falling = new Set();
  for (const p of b.s.pixels) if (family(p) >= 0) falling.add(family(p));
  assert.ok(falling.size >= 6, `what falls in is in the old holes' own colours (${falling.size} of 12 families)`);
  const knot = spread(0.9955).s.pixels;
  const atMiddle = new Set();
  for (let y = h / 2 - 9; y <= h / 2 + 9; y += 1) for (let x = w / 2 - 9; x <= w / 2 + 9; x += 1) if (family(knot[y * w + x]) >= 0) atMiddle.add(family(knot[y * w + x]));
  assert.ok(atMiddle.size >= 4, `the pinch's knot is banded in their colours (${atMiddle.size} families within 9 cells)`);
  // A one-colour collapse: what falls in, and the knot, are in its family (blue 7, yellow 1 to 2, orange 0 to 1; twelve families).
  const FAMILIES = { blue: [6, 7, 8], yellow: [1, 2], orange: [0, 1, 11] };
  for (const [name, fams] of Object.entries(FAMILIES)) {
    for (const f of [0.985, 0.992, 0.9955]) {
      const s = spread(f, nOf(name)).s;
      let strong = 0;
      let inIt = 0;
      for (const p of s.pixels) {
        const fam = family(p);
        if (fam < 0) continue;
        strong += 1;
        if (fams.includes(fam)) inIt += 1;
      }
      assert.ok(strong > 30 && inIt >= strong * 0.97, `a ${name} collapse at ${f}: what is coloured is ${name} (${inIt} of ${strong} strong cells)`);
    }
  }
  const held = sky(0.9993, { n: manyN });
  held.draw();
  const one = Uint32Array.from(held.pixels);
  const litHeld = one.filter((p) => p !== BLACK && p !== 0).length;
  assert.ok(litHeld >= 1 && litHeld <= 9, `the point holds through the black (${litHeld} cells lit)`);
  let stepped = 0;
  for (let k = 0; k < 4 && stepped === 0; k += 1) {
    held.now += 500;
    held.draw();
    stepped = differ(one, held.pixels);
  }
  assert.ok(stepped > 0 && stepped <= 9, `and steps through the colours (${stepped} cells)`);

  // The bounce: out of the point, knots of colour flying out to their places; then in place.
  const at = (f, o) => {
    const s = sky(f, o);
    s.draw();
    return s;
  };
  const outFrom = (s) => {
    let n = 0;
    let sum = 0;
    for (let i = 0; i < w * h; i += 1) {
      if (family(s.pixels[i]) < 0) continue;
      n += 1;
      sum += Math.hypot((i % w) - w / 2, Math.floor(i / w) - h / 2);
    }
    return { n, mean: n ? sum / n : 0 };
  };
  const [o1, o2, o3] = [outFrom(at(0.0004)), outFrom(at(0.002)), outFrom(at(0.01))];
  assert.ok(o1.n > 20 && o1.mean < o3.mean * 0.35 && o1.mean < o2.mean && o2.mean < o3.mean, `the bounce: the holes fly out of the point (${o1.mean.toFixed(0)}, ${o2.mean.toFixed(0)}, ${o3.mean.toFixed(0)} cells out)`);
  // The infant universe: a pulsing area at every place, pulsing by the clock.
  const infant = at(0.012);
  const there = placesOn(infant, 12);
  assert.ok(there.length >= 8 && there.every((p) => lumaAt(infant.pixels, p.x, p.y) > luma(ground) + 60), `in place, each a lit heart (${there.length} in view)`);
  // Every old hole comes through, each its own area: its heart well above the light a ring out (none left out of the sky).
  const ringOut = (10.5 * drew.view.s * R.W) / 768;
  for (const p of placesOn(infant, Math.ceil(ringOut) + 2)) {
    let sum = 0;
    for (let a = 0; a < 24; a += 1) sum += lumaAt(infant.pixels, p.x + Math.cos((a * Math.PI) / 12) * ringOut, p.y + Math.sin((a * Math.PI) / 12) * ringOut);
    assert.ok(lumaAt(infant.pixels, p.x, p.y) > sum / 24 + 25, `every old hole comes through: a heart at ${p.x.toFixed(0)}, ${p.y.toFixed(0)} (${lumaAt(infant.pixels, p.x, p.y).toFixed(0)} against ${(sum / 24).toFixed(0)} a ring out)`);
  }
  const pulse = sky(0.012);
  pulse.draw();
  const before = Uint32Array.from(pulse.pixels);
  pulse.now += 1375;
  pulse.draw();
  const calmPulse = sky(0.012, { still: true });
  calmPulse.draw();
  const calmBefore = Uint32Array.from(calmPulse.pixels);
  calmPulse.now += 1375;
  calmPulse.draw();
  // (Counted by light, not by exact colour: the floor itself eases from dusk to the ground through the infant act, by a hair a frame.)
  const brighter = (p, q) => p.reduce((sum, c, i) => sum + (Math.abs(luma(c) - luma(q[i])) > 20 ? 1 : 0), 0);
  const [moving, held2] = [brighter(before, pulse.pixels), brighter(calmBefore, calmPulse.pixels)];
  assert.ok(moving > 2000 && held2 < moving * 0.3, `its rings run by the clock (${moving} cells change in half a beat), held still when calm (${held2})`);
  // At every speed by the clock on the wall, not the cycle's (WATCH a 60-minute cycle runs x60): frame to frame it pulses as
  // gently as at x1 (measured 2026-12-12: about 1,000 cells a frame at x60; by the cycle's clock, about 10,000).
  const watched = sky(0.012);
  watched.state.root.sandbox = { on: true, tool: 'look', clock: { own: true, anchorReal: watched.now, anchorSim: watched.now, speed: 60, paused: false, watch: null, glide: null } };
  let lastWatched = Uint32Array.from(watched.draw());
  let jolt = 0;
  for (let k = 0; k < 8; k += 1) {
    watched.now += 1000 / 60;
    const next = Uint32Array.from(watched.draw());
    jolt = Math.max(jolt, brighter(lastWatched, next));
    lastWatched = next;
  }
  assert.ok(jolt < 3500, `at x60 the rings pulse by the wall clock, gently frame to frame (at most ${jolt} cells)`);
  // The dispersal: at its fullest the colour of every kind; then gone into the unseen by f 0.08.
  const fullest = at(0.04);
  const hues = new Set();
  for (const p of fullest.pixels) if (family(p) >= 0) hues.add(family(p));
  assert.ok(colourful(fullest.pixels) > 25_000 && hues.size >= 8, `the dispersal fills with colour (${colourful(fullest.pixels)} cells, ${hues.size} of 12 families)`);
  // (With the hot soup its last light goes at `SOUP.to`, 4:58 of the hour, not 4:48.)
  const { SOUP } = require(path.join(OUT, 'cyclical/soup.js'));
  for (const f of [SOUP.on ? SOUP.to + 0.0003 : 0.082, 0.1, 0.3, 0.6, 0.8, 0.9, 0.95]) {
    const s = at(f);
    const cells = f < 0.92 ? far() : [];
    let bright = 0;
    for (const i of cells) if (colourful([drew.after[i]]) > 0 && luma(drew.after[i]) > 120) bright += 1;
    assert.ok(bright < 120, `at ${f} nothing of the opening is shown (${bright} bright cells)`);
    assert.ok(!s.pixels.every((p) => p === BLACK), `nor of the black, at ${f}`);
  }
  // A page opened part way through it sees what one that was there sees.
  D.HOW.sparks = 0;
  const was = sky(0.0298);
  was.draw();
  for (let k = 1; k <= 60; k += 1) {
    was.at(0.0298 + (0.0002 * k) / 60);
    was.draw();
  }
  const joined = at(0.03);
  assert.ok(differ(was.pixels, joined.pixels) < w * h * 0.004, `a page opened in the middle of it joins it there (${differ(was.pixels, joined.pixels)} cells off)`);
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
  // In reduced motion too (the ending is not drawn there, but its opening is still made ahead).
  const aheadStill = sky(0.94, { still: true, n: N + 7 });
  for (let k = 0; k < 400; k += 1) {
    aheadStill.now += 33;
    aheadStill.draw();
  }
  const comingStill = aheadStill.state['next'];
  assert.ok(comingStill !== null && D.pourOf(comingStill.cycle, 0) !== null, 'in reduced motion, the opening is ready before the turn too');
  // And a page opened before it is made (WATCH THE CYCLE from the bounce) is never colourless: a bloom at each place.
  D.OPENING.late = 0;
  const fresh = sky(0.01, { n: N + 2 });
  fresh.draw();
  assert.ok(D.pourOf(fresh.state.cycle, 0) === null && colourful(fresh.pixels) > 1500, `not made yet, it blooms in each place's colours (${colourful(fresh.pixels)} cells)`);
  D.OPENING.late = Infinity;

  // THE HANDOVER (Luke, 2026-12-12, on main, WATCH THE CYCLE at ten minutes a cycle: "the open moment ... kind of expands from
  // the corners and glitches visually a bit"): at his settings (THEME OFF, DOT 6, ONE LIFETIME 10 MIN, FIRST HOLES FEW, COLOURS
  // MIX), a page that never passed the turn, its opening made as the page makes it (10 ms a frame), never shows a bare frame,
  // never a part-made pour, and never the whole made pour in one frame: no frame jumps more than 5% of the screen, and the
  // bloom gives way over many frames, scattered (as much at the edges as in the middle, never the corners first).
  const X = require(path.join(OUT, 'cyclical/sandbox.js'));
  const his = { ...values, minutes: 10, cell: 6, pbh: 'narrow', colours: 'mix' };
  const [hw, hh] = [320, 180];
  const LEN = 600_000;
  const jumped = (a, b) => {
    let n = 0;
    for (let i = 0; i < a.length; i += 1) if (Math.abs(luma(a[i]) - luma(b[i])) > 60) n += 1;
    return n / a.length;
  };
  const strong = (px) => px.reduce((n, p) => n + (Math.max(p & 255, (p >>> 8) & 255, (p >>> 16) & 255) - Math.min(p & 255, (p >>> 8) & 255, (p >>> 16) & 255) > 40 ? 1 : 0), 0);
  for (const [how, clockAt] of [
    ['WATCH THE CYCLE from the open moment', (real) => X.watchCycle(X.SHARED, real, 10)],
    ['SANDBOX scrubbed to the dispersal of the next cycle, paused', (real) => ({ own: true, anchorReal: real, anchorSim: C.CYCLE_EPOCH + 4001.03 * LEN, speed: 1, paused: true, watch: null, glide: null })],
  ]) {
    D.OPENING.late = 10;
    const henv = { w: hw, h: hh, pointer: null, solids: [], random: Math.random, ground: 0, still: false };
    let real = C.CYCLE_EPOCH + 4000.47 * LEN;
    S.CYCLICAL_CLOCK.now = () => real;
    const hs = S.cyclicalEngine.init(henv, his);
    const px = new Uint32Array(hw * hh);
    const shot = () => {
      S.CYCLICAL_CLOCK.now = () => real;
      S.cyclicalEngine.step(hs, his, henv);
      px.fill(0);
      S.cyclicalEngine.render(hs, his, px, palette, henv);
      real += 1000 / 60;
      return Uint32Array.from(px);
    };
    for (let k = 0; k < 10; k += 1) shot();
    hs.root.sandbox = { on: true, tool: 'look', clock: clockAt(real) };
    let was = null;
    let worst = 0;
    let moving = 0;
    let [edge, middle] = [0, 0];
    let bare = 0;
    for (let k = 0; k < 150; k += 1) {
      const now = shot();
      const f = ((((X.simNow(hs.root.sandbox.clock, real - 1000 / 60) - C.CYCLE_EPOCH) / LEN) % 1) + 1) % 1;
      if (f > D.OPENING.flight && f < D.OPENING.full && strong(now) < 300) bare += 1;
      if (was !== null) {
        const j = jumped(was, now);
        worst = Math.max(worst, j);
        if (j > 0.002) moving += 1;
        for (let i = 0; i < now.length; i += 1) {
          if (Math.abs(luma(was[i]) - luma(now[i])) <= 60) continue;
          const [x, y] = [i % hw, Math.floor(i / hw)];
          if (x < hw / 5 || x >= (hw * 4) / 5 || y < hh / 5 || y >= (hh * 4) / 5) edge += 1;
          else middle += 1;
        }
      }
      was = now;
    }
    D.OPENING.late = Infinity;
    // The outer fifth all round is 64% of the screen, the middle 36%: scattered, the changes fall about so.
    const edgeShare = edge / Math.max(1, edge + middle);
    assert.ok(bare === 0, `${how}: never a bare frame (${bare})`);
    assert.ok(worst <= 0.05, `${how}: no frame jumps more than 5% of the screen (worst ${(worst * 100).toFixed(1)}%)`);
    assert.ok(moving >= 10, `${how}: the change comes over many frames (${moving})`);
    assert.ok(edge + middle < 200 || (edgeShare > 0.4 && edgeShare < 0.85), `${how}: scattered, not the corners first (${(edgeShare * 100).toFixed(0)}% of what changed in the outer fifth)`);
    if (!process.env.DARKMATTER_OUT) console.log(`  ${how}: worst frame ${(worst * 100).toFixed(1)}% jumped, ${moving} frames moving, ${(edgeShare * 100).toFixed(0)}% of it at the edges`);
  }
}

// 4b. C3 (Luke, 2026-12-12: the bounce "blue in the gif"; it showed a flat lavender with THEME on): the opening's floor is the
// gif's nigrosine under any theme's ground, through the burst and the infant minute. Its commonest colour, with the default
// theme's own ground (brilliant pink at 0.16 over black, backdrops/theme.ts) given, is the one with none given, and blue.
{
  const themed = E.mix(BLACK, palette['brilliant-pink'], 0.16);
  const floorOf = (px) => {
    const seen = new Map();
    for (const p of px) seen.set(p, (seen.get(p) ?? 0) + 1);
    return [...seen.entries()].sort((a, b) => b[1] - a[1])[0][0];
  };
  for (const f of [0.0004, 0.006]) {
    const night = sky(f, { under: 0 });
    night.draw();
    const pink = sky(f, { under: themed });
    pink.draw();
    const [a, b] = [floorOf(night.pixels), floorOf(pink.pixels)];
    const rgb = (p) => [p & 255, (p >>> 8) & 255, (p >>> 16) & 255].join(',');
    assert.ok(a === b, `C3: at ${f} the opening's floor under the default theme's ground is the gif's (${rgb(b)} against ${rgb(a)})`);
    assert.ok(((b >>> 16) & 255) > (b & 255), `C3: at ${f} that floor is blue, not lavender (${rgb(b)})`);
  }
}

// 5. Reduced motion, the fast speeds, paused.
{
  const still = sky(0.9995, { still: true });
  still.draw();
  assert.ok(!still.pixels.every((p) => p === BLACK), 'reduced motion: no black');
  // Reduced motion: the pinch's falling motes are not drawn; the zoom's own picture stays (its night left as it was).
  const stillPinch = sky(0.985, { still: true });
  stillPinch.draw();
  const night = stillPinch.draw().reduce((n, p) => n + (p === 0 || p === BLACK ? 1 : 0), 0);
  assert.ok(night > w * h * 0.5, `reduced motion: the pinch not drawn over the zoom (${night} cells of its night)`);
  const calm = sky(0.012, { still: true });
  calm.draw();
  assert.ok(colourful(calm.pixels) > 1500, `reduced motion: the old holes are pulsing areas, held still (${colourful(calm.pixels)} cells)`);
  const paced = (f, speed, paused) => {
    const s = sky(f);
    s.state.root.sandbox = { on: true, tool: 'look', clock: { own: true, anchorReal: s.now, anchorSim: s.now, speed, paused, watch: null, glide: null } };
    s.draw();
    return s;
  };
  assert.ok(colourful(paced(0.012, 1000, false).pixels) > 1500, 'at x1K the opening is there too, held still');
  assert.ok(colourful(paced(0.04, 10, false).pixels) > 25_000, 'at x10 it pours');
  // SANDBOX at x1000 through the turn, the opening made as the page makes it (10 ms a frame). The whole turn is a score of frames
  // there, too few to make the pour (40 to 90 of them), so the dispersal is the round blooms in each place's inks: in colour, never
  // the floor alone and never a black disc (the strip for Luke, 2026-12-12: today's main showed the sealed vaults' discs there).
  D.OPENING.late = 10;
  const fast = sky(0.95, { n: N + 5 });
  fast.state.root.sandbox = { on: true, tool: 'look', clock: { own: true, anchorReal: fast.now, anchorSim: fast.now, speed: 1000, paused: false, watch: null, glide: null } };
  const inked = (px) => px.reduce((n, p) => n + (Math.max(p & 255, (p >>> 8) & 255, (p >>> 16) & 255) - Math.min(p & 255, (p >>> 8) & 255, (p >>> 16) & 255) > 40 ? 1 : 0), 0);
  let [poured, frames, blacks] = [Infinity, 0, 0];
  for (let k = 0; k < 40; k += 1) {
    fast.draw();
    const f = (((fast.now - fast.state.root.sandbox.clock.anchorReal) * 1000 + fast.state.root.sandbox.clock.anchorSim - C.CYCLE_EPOCH) / HOUR) % 1;
    fast.now += 1000 / 60;
    if (f > 0.003 && f < 0.06) {
      poured = Math.min(poured, inked(fast.pixels));
      blacks += fast.pixels.reduce((n, p) => n + (p === BLACK ? 1 : 0), 0);
      frames += 1;
    }
  }
  D.OPENING.late = Infinity;
  assert.ok(frames >= 8 && poured > 10_000, `at x1000 through the turn, every frame of the dispersal in colour (the least ${poured} cells, ${frames} frames)`);
  assert.equal(blacks, 0, 'and no cell set to black there');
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
    assert.ok(inTime(unseen < grey * 1.35 + 0.5), `${name}: a frame is no slower than with the grey (${unseen.toFixed(2)} ms against ${grey.toFixed(2)})`);
  };
  pair('home', { x: 0.5, y: 0.25, z: 1 }, false);
  pair('dragged at zoom 6', { x: 0.42, y: 0.24, z: 6 }, true);
}

console.log('check-omega-darkmatter: OK (the grey gone, the way back kept; the far light clear of every galaxy, under half a young one, gathered to the threads, none of it moved by a flat web, slower than the web, none at POINT B; no vault drawn after the dispersal; no cell set black and every old hole lit from the bounce to f 0.20, wide and close, moving and calm, made and not; the pinch in their colours, the point held; the flight out; the pulsing areas by the clock; the dispersal, gone by 0.08; joined part way, made ahead (in reduced motion too), a bloom where not made, handed over scattered and never bare; every old hole through; the rings by the wall clock at x60; calm and fast with the opening held still; no pinch in reduced motion; paused still; the cost)');
