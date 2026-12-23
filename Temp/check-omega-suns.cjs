/*
 * CYCLICAL OMEGA's suns and their bloom (Luke, 2026-12-11: "i like the old nimbatus sun texture better, lets get a lot of
 * variation going ... the solid kind of marble look of the old one and the smoother light coming out of it", "i want the colour
 * of the sytems sun to bloom into the aura of the system itself", and the galaxy from outside as it was): every sun a solid ball
 * of a few flat pieces, each its own, its light one smooth fall out into its system.
 *   npx tsc app/lib/backdrops/starfieldplus/sim.ts app/lib/backdrops/starfieldplus/def.ts app/lib/backdrops/starfieldplus/universe.ts app/lib/backdrops/engine.ts app/lib/backdrops/knobs.ts app/lib/backdrops/cyclical/galaxies.ts --outDir Temp/omega-suns-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 * Alone (`node Temp/check-omega-suns.cjs <compiled folder> [--mutants]`): with --mutants, every fault below planted in a copy must be caught.
 */
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here as it is with the switch on
const path = require('node:path');
const fs = require('node:fs');

const ROOT = path.resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : path.join(__dirname, 'omega-suns-out'));
const OUT = path.join(ROOT, 'backdrops');
const ST = require(path.join(OUT, 'starfieldplus/sim.js'));
const D = require(path.join(OUT, 'starfieldplus/def.js'));
const E = require(path.join(OUT, 'engine.js'));
const K = require(path.join(OUT, 'knobs.js'));
const S = require(path.join(OUT, 'starfieldplus/suns.js'));
const B = require(path.join(OUT, 'starfieldplus/bloom.js'));
// G1 (SCALE-STRETCH 17.1: a system drawn STARS 211 times smaller, 24 rolls more) (the gear on as shipped): a roll out is a quarter farther, so the true gulf (STARS times as far) is this many more to fly out.
const SR = require(path.join(OUT, 'starfieldplus/stretch.js'));
// (TRUE BODIES, 2026-12-19: the frame's spread is STARS x SUN, as `starsOf` has it, so the gulf to fly out is that many times as far: the pin follows the rulers, not one number.)
const GEAR = SR.RATIOS.STARS * SR.RATIOS.SUN;
const GULF_NOTCHES = GEAR > 1 ? Math.ceil(Math.log(GEAR) / Math.log(1.25)) : 0;

let count = 0;
const bad = [];
const ok = (yes, what) => {
  count += 1;
  if (!yes) bad.push(what);
};
const [W, H] = [320, 180];
const white = E.pixel(255, 255, 255);
const black = E.pixel(0, 0, 0);
const [red, blue] = [E.pixel(255, 40, 30), E.pixel(40, 60, 255)];
const rgb = (p) => [p & 255, (p >>> 8) & 255, (p >>> 16) & 255];
const most = (p) => Math.max(...rgb(p));

const hueOf = (p) => {
  const [r, g, b] = rgb(p);
  const top = Math.max(r, g, b);
  const span = top - Math.min(r, g, b);
  if (span < top * 0.2 || top < 24) return null;
  return 60 * (top === r ? ((g - b) / span + 6) % 6 : top === g ? (b - r) / span + 2 : (r - g) / span + 4);
};
const wheel = (h) => {
  const part = (n) => { const k = (n + h / 60) % 6; return Math.round(255 - 255 * Math.max(0, Math.min(1, Math.min(k, 4 - k)))); };
  return E.pixel(part(5), part(3), part(1));
};
const KINDS = ['dead', 'cool', 'steady', 'bright', 'giant'];
const still = { x: 0, y: 0, z: 0, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, fx: 0, fy: 0, fz: 1, focal: 300 };
/** One sun drawn by itself: with its light (`glow`), or the ball and its ring only. */
const drawn = (nature, { colour = red, clock = 7, r = 60, glow = 0, w = W, h = H, before = null, keep = null } = {}) => {
  const px = before === null ? new Uint32Array(w * h) : before.slice();
  B.bloomStart(w, h);
  if (glow > 0) B.bloomSun(still, w, h, 0, 0, 300 / r, 15, 1, colour, 0.9);
  S.drawMarble(px, w, h, w / 2, h / 2, r, glow, colour, E.mix(colour, white, 0.6), clock, 5, nature);
  B.bloomKeepNone(h);
  if (keep !== null) B.bloomKeep(w, h, ...keep);
  if (glow > 0) B.bloomDraw(px, w, h, black, 1);
  return px;
};
const unlike = (a, b) => a.reduce((n, v, i) => n + (v !== b[i] ? 1 : 0), 0);

/* ---- MARBLE: a solid ball of a few flat pieces, darker toward its edge, a ring standing off it; no flames */
{
  const list = KINDS.flatMap((kind) => Array.from({ length: 12 }, (_, n) => S.makeNature(n * 7 + 3, kind)));
  let [grain, ball, stray, still1, rush, ringed, rings] = [0, 0, 0, 0, 0, 0, 0];
  let panes = 0;
  let slabs = 0;
  for (const nature of list) {
    const r = 60;
    const px = drawn(nature, { r });
    const d = (i) => Math.hypot((i % W) + 0.5 - W / 2, Math.floor(i / W) + 0.5 - H / 2);
    const b = r * nature.ball;
    let [alone, all] = [0, 0];
    const sum = [0, 0, 0, 0];
    for (let i = 0; i < px.length; i += 1) {
      const at = d(i);
      if (at < b - 3) {
        all += 1;
        if ([i - 1, i + 1, i - W, i + W].every((n) => px[n] !== px[i])) alone += 1;
      }
      const light = rgb(px[i]).reduce((x, y) => x + y, 0);
      if (at < b * 0.5) { sum[0] += light; sum[1] += 1; }
      if (at > b * 0.9 && at < b - 1) { sum[2] += light; sum[3] += 1; }
      if (at > r * 1.48 && px[i] !== 0) stray += 1;
    }
    grain = Math.max(grain, alone / all);
    ball += sum[0] / sum[1] > (sum[2] / sum[3]) * 1.1 ? 1 : 0;
    const moved = unlike(px, drawn(nature, { r, clock: 17 }));
    if (moved < all * 0.002 && nature.marble !== 'smooth') still1 += 1;
    rush = Math.max(rush, unlike(px, drawn(nature, { r, clock: 7.1 })) / all);
    // Its ring: lit all the way round (or as far as it goes), with the dark between it and the ball.
    if (nature.rings.some((ring) => ring.tilt === 1)) {
      const ring = nature.rings.find((one) => one.tilt === 1);
      rings += 1;
      let lit = 0;
      for (let n = 0; n < 360; n += 1) {
        const away = (ring.to * r + Math.max(ring.from * r, ring.to * r - 1.2)) / 2 - 0.2;
        const i = Math.floor(H / 2 + Math.sin((n / 180) * Math.PI) * away) * W + Math.floor(W / 2 + Math.cos((n / 180) * Math.PI) * away);
        if (px[i] !== 0) lit += 1;
      }
      if (lit > (ring.arcs > 0 ? 120 : 250)) ringed += 1;
    }
    // How many pieces are in sight (on slabs: great ones).
    if (nature.marble === 'slabs' && nature.spots.length === 0) {
      slabs += 1;
      const seen = new Uint8Array(W * H);
      let n8 = 0;
      for (let i = 0; i < px.length; i += 1) {
        if (seen[i] === 1 || d(i) > b * 0.75) continue;
        const todo = [i];
        let n = 0;
        seen[i] = 1;
        while (todo.length > 0) {
          const at = todo.pop();
          n += 1;
          for (const to of [at - 1, at + 1, at - W, at + W]) if (seen[to] === 0 && px[to] === px[i] && d(to) <= b * 0.75) { seen[to] = 1; todo.push(to); }
        }
        if (n >= 8) n8 += 1;
      }
      panes = Math.max(panes, n8);
    }
  }
  ok(grain < 0.01, `MARBLE: flat pieces, no grain (${grain.toFixed(4)} of one's dots alone, at the most)`);
  ok(ball >= list.length - 4, `MARBLE: each is a ball, darker toward its edge (${ball} of ${list.length})`);
  ok(stray === 0, `MARBLE: no flames, no wisps, no sparks off them (${stray} cells)`);
  ok(still1 <= 2, `MARBLE: they turn (${still1} of ${list.length} show none of it in ten seconds)`);
  ok(rush < 0.04, `MARBLE: and slowly (${rush.toFixed(3)} of one in a tenth of a second, at the most)`);
  ok(slabs > 5 && panes < 24, `MARBLE: a few great pieces, no football (${panes} patches on the busiest of ${slabs})`);
  ok(rings > 25 && ringed === rings, `MARBLE: a ring standing off it (${ringed} of ${rings})`);
  // Half off the screen, over the edge, huge, tiny: nothing thrown.
  for (const nature of list.slice(0, 20)) for (const [x, y, r] of [[-50, 10, 90], [420, 390, 60], [200, 100, 700], [-400, -400, 200], [10, 10, 1]]) S.drawMarble(new Uint32Array(W * H), W, H, x, y, r, 0.55, red, white, 3, 2, nature);
  ok(true, 'MARBLE: anywhere on the screen');
}

/* ---- VARIETY: no two alike, and the same one always itself */
{
  const suns = Array.from({ length: 24 }, (_, n) => drawn(S.makeNature(n, 'steady')));
  let twins = 0;
  for (let a = 0; a < 24; a += 1) for (let b = 0; b < a; b += 1) if (unlike(suns[a], suns[b]) < 2500) twins += 1;
  ok(twins === 0, `VARIETY: twenty-four neighbours, no two alike (${twins} pairs)`);
  ok(unlike(drawn(S.makeNature(11, 'giant')), drawn(S.makeNature(11, 'giant'))) === 0, 'VARIETY: the same sun is always the same');
  for (const kind of KINDS) {
    const list = Array.from({ length: 300 }, (_, n) => S.makeNature(n, kind));
    const of = (get) => new Set(list.map(get)).size;
    const next = list.filter((nature, n) => n > 0 && nature.marble === list[n - 1].marble && nature.rings.length === list[n - 1].rings.length && nature.haloSteps === list[n - 1].haloSteps && nature.rays === list[n - 1].rays).length;
    ok(of((n) => n.marble) >= (kind === 'dead' ? 3 : 6), `VARIETY: ${of((n) => n.marble)} kinds of stone among the ${kind} ones`);
    ok(of((n) => n.rings.map((ring) => `${ring.tilt < 1}${ring.arcs > 0}${ring.from > 1.2}${Math.round(ring.to * 20)}`).join()) >= 3, `VARIETY: and of rings (${kind})`);
    ok(of((n) => n.haloSteps) >= 2 && of((n) => n.rays) >= 2, `VARIETY: and of halos and rays (${kind})`);
    ok(next < 45, `VARIETY: a ${kind} one and its neighbour are seldom of a kind (${next} of 299)`);
  }
  const share = (kind, held) => Array.from({ length: 300 }, (_, n) => S.makeNature(n, kind)).filter(held).length / 300;
  ok(share('cool', (n) => n.spots.length > 0) > share('giant', (n) => n.spots.length > 0) * 2, 'VARIETY: cool ones are spotted');
  ok(share('giant', (n) => n.haloOut > 1.7) > share('cool', (n) => n.haloOut > 1.7) * 3, 'VARIETY: giants have the vast halos');
  ok(S.sunKind(0.1, 1, false) === 'cool' && S.sunKind(0.4, 1, false) === 'steady' && S.sunKind(0.9, 1, false) === 'bright' && S.sunKind(0.1, 1.8, false) === 'giant' && S.sunKind(0.9, 1.8, true) === 'dead', 'VARIETY: what it is decides which');
}

/* ---- COLOUR: its stone, its ring and its light all near its own colour */
{
  let worst = [0, ''];
  for (let h = 0; h < 360; h += 15) for (let n = 0; n < 6; n += 1) {
    const nature = S.makeNature(n * 13 + h, KINDS[1 + ((n + h / 15) % 4)]);
    const px = drawn(nature, { colour: wheel(h), glow: 0.55, r: 50 });
    const far = new Map();
    for (const v of px) { const at = v === 0 ? null : hueOf(v); if (at !== null) { const off = Math.abs(((at - h + 540) % 360) - 180); far.set(off, (far.get(off) ?? 0) + 1); } }
    for (const [off, cells] of far) if (cells > 6 && off > worst[0]) worst = [off, `a ${nature.marble} one of hue ${h}`];
  }
  ok(worst[0] <= 48, `COLOUR: nothing of a sun is far from its own colour (${worst[0].toFixed(0)} degrees at the most, ${worst[1]})`);
  const yellow = drawn(S.makeNature(5, 'steady'), { colour: wheel(58), glow: 0.55 });
  ok([...new Set(yellow)].every((v) => { const [r, g, b] = rgb(v); return v === 0 || Math.max(r, g, b) < 40 || g < r * 1.12; }), 'COLOUR: a yellow one is never olive');
}

/* ---- LIGHT: one smooth fall from the ball to the corners of the view */
{
  const list = Array.from({ length: 60 }, (_, n) => S.makeNature(n, KINDS[1 + (n % 4)]));
  let [drop, rise, holes, uneven, smooth] = [0, 0, 0, 0, 0];
  for (const nature of list.filter((one) => one.haloSteps === 0 && one.rings.every((ring) => ring.tilt === 1))) {
    smooth += 1;
    const r = 34;
    const px = drawn(nature, { r, glow: 0.55 });
    const bare = drawn(nature, { r });
    const [sum, n, all] = [new Float64Array(90), new Float64Array(90), []];
    for (let i = 0; i < px.length; i += 1) {
      const d = Math.hypot((i % W) + 0.5 - W / 2, Math.floor(i / W) + 0.5 - H / 2);
      if (d >= 89 || bare[i] !== 0) continue;
      const k = Math.floor(d);
      sum[k] += most(px[i]);
      n[k] += 1;
      if (d < r * 1.1 && px[i] === 0) holes += 1;
      if (nature.rays === 0 && d > r * 1.2 && d < r * 1.25) all.push(most(px[i]));
    }
    if (all.length > 0) uneven = Math.max(uneven, Math.max(...all) - Math.min(...all));
    let last = null;
    for (let k = Math.ceil(r * 0.85); k < 88; k += 1) {
      if (n[k] < 40) continue;
      const now = sum[k] / n[k];
      if (last !== null) {
        drop = Math.max(drop, (last - now) / 255);
        rise = Math.max(rise, (now - last) / 255);
      }
      last = now;
    }
  }
  ok(smooth > 10 && drop < 0.14, `LIGHT: no edge in it anywhere (${drop.toFixed(3)} of full from one cell out to the next, of ${smooth} suns)`);
  ok(rise < 0.02, `LIGHT: and it only falls (${rise.toFixed(3)})`);
  ok(holes === 0, `LIGHT: no gap between the ball, its ring and its halo (${holes} cells)`);
  ok(uneven < 60, `LIGHT: round, without rays (${uneven} between the cells of one circle)`);
  let glows = 0;
  for (const nature of list) {
    // (Against the same sky with no ball in it: the light of its own system.)
    const alone = new Uint32Array(W * H);
    B.bloomStart(W, H);
    B.bloomSun(still, W, H, 0, 0, 300 / 34, 15, 1, red, 0.9);
    B.bloomKeepNone(H);
    B.bloomDraw(alone, W, H, black, 1);
    const lit = around(drawn(nature, { r: 34, glow: 0.55 }), W / 2, H / 2, 35, 38)[0];
    if (lit > 60 && lit > around(alone, W / 2, H / 2, 35, 38)[0] + 15) glows += 1;
  }
  ok(glows === list.length, `LIGHT: every one of them shines (${glows} of ${list.length})`);
  // Rays: they fade to either side, with no straight cut down one.
  const rayed = list.filter((one) => one.rays > 4 && one.rings.every((ring) => ring.arcs === 0));
  let cut = 0;
  for (const nature of rayed) {
    const px = drawn(nature, { r: 34, glow: 0.55, w: 320, h: 320 });
    const round = Array.from({ length: 720 }, (_, n) => {
      let s = 0;
      for (let d = 52; d < 62; d += 1) s += most(px[Math.floor(160 + Math.sin((n / 360) * Math.PI) * d) * 320 + Math.floor(160 + Math.cos((n / 360) * Math.PI) * d)]);
      return s / 10;
    });
    for (let n = 0; n < 720; n += 1) cut = Math.max(cut, Math.abs(round[n] - round[(n + 1) % 720]));
  }
  ok(rayed.length > 10 && cut < 13, `LIGHT: rays fade to either side, none cut straight (${cut.toFixed(1)} of 255 in half a degree, of ${rayed.length})`);
  // A planet in front of its sun, and its night: as they were. GLOW at nothing: none.
  const nature = list.find((one) => one.haloOut > 1);
  const before = new Uint32Array(W * H);
  const dim = E.pixel(30, 30, 30);
  for (let y = -9; y <= 9; y += 1) for (let x = -9; x <= 9; x += 1) if (Math.hypot(x, y) < 9) before[(H / 2 + y) * W + W / 2 + 60 + x] = dim;
  const px = drawn(nature, { before, r: 40, glow: 0.55, keep: [W / 2 + 60.5, H / 2 + 0.5, 9.5] });
  ok(before.every((v, i) => v === 0 || px[i] === v || Math.hypot((i % W) - W / 2, Math.floor(i / W) - H / 2) < 60), 'LIGHT: a planet before it keeps its night');
  B.bloomStart(W, H);
  const none = new Uint32Array(W * H);
  S.drawMarble(none, W, H, W / 2, H / 2, 40, 0, red, white, 7, 5, nature);
  B.bloomKeepNone(H);
  B.bloomDraw(none, W, H, black, 1);
  ok(none.every((v, i) => v === 0 || Math.hypot((i % W) - W / 2, Math.floor(i / W) - H / 2) < 40 * 1.48), 'LIGHT: GLOW at nothing, no halo');
}

/* ---- BLOOM */
const camera = { x: 0, y: 0, z: 0, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, fx: 0, fy: 0, fz: 1, focal: 300 };
const glow = (suns, { px = new Uint32Array(W * H), keep = [], share = 1, lift = true } = {}) => {
  B.bloomStart(W, H);
  for (const [x, y, z, reach, colour, light = 0.9, radius = 1] of suns) B.bloomSun(camera, W, H, x, y, z, reach, radius, colour, light);
  B.bloomKeepNone(H);
  for (const [x, y, r] of keep) B.bloomKeep(W, H, x, y, r);
  B.bloomDraw(px, W, H, black, share, lift);
  return px;
};
/** The mean colour of a ring (or a patch) of a picture. */
function around(px, cx, cy, from, to) {
  const sum = [0, 0, 0];
  let n = 0;
  for (let i = 0; i < px.length; i += 1) {
    const d = Math.hypot((i % W) + 0.5 - cx, Math.floor(i / W) + 0.5 - cy);
    if (d < from || d >= to) continue;
    n += 1;
    rgb(px[i]).forEach((v, k) => (sum[k] += v));
  }
  return sum.map((v) => v / n);
}
{
  // In a system: all over the view, in its sun's own colour, strongest at the sun, and never near as bright as a sun.
  for (const [name, colour, mine, other] of [['red', red, 0, 2], ['blue', blue, 2, 0]]) {
    const px = glow([[0, 0, 30, 15, colour]]);
    const rings = [[0, 8], [14, 24], [36, 50], [70, 90]].map(([a, b]) => around(px, W / 2, H / 2, a, b)[mine]);
    ok(rings.every((v, n) => n === 0 || v < rings[n - 1] * 0.98), `BLOOM: strongest at the ${name} sun, and fading outward (${rings.map((v) => v.toFixed(0)).join(' ')})`);
    ok(rings[0] > 70 && rings[0] < 150, `BLOOM: bright by the ${name} sun, and no sun itself (${rings[0].toFixed(0)})`);
    const corner = around(px, 0, 0, 0, 40);
    ok(corner[mine] > 8, `BLOOM: the ${name} sun's colour right out to the corners (${corner[mine].toFixed(1)})`);
    ok(corner[mine] > corner[other] * 3, `BLOOM: and it is its own colour (${corner.map((v) => v.toFixed(1)).join(' ')})`);
    ok(new Set(px).size > 4 && new Set(px).size < 60, `BLOOM: in flat dithered steps (${new Set(px).size} tones)`);
  }
  // Looking away from it, from inside its system: still in its light; a sun far behind lights nothing.
  // Not one flat colour over the view: from close up, and from inside a system, it falls away to a dark sky; with the sun behind you, dark.
  for (const [z, what] of [[3.5, 'close up'], [9, 'inside its system']]) {
    // (As wide a view as the sky's own.)
    camera.focal = W * 0.55;
    const px = glow([[0, 0, z, 15, red]]);
    camera.focal = 300;
    const near = around(px, W / 2, H / 2, 0, 30)[0];
    const corner = around(px, 0, 0, 0, 26)[0];
    ok(near > 60 && corner < near * 0.45, `BLOOM: ${what}, hot at the sun and nearly dark in the corners (${near.toFixed(0)} to ${corner.toFixed(0)})`);
  }
  // Its sun gone off the side of the screen: its light still comes in from there (it never goes out all at once).
  camera.focal = W * 0.55;
  const side = glow([[9, 0, 0.5, 15, red]]);
  camera.focal = 300;
  ok(around(side, W, H / 2, 0, 30)[0] > 5 && around(side, 0, H / 2, 0, 30)[0] < 4, `BLOOM: with its sun off to the right, light comes in from the right (${around(side, W, H / 2, 0, 30)[0].toFixed(0)}, ${around(side, 0, H / 2, 0, 30)[0].toFixed(0)} on the left)`);
  ok(around(glow([[0, 0, -10, 15, red]]), W / 2, H / 2, 0, 80)[0] < 4, 'BLOOM: with its sun behind you, the sky is dark');
  // A colour's dark end: a yellow's is amber (much more red than green), never olive; and so on round the wheel.
  for (const [name, colour, held] of [['yellow', [240, 255, 0], ([r, g, b]) => r > g * 1.25 && b < r * 0.3], ['gold', [255, 200, 20], ([r, g, b]) => r > g * 1.5 && b < r * 0.3], ['green', [40, 255, 40], ([r, g, b]) => g > r * 2 && g > b], ['lime', [170, 255, 0], ([r, g, b]) => g > r * 1.5 && g > b * 2], ['cyan', [0, 230, 255], ([r, g, b]) => b > g * 1.3 && b > r * 2], ['pink', [255, 0, 255], ([r, g, b]) => b > r && r > g * 2], ['red', [255, 40, 30], ([r, g, b]) => r > g * 3 && r > b * 3]]) {
    const far = around(glow([[0, 0, 30, 15, E.pixel(...colour)]]), W / 2, H / 2, 60, 90);
    ok(held(far), `BLOOM: the ${name} one's dark end is its own (${far.map((v) => v.toFixed(0)).join(' ')})`);
  }
  ok(glow([[0, 0, -300, 15, red]]).every((v) => v === 0), 'BLOOM: a far sun behind lights nothing');
  // Two suns: each side its own, and both in between.
  const two = glow([[-14, 0, 60, 8, red], [14, 0, 60, 8, blue]]);
  const [left, middle, right] = [90, 160, 230].map((x) => around(two, x, H / 2, 0, 10));
  ok(left[0] > left[2] * 1.5 && right[2] > right[0] * 1.5 && middle[0] > 15 && middle[2] > 15, `BLOOM: two suns' colours meet (${[left, middle, right].map((c) => `${c[0].toFixed(0)}/${c[2].toFixed(0)}`).join(', ')})`);
  // From a neighbouring star: a patch of its colour, and no more.
  const away = glow([[0, 0, 220, 15, red]]);
  ok(around(away, W / 2, H / 2, 0, 5)[0] > 25, `BLOOM: from a neighbouring star it is a halo (${around(away, W / 2, H / 2, 0, 5)[0].toFixed(0)})`);
  ok(around(away, 0, 0, 0, 40)[0] < 3, 'BLOOM: and the rest of the sky is dark');
  const rolled = glow([[0, 0, 1500, 15, red]]);
  ok(around(rolled, W / 2, H / 2, 0, 4)[0] > 5, `BLOOM: from far up the galaxy, still a patch of colour (${around(rolled, W / 2, H / 2, 0, 4)[0].toFixed(0)})`);
  // A hundred suns together do not wash the sky out.
  ok(Math.max(...glow(Array.from({ length: 100 }, (_, n) => [n - 50, 0, 60, 15, white])).map(most)) < 200, 'BLOOM: a hundred suns together do not wash it out');
  // No jump as you fly: a little nearer, a little more.
  let jump = 0;
  let before = null;
  for (let z = 5; z < 400; z *= 1.02) {
    const now = around(glow([[0, 0, z, 15, red]]), W / 2, H / 2, 0, 200)[0];
    if (before !== null) jump = Math.max(jump, Math.abs(now - before) / Math.max(4, before));
    before = now;
  }
  ok(jump < 0.08, `BLOOM: no jump as you fly up to one (${jump.toFixed(3)} at the most)`);
  // What is drawn: a bright star as it was, a planet and its night as they were, a hole black; a faint dot never darker than the glow.
  const px = new Uint32Array(W * H);
  const dim = E.pixel(30, 30, 30);
  const [star, planet, hole, dot] = [80 * W + 100, 120 * W + 180, 60 * W + 200, 100 * W + 120];
  for (let y = -8; y <= 8; y += 1) for (let x = -8; x <= 8; x += 1) if (Math.hypot(x, y) < 8) {
    px[planet + y * W + x] = dim;
    px[hole + y * W + x] = black;
  }
  px[star] = white;
  px[dot] = dim;
  const was = px.slice();
  glow([[0, 0, 30, 15, red]], { px, keep: [[180.5, 120.5, 8.5], [200.5, 60.5, 8.5]] });
  let touched = 0;
  for (let i = 0; i < px.length; i += 1) if (was[i] !== 0 && i !== dot && px[i] !== was[i]) touched += 1;
  ok(touched === 0, `BLOOM: a star, a planet's night and a hole are left as they were (${touched} cells)`);
  ok(most(px[dot]) > 30 && most(px[dot]) >= most(px[dot + 1]), 'BLOOM: a faint dot is lit by it, never a dark speck on it');
  // Ten planets' dots along one row of the screen (a crowded heart): each keeps its own colour, and the faint dots between them are
  // lit like any other (a list of six spans to a row once ran its last ones together, leaving the sky between them unlit).
  {
    const row = new Uint32Array(W * H);
    const y = 150;
    const dots = Array.from({ length: 10 }, (_, k) => 40 + 12 * k);
    for (const x of dots) {
      row[y * W + x] = dim;
      row[y * W + x + 6] = dim;
    }
    glow([[0, 0, 30, 15, red]], { px: row, keep: dots.map((x) => [x + 0.5, y + 0.5, 0.8]) });
    const kept = dots.filter((x) => row[y * W + x] === dim).length;
    const lit = dots.filter((x) => most(row[y * W + x + 6]) > 30).length;
    ok(kept === 10 && lit === 10, `BLOOM: ten planet dots on a row keep their colour (${kept}) and the faint dots between them are lit (${lit})`);
  }
  const over = new Uint32Array(W * H).fill(dim);
  ok(glow([[0, 0, 30, 15, red]], { px: over, lift: false }).every((v) => v === dim), 'BLOOM: over the ground, nothing');
  ok(glow([[0, 0, 30, 15, red]], { share: 0 }).every((v) => v === 0), 'BLOOM: on the ground, none of it');
}

/* ---- SKY: in OMEGA's galaxies and nowhere else */
{
  const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
  palette.black = black;
  const V = K.parseValues(D.STARFIELD_PLUS_DEF, { ...D.STARFIELD_PLUS_OLD_DEFAULTS, dust: 0, moments: 0, music: 0, nebulae: 0, galaxy: 0, glow: 50, stars: 20, systems: 160, detail: 'low', afterglow: 0 });
  const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5 };
  const engine = ST.starfieldplusEngine;
  const shot = (state, values) => {
    const px = new Uint32Array(W * H);
    for (let n = 0; n < 3; n += 1) { px.fill(0); engine.render(state, values, px, palette, env); }
    return px;
  };
  for (const [name, make] of [['OMEGA', () => ST.newStars(W, H, { atlas: null })], ['STARFIELDPLUS', () => ST.newStars(W, H)]]) {
    for (const planet of [-1, 0]) {
      const state = make();
      const k = state.systems.findIndex((s) => s.planets.length > 2);
      ST.goTo(state, k, V, planet);
      for (let n = 0; n < 300; n += 1) engine.step(state, V, env, 1 / 60);
      if (planet >= 0) for (let n = 0; n < 4; n += 1) { engine.action(state, 'zoom-in', V, env); for (let m = 0; m < 20; m += 1) engine.step(state, V, env, 1 / 60); }
      if (planet >= 0) state.visit.heading = state.visit.yaw += 1.4;
      for (let n = 0; n < 30; n += 1) engine.step(state, V, env, 1 / 60);
      const on = shot(state, V);
      B.BLOOM.on = false;
      const off = shot(state, V);
      B.BLOOM.on = true;
      let filled = 0;
      for (let i = 0; i < on.length; i += 1) if (off[i] === 0 && on[i] !== 0) filled += 1;
      // The planet followed: its lit cells, and its night (the dark tone there is most of).
      let [bright, changed, lit, night, nightMoved] = [0, 0, 0, 0, 0];
      if (planet >= 0) {
        const disc = [];
        const [px0, py0, pr] = [state.pickX[planet], state.pickY[planet], state.pickR[planet] * 0.9];
        for (let i = 0; i < on.length; i += 1) if (off[i] !== 0 && Math.hypot((i % W) + 0.5 - px0, Math.floor(i / W) + 0.5 - py0) < pr) disc.push(i);
        const tones = new Map();
        for (const i of disc) if (most(off[i]) < 70) tones.set(off[i], (tones.get(off[i]) ?? 0) + 1);
        const dark = [...tones].sort((x, y) => y[1] - x[1])[0]?.[0];
        for (const i of disc) {
          if (off[i] === dark) { night += 1; nightMoved += rgb(on[i]).some((v, k) => Math.abs(v - rgb(off[i])[k]) > 5) ? 1 : 0; }
          if (most(off[i]) >= 128) lit += 1;
          if (most(off[i]) >= 128 && on[i] !== off[i]) bright += 1;
          if (most(off[i]) >= 128 && rgb(on[i]).some((v, k) => Math.abs(v - rgb(off[i])[k]) > 14)) changed += 1;
        }
      }
      if (name === 'OMEGA') {
        ok(filled > W * H * 0.4, `SKY: OMEGA's systems glow (${filled} cells, ${planet < 0 ? 'at the sun' : 'at a planet'})`);
        if (planet >= 0) ok(bright > 100, `SKY: and their planets take a little of it (${bright} cells)`);
        if (planet >= 0) ok(changed < lit * 0.2, `SKY: but keep their own colour (${changed} of ${lit} lit cells changed much)`);
        if (planet >= 0) ok(night > 50 && nightMoved === 0, `SKY: but not their nights (${nightMoved} of ${night} dark cells)`);
        const none = shot(state, { ...V, glow: 0 });
        B.BLOOM.on = false;
        const bare = shot(state, { ...V, glow: 0 });
        B.BLOOM.on = true;
        ok(none.every((v, i) => v === bare[i]), 'SKY: GLOW at nothing: none');
      } else ok(on.every((v, i) => v === off[i]), 'SKY: STARFIELDPLUS, frozen, has none of it, dot for dot');
    }
  }
}

/* ---- GALAXY: from outside, as it was before the bloom */
{
  const G = require(path.join(OUT, 'cyclical/galaxies.js'));
  const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
  palette.black = black;
  const V = K.parseValues(D.STARFIELD_PLUS_DEF, {});
  const env = { w: W, h: H, pointer: null, solids: [], random: () => 0.5 };
  const engine = ST.starfieldplusEngine;
  const home = G.enterGalaxy(G.HOME_SEED);
  const state = ST.newStars(W, H, { systems: home.systems, holes: home.holes, span: home.span, portrait: home.portrait, atlas: null });
  ST.goTo(state, 0, V, -1);
  for (let n = 0; n < 300; n += 1) engine.step(state, V, env, 1 / 60);
  const shot = (on) => {
    B.BLOOM.on = on;
    const px = new Uint32Array(W * H);
    for (let n = 0; n < 2; n += 1) { px.fill(0); engine.render(state, V, px, palette, env); }
    B.BLOOM.on = true;
    return px;
  };
  const near = unlike(shot(true), shot(false));
  for (let i = 0; i < 24 + GULF_NOTCHES; i += 1) {
    engine.action(state, 'zoom-out', V, env);
    for (let n = 0; n < 30; n += 1) engine.step(state, V, env, 1 / 60);
  }
  for (let n = 0; n < 200; n += 1) engine.step(state, V, env, 1 / 60);
  ok(near > 1000, `GALAXY: in a system it glows (${near} cells)`);
  ok(state.outer.p > 0.55, `GALAXY: (the check did fly out: ${state.outer.p})`);
  // The far stars come up over the first pictures of a new spot (LIVING SKY part 3, a step a picture): let them arrive, or the
  // two pictures differ by the stars still coming, bloom or no bloom (2026-12-12: 138 cells cold, 0 once arrived).
  for (let n = 0; n < 60; n += 1) shot(true);
  const far = unlike(shot(true), shot(false));
  ok(far === 0,`GALAXY: from outside, as it was, dot for dot (${far} cells differ)`);
}


/* ---- the planted faults */
const FAULTS = [
  { name: 'grain instead of flat pieces', file: 'suns.js', from: /return ramp\[seen >= 16/, to: 'return ramp[Math.random() < 0.5 ? 9 : seen >= 16', red: 'MARBLE' },
  { name: 'a football of many panes', file: 'suns.js', from: /4 \+ Math\.floor\(random\(\) \* 5\)/, to: '150', red: 'MARBLE', also: [[/marble === 'slabs' [?] 0[.]3 : 0[.]12/, '0.02']] },
  { name: 'a flat disc, no ball', file: 'suns.js', from: /let t = lights\[at\]/, to: 'let t = 9.6', red: 'MARBLE' },
  { name: 'a sun that never moves', file: 'suns.js', from: /const turn = nature\.shift \+ clock \* nature\.speed;/, to: 'clock = 0; const turn = nature.shift;', red: 'MARBLE' },
  { name: 'one that boils', file: 'suns.js', from: /const turn = nature\.shift \+ clock \* nature\.speed;/, to: 'const turn = nature.shift + clock * 40 * nature.speed;', red: 'MARBLE' },
  { name: 'every sun the same', file: 'suns.js', from: /let stirred = Math\.imul\(Math\.floor\(seed\)/, to: 'let stirred = Math.imul(7', red: 'VARIETY' },
  { name: 'neighbours alike (the number not stirred)', file: 'suns.js', from: /const random = \(0, universe_1\.seeded\)\(\(stirred \^ \(stirred >>> 16\)\) >>> 0\);/, to: 'const random = (0, universe_1.seeded)(Math.floor(seed / 4));', red: 'VARIETY' },
  { name: 'every one slabs', file: 'suns.js', from: /const marble = pick\([^;]*;/, to: "const marble = 'slabs'; random();", red: 'VARIETY' },
  { name: 'no rings', file: 'suns.js', from: /for \(const ring of nature\.rings\)/, to: 'for (const ring of [])', red: 'MARBLE' },
  { name: 'a second colour from across the wheel', file: 'suns.js', from: /between\(17, 26\)/, to: 'between(80, 120)', red: 'COLOUR' },
  { name: 'flames flat orange, whatever the sun', file: 'suns.js', from: /const deep = \(0, bloom_1\.deepOf\)\(colour\);/, to: 'const deep = 0xff0090ff;', red: 'COLOUR' },
  { name: 'a halo with a hard edge', file: 'bloom.js', from: /const smooth = \(1 - u\) \*\* falls;/, to: 'const smooth = u < 1 ? 0.6 : 0;', red: 'LIGHT' },
  { name: 'no halo', file: 'bloom.js', from: /\n    halos\.push\(halo\);/, to: '', red: 'LIGHT' },
  { name: 'rays cut in wedges', file: 'bloom.js', from: /\* rays \+ 0\.5\) % rays/, to: '* rays) % rays', red: 'LIGHT' },
  { name: 'a planet before its sun lit by the halo', file: 'bloom.js', from: /\(was & 0x808080\) !== 0 \|\| isKept\(x, y\)\)\)\s*continue;/, to: 'false)) continue;', red: 'LIGHT' },
  { name: 'GLOW at nothing, and still a halo', file: 'suns.js', from: /if \(glow > 0\) \{/, to: 'if (true) { glow = 0.5;', red: 'LIGHT' },
  { name: 'the galaxy from outside glowing', file: 'sim.js', from: /airy > 0 && wave < 1;/, to: 'airy > 0;', red: 'GALAXY', also: [[/\* \(1 - wave\) \*/, '*']] },
  { name: 'the glow in white, not its own colour', file: 'bloom.js', from: /const deep = deepOf\(colour\);/, to: 'colour = 0xffffffff; const deep = colour;', red: 'BLOOM' },
  { name: 'the glow as bright as the sun', file: 'bloom.js', from: /Math\.min\(MOST, top/, to: 'Math.max(0, 3 * top', red: 'BLOOM', also: [[/Math[.]min[(]MOST, top/, 'Math.max(0, 3 * top']] },
  { name: 'the glow only close round the sun', file: 'bloom.js', from: /const PARTS = \[NEAR, WIDE, CORE\]/, to: 'const PARTS = [CORE, CORE, CORE]', red: 'BLOOM' },
  { name: 'a patch of sky only, even inside a system', file: 'bloom.js', from: /const far = out > a \* 4;/, to: 'const far = true;', red: 'BLOOM' },
  { name: 'no halo from a neighbouring star', file: 'bloom.js', from: /if \(bright <= least\)/, to: 'if (bright <= least || out > 150)', red: 'BLOOM' },
  { name: "a planet's night lit by it", file: 'bloom.js', from: /if \(!lifts \|\| whole === 0 \|\| \(was & 0x808080\) !== 0 \|\| isKept\(x, y\)\)/, to: 'if (!lifts || whole === 0 || (was & 0x808080) !== 0)', red: 'BLOOM' },
  { name: 'a planet dot keeping the rest of its row dark', file: 'bloom.js', from: /kept\.fill\(1, y \* w \+ from, y \* w \+ to \+ 1\);/, to: 'kept.fill(1, y * w + from, y * w + w);', red: 'BLOOM' },
  { name: 'stars washed out by it', file: 'bloom.js', from: /if \(!lifts \|\| whole === 0 \|\| \(was & 0x808080\) !== 0 \|\| isKept\(x, y\)\)\s*continue;/, to: '', red: 'BLOOM' },
  { name: 'STARFIELDPLUS glowing too', file: 'sim.js', from: /const blooming = bloom_1\.BLOOM\.on && state\.features\.omega === true/, to: 'const blooming = bloom_1.BLOOM.on', red: 'SKY' },
  { name: 'GLOW at nothing, and still a glow', file: 'sim.js', from: /=== true && glow > 0 && airy > 0/, to: '=== true && airy > 0', red: 'SKY', also: [[/Math\.min\(1, glow \* 1\.8\)/, '1']] },
  { name: 'the planets not lit by it', file: 'sim.js', from: /const SUN_TINT = 0\.03;/, to: 'const SUN_TINT = 0;', red: 'SKY', also: [[/if \(blooming && world === null/, 'if (false && world === null']] },
  { name: 'the planets painted in it', file: 'sim.js', from: /const SUN_TINT = 0\.03;/, to: 'const SUN_TINT = 0.18;', red: 'SKY' },
  { name: 'the glow a flat filter close up', file: 'bloom.js', from: /Math\.max\(part\.within \* out, radius\)/, to: '9e9', red: 'BLOOM' },
  { name: 'a yellow gone olive', file: 'bloom.js', from: /const deep = deepOf\(colour\);/, to: 'const deep = colour;', red: 'BLOOM' },
];
if (process.argv.includes('--mutants')) {
  const { spawnSync } = require('node:child_process');
  let missed = 0;
  for (const fault of FAULTS.filter((one) => one.name.includes(process.env.ONLY ?? ""))) {
    const dir = path.join(__dirname, 'omega-suns-mutant');
    fs.cpSync(ROOT, dir, { recursive: true });
    const file = path.join(dir, 'backdrops/starfieldplus', fault.file);
    let text = fs.readFileSync(file, 'utf8');
    for (const [from, to] of [[fault.from, fault.to], ...(fault.also ?? [])]) {
      if (!from.test(text)) throw new Error(`nothing to plant "${fault.name}" in`);
      text = text.replace(from, () => to);
    }
    fs.writeFileSync(file, text);
    const run = spawnSync(process.execPath, [__filename, dir], { encoding: 'utf8' });
    const caught = run.status !== 0 && run.stderr.includes(`${fault.red}:`);
    if (!caught) missed += 1;
    console.log(`  fault "${fault.name}": ${caught ? 'CAUGHT' : 'MISSED'} ${caught ? '' : run.stderr.slice(0, 300)}`);
  }
  if (missed > 0) bad.push(`${missed} planted faults missed`);
}

if (bad.length > 0) {
  console.error(`${bad.length} of ${count} failed:\n${bad.join('\n')}`);
  process.exit(1);
}
console.log(`OMEGA's suns and their bloom: ${count} held`);
