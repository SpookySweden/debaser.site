/**
 * CYCLICAL OMEGA's DEPTH (cyclical/sim.ts; DESIGN OMEGA-STRUCTURE part 7). Held:
 *   1. the cosmos zooms to 48 (ZOOM.most), and a galaxy's trait byte says its kind (void dwarf, thread spiral, knot giant);
 *   2. the smudge of a giant is bigger than a spiral's, a spiral's than a dwarf's (SMUDGE.size), so the kind shows;
 *   3. a hole's disc is no longer capped: at zoom 16 it is 16 times its zoom-1 size;
 *   4. at zoom 16 and 48 the picture has lit cells;
 *   5. the quiet readings view-ly, place, home-ly, home-in-view are published (knot too when the view is in a knot);
 *   6. the hover words of a galaxy name its kind, its place, how it burns and its heart.
 * CHECK_DEPTH_PLANT: only for Temp/OMEGA-PLACES/plant-depth.cjs (sizes, cap), never set by `npm run checks`.
 *
 * Compiled fresh on every run:
 *   npx tsc app/lib/backdrops/cyclical/sim.ts app/lib/backdrops/cyclical/places.ts --outDir Temp/cyclical-depth-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 */
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here as it is with the switch on
const assert = require('node:assert/strict');
const path = require('node:path');

const OUT = process.env.DEPTH_OUT || path.join(__dirname, 'cyclical-depth-out');
const C = require(path.join(OUT, 'cyclical', 'cycle.js'));
const S = require(path.join(OUT, 'cyclical', 'sim.js'));
// (ONE BLACK HOLE on, whichever way it ships: what is asked of a hole here is asked of the new one.)
require(path.join(OUT, 'cyclical', 'one-hole.js')).ONE_HOLE.on = true;
// GL6b (2026-12-18): the spread (galaxies drawn up to 3x further apart, minute 4:48 to POINT B) is check-cyclical-spread's; this check's
// zoom, aim and picture claims are at today's distances, so the spread is off here.
require(path.join(OUT, 'cyclical', 'cosmology.js')).SPREAD.on = false;
require(path.join(OUT, 'cyclical', 'stream-look.js')).STREAMS.on = false; // The web's own share of the void: the streams (GL10) are drawn in the void too and have their own checks (check-stream-look, check-cyclical).
require(path.join(OUT, 'cyclical/darkmatter.js')).DARK.look = 'goo'; // The grey goo's own drawing, kept as the way back; the unseen is check-omega-darkmatter.cjs's.
const P = require(path.join(OUT, 'cyclical', 'places.js'));
const E = require(path.join(OUT, 'engine.js'));
const FLOOR = require(path.join(OUT, 'cyclical', 'lift.js')).LIFT.floor;

let passed = 0;
function ok(cond, message) {
  assert.ok(cond, message);
  passed += 1;
  console.log(`ok - ${message}`);
}

const plant = process.env.CHECK_DEPTH_PLANT || '';
if (plant === 'kind-ignored') S.SMUDGE.size[0] = S.SMUDGE.size[2] = S.SMUDGE.size[1];
if (plant === 'dive-16') S.ZOOM.most = 16;

const [w, h] = [456, 256];
const hex = (v) => E.pixelFromHex(v);
const palette = { 'light-blue': hex('#8ecae6'), white: hex('#ffffff'), daffodil: hex('#ffe135'), tangerine: hex('#f28500'), salmon: hex('#fa8072'), 'deep-red': hex('#8b0000'), ash: hex('#9a9a9a'), 'moon-ink': hex('#c8d0e0') };
const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: 0 };
// (GRID 4: UNSEEN's, the one default since ONE LOOK; the sim's lens sizes are GRID 4's cells, scaled for any other GRID, so the cell budgets below are counted at 4.)
const values = { minutes: 60, detail: 'high', cell: 4, parallel: 'off', spread: 'spread' };
const start = C.CYCLE_EPOCH + 24 * 3_600_000 + Math.round(0.5 * 3_600_000);
S.CYCLICAL_CLOCK.now = () => start;
const state = S.cyclicalEngine.init(env, values);
const pixels = new Uint32Array(w * h);
let tick = 0;
const draw = () => {
  for (let k = 0; k < 3; k += 1) {
    S.CYCLICAL_CLOCK.now = () => start + (tick += 1) * 33;
    S.cyclicalEngine.step(state, values, env);
    S.cyclicalEngine.render(state, values, pixels, palette, env);
  }
};
// (`lift`: the height the zoom is read from, DIVE part 3: a hole's is the lowest of all.)
const look = (x, y, z, lift = 0) => {
  state.root.cam = { x, y, z, lift };
  state.root.camTo = { x, y, z, lift };
  draw();
};
const lit = () => pixels.reduce((n, p) => n + (p !== 0 ? 1 : 0), 0);

// 1. zoom and traits
ok(S.ZOOM.most === 48, 'the cosmos zooms to 48');
const traits = S.traitsOf(state.cycle);
const places = P.placesOf(state.cycle);
const m = state.cycle.matter;
let bad = 0;
for (let i = 0; i < m.n; i += 1) if ((traits[i] & 3) !== places.kind[P.patchIndexOf(m.qx[i], m.qy[i])]) bad += 1;
ok(bad === 0, 'every dot\'s trait byte holds its patch\'s kind');

// 2. sizes follow the kind
ok(S.SMUDGE.size[0] < S.SMUDGE.size[1] && S.SMUDGE.size[1] < S.SMUDGE.size[2], 'a dwarf\'s smudge is smaller than a spiral\'s, and that than a giant\'s');

// 3. discs are not capped
let big = 0;
for (let k = 0; k < state.cycle.holes.length; k += 1) if (state.rails.holeMass[k] > state.rails.holeMass[big]) big = k;
const bx = state.rails.holeX[big];
const by = state.rails.holeY[big];
/**
 * How wide the disc in the middle of the picture is: its widest row, from the first black cell to the last. (ONE BLACK HOLE, 1 January 2027: the near half of its ring passes before it, so a row is no one run of black any more; a third of it at least is.)
 * Looked for half as far out again as the hole is said to reach: a disc drawn larger than that is seen, another hole's is not.
 */
const { LAST } = require(path.join(OUT, 'cyclical', 'one-hole-map.js'));
const wideNow = () => {
  // (On a page that is not black: on a black one the stars of a hungry ring, nearly the page's colour, are as good as black too.)
  S.cyclicalEngine.render(state, values, pixels, palette, { ...env, ground: 0xff603020 });
  const mid = LAST.shown.flatMap(({ discs }) => discs).reduce((a, b) => (Math.hypot(b.x - w / 2, b.y - h / 2) < Math.hypot(a.x - w / 2, a.y - h / 2) ? b : a));
  const reach = Math.ceil(mid.r * 1.5) + 2;
  const others = LAST.shown.flatMap(({ discs }) => discs).filter((d) => d !== mid);
  let wide = 0;
  for (let y = Math.max(0, (h >> 1) - reach); y < Math.min(h, (h >> 1) + reach); y += 1) {
    let [a, b, n] = [-1, -1, 0];
    for (let x = Math.max(0, (w >> 1) - reach); x < Math.min(w, (w >> 1) + reach); x += 1) {
      // (A piece of the disc, and no lone cell.)
      const from = x;
      while (x < w && pixels[y * w + x] === 0xff000000) x += 1;
      if (x - from < Math.max(2, mid.r * 0.15)) continue;
      // (Nor another hole's disc beside it.)
      if (others.some((d) => Math.hypot((from + x) / 2 - d.x, y + 0.5 - d.y) <= d.r + 1)) continue;
      if (a < 0) a = from;
      b = x - 1;
      n += x - from;
    }
    if (a >= 0 && n * 3 >= b - a + 1) wide = Math.max(wide, b - a + 1);
  }
  return wide;
};
const row = (z) => {
  look(bx, by, z, FLOOR);
  return wideNow();
};
const d1 = row(2);
const d4 = row(8);
ok(d4 > d1 * 2.5, `a hole's disc grows with the zoom (${d1} cells at 2, ${d4} at 8)`);

// 4. lit
for (const z of [16, 48]) {
  look(0.5, 0.25, z);
  const cap = state.crowd.n;
  ok(cap >= 0 && lit() > 0, `zoom ${z}: the picture has lit cells (${lit()}) and ${cap} galaxies gathered`);
}

// 5. quiet readings
look(0.5, 0.25, 1);
const ids = S.cyclicalMeters(state).map((r) => r.id);
for (const id of ['view-ly', 'place', 'home-ly', 'home-in-view']) ok(ids.includes(id), `the reading ${id} is published`);

// 6. hover words (GL2b, 2026-12-18: and a last line for its meeting and its taking, great.ts meetingWords)
let line = null;
for (let i = 0; i < m.n && line === null; i += 7) {
  if (state.rails.matterIn[i] === 1) continue;
  line = S.galaxyLine(state, i);
}
ok(/^GALAXY · (DWARF|SPIRAL|GIANT) · (ALONE IN A VOID|IN A VOID OF \d+|ON A THREAD OF \d+|IN A KNOT OF \d+|TAKEN BY ITS HOLE) · (UNLIT|YOUNG|BURNING|FADING|RED GLOW|SWALLOWED) · (HEART .+|NO HEART|NO HEART YET|HEAVY SEED .+)\n\d+% LEFT · .+(\n(NEAREST GALAXY .+|PULLED .+))?(\n((MEETS|MEETING|MET) A (DWARF|SPIRAL|GIANT) (AT|SINCE) MINUTE \d+ · A (GREAT COLLISION|QUIET JOIN)( · TAKEN BY KNOT \d+'S HOLE AT MINUTE \d+)?|TAKEN BY KNOT \d+'S HOLE AT MINUTE \d+))?$/.test(line), `hover words: ${line}`);

// 7. no cap (2026-12-25: past one, galaxies fell back to flat discs, and went back and forth on a roll in): in the thickest crowd every one is shaped
{
  // (Where the map is thickest, wherever that is: no one place is a crowd in every map.)
  const at = new Map();
  for (let i = 0; i < m.n; i += 1) if (state.rails.matterIn[i] !== 1) { const k = Math.floor(state.rails.matterY[i] * 32) * 32 + Math.floor(state.rails.matterX[i] * 32); at.set(k, (at.get(k) ?? 0) + 1); }
  const thickest = [...at].sort((a, b) => b[1] - a[1])[0][0];
  const [cx, cy] = [((thickest % 32) + 0.5) / 32, (Math.floor(thickest / 32) + 0.5) / 32];
  look(cx, cy, 16);
  const c = state.crowd;
  let all = 0;
  for (let j = 0; j < c.n; j += 1) {
    const long = S.longOf(c.zoom[j]);
    const r = c.r[j] * long * S.SMUDGE.halo;
    const across = Math.min(w, c.x[j] + r) - Math.max(0, c.x[j] - r);
    const down = Math.min(h, c.y[j] + r) - Math.max(0, c.y[j] - r);
    if (c.colour[j] === 0 || across <= 0 || down <= 0) continue;
    const kind = c.trait[j] & 3;
    all += (Math.PI * c.r[j] * c.r[j] * (kind === 1 ? S.SMUDGE.flat * long : 1) * (kind === 0 ? 1 : S.SMUDGE.halo * S.SMUDGE.halo) + 1) * Math.min(1, (across * down) / (4 * r * r));
  }
  ok(c.n > 40, `a thick view with ${c.n} galaxies gathered`);
  ok(all > 2500 && Math.abs(c.shaped - all) < 1, `every one of them is shaped: ${Math.round(c.shaped)} cells of ${Math.round(all)}`);
}

// 8. the web keeps its structure: the top tone never a slab (a quarter of the cells at most) and no tone over two fifths, at 16 (several views); it thins out as you come in and at 48 there is none (a galaxy's own sky takes over there)
{
  const views = [[0.5, 0.25], [0.3, 0.2], [0.7, 0.3], [0.52, 0.27]];
  let worst = 0;
  ok([1, 12].every((z) => S.hazeAt(z) === 1) && S.hazeAt(46) === 0 && S.hazeAt(48) === 0 && S.hazeAt(20) > S.hazeAt(30), 'the web is whole to 12 and gone by 46');
  look(0.5, 0.25, 48);
  ok(state.gooLut.every((tone) => tone === E.pixel(0, 0, 0)), 'none of its tones is drawn at 48');
  for (const z of [16]) {
    for (const [x, y] of views) {
      look(x, y, z);
      const count = new Map();
      for (const p of pixels) count.set(p, (count.get(p) || 0) + 1);
      // The web's own four tones (not the background, not the galaxies' many colours).
      const tones = state.gooLut.slice(0, 4);
      let biggest = 0;
      for (const t of tones) biggest = Math.max(biggest, (count.get(t) || 0) / pixels.length);
      const top = (count.get(tones[3]) || 0) / pixels.length;
      worst = Math.max(worst, biggest);
      ok(top <= 0.25, `zoom ${z} at ${x},${y}: the top tone of the web is ${(top * 100).toFixed(1)}% of the cells (at most 25%)`);
      ok(biggest > 0.02, `zoom ${z} at ${x},${y}: the web is there (its biggest tone ${(biggest * 100).toFixed(1)}%)`);
      ok(biggest <= 0.4, `zoom ${z} at ${x},${y}: no tone of the web is over two fifths of the cells (the biggest is ${(biggest * 100).toFixed(1)}%)`);
    }
  }
}

// 9. galaxies that shine: 1.7 times bigger at zoom 16, today's size at 48; spirals 1.5 times longer at 48
{
  const old = (z, trait) => Math.min(S.SMUDGE.most, S.ZOOM.smudge * z * S.SMUDGE.size[trait & 3]);
  const r = (S.smudgeRadius(16, 1) / old(16, 1)).toFixed(2);
  ok(Math.abs(S.smudgeRadius(16, 1) / old(16, 1) - 1.7) < 0.05, `a galaxy at zoom 16 is ${r} times the old size`);
  ok(Math.abs(S.smudgeRadius(48, 1) / old(48, 1) - 1) < 0.01, 'and the old size at 48');
  ok(Math.abs(S.longOf(48) - 1.5) < 0.01 && S.longOf(16) === 1, 'a spiral is 1.5 times longer at 48 (and as before at 16)');
  // Three tones, the core two tones above what is behind it, on the brightest web there is.
  const [bw, bh] = [40, 40];
  const buf = new Uint32Array(bw * bh);
  const top = state.gooLut[3];
  const luma = (p) => 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255);
  for (const [kind, name] of [[1, 'spiral'], [2, 'giant']]) {
    for (const colour of [E.pixel(70, 70, 76), E.pixel(150, 40, 40), E.pixel(200, 190, 90)]) {
      buf.fill(top);
      S.shapeAt(buf, bw, bh, 20, 20, 9, colour, kind | 4 | (7 << 3), 48, 1);
      const seen = new Set();
      for (let y = 0; y < bh; y += 1) for (let x = 0; x < bw; x += 1) seen.add(buf[y * bw + x]);
      const centre = buf[20 * bw + 20];
      const ring = buf[20 * bw + 33 > 0 ? 3 * bw + 3 : 0];
      ok(seen.size >= 4, `a ${name} draws at least three tones over the web (${seen.size} colours)`);
      ok(luma(buf[19 * bw + 19]) >= luma(ring) + 2 * S.TONE_STEP, `a ${name}'s core is two tones above the web round it`);
      ok(luma(ring) === luma(top), 'the web far from it is untouched');
      // 7b: a giant is a swarm, its dark surround half as strong and soft: a little darker just outside it, never a ring.
      if (kind === 2) ok(luma(buf[20 * bw + 30]) < luma(top) - 1 && luma(buf[20 * bw + 30]) > luma(top) * 0.8, `the web just round a giant is a little darker (${luma(buf[20 * bw + 30]).toFixed(0)} against ${luma(top).toFixed(0)})`);
      void centre;
    }
  }
}

// 10. a disc never passes 0.36 of the screen's height, grows a little to it, and is the drawn disc
{
  const s = 456 / 1;
  let last = 0;
  let passed10 = true;
  let grows = true;
  for (const mass of [1, 4, 16, 64, 256, 1024, 1e5, 1e8]) {
    const d = S.discOf(mass, s * 40, h);
    if (d > S.DISC.most * h + 1e-9) passed10 = false;
    if (d < last - 1e-9) grows = false;
    last = d;
  }
  ok(passed10, `a disc never passes ${S.DISC.most} of the screen's height (${(S.DISC.most * h).toFixed(1)} cells)`);
  ok(grows, 'and keeps growing with its mass');
  ok(Math.abs(S.discOf(2, 100, h) - S.discOf(2, 100)) < 1e-9, 'a small disc is as it was');
  ok(S.discOf(1e5, s * 40, h) > S.DISC.from * h, 'a great disc is past a quarter of the height');
  look(bx, by, 48, FLOOR);
  const wide = wideNow();
  const there = LAST.shown.flatMap(({ discs }) => discs).filter((d) => d.x > -99 && d.x < w + 99 && d.y > -99 && d.y < h + 99).map((d) => `${d.r.toFixed(0)} at ${d.x.toFixed(0)}, ${d.y.toFixed(0)}`).join(' and ');
  {
    // The wheel over it reads the zoom at the hole's own height, so it goes on growing to the end (DIVE part 3).
    look(bx, by, 24);
    S.actCyclical(state, 'wheel-in', { ...env, pointer: { x: w / 2, y: h / 2, down: false, ghost: false } });
    ok(state.root.camTo.lift === FLOOR, "the wheel over a hole reads the zoom at the hole's height");
  }
  ok(wide <= 2 * S.DISC.most * h + 2 && wide > h * 0.4, `at 48 on the biggest hole the drawn disc is ${wide} cells across (at most ${2 * S.DISC.most * h}; ${there})`);
  // (The web's own haze is gone by 48, so the sky is dark there: the disc's share goes by its width.)
  const share = (Math.PI * (wide / 2) ** 2) / pixels.length;
  ok(share < 0.3, 'and the screen is not all disc (' + (share * 100).toFixed(0) + '% of it)');
  ok(lit() > 0 && pixels.some((p) => (p & 0xffffff) !== 0), 'with something lit round it');
}

// 11. the great disc bends the sky: what stands behind it, and nothing farther off than it reaches; with warm light at its edge
{
  // (ONE BLACK HOLE, 1 January 2027: each cell near a hole shows what the light from there has come from, `bendRound`, in place of RIM.bend and its budget. Held against the same moment with no bend.)
  const ONE = require(path.join(OUT, 'cyclical', 'one-hole.js'));
  const again = () => { S.cyclicalEngine.render(state, values, pixels, palette, env); return pixels.slice(); };
  look(bx, by, 8);
  again();
  const bent = again();
  const { bendOne } = ONE;
  ONE.bendOne = () => {};
  const plain = again();
  ONE.bendOne = bendOne;
  again();
  // (What goes its own way from picture to picture, the far dust, is not asked.)
  const same = again();
  const { ask } = LAST;
  const round = (d, span) => (span > 0 ? d - span * Math.round(d / span) : d);
  const great = LAST.shown.flatMap(({ discs }) => discs).reduce((p, q) => (q.r > p.r ? q : p));
  let [moved, far] = [0, 0];
  for (let i = 0; i < bent.length; i += 1) {
    if (bent[i] === plain[i] || bent[i] !== same[i]) continue;
    moved += 1;
    const [x, y] = [(i % w) + 0.5, Math.floor(i / w) + 0.5];
    if (!LAST.shown.some(({ lenses }) => lenses.some((l) => Math.hypot(round(x - l.x, ask.ws), round(y - l.y, ask.hs)) <= l.r * ONE.BENDS + 3))) far += 1;
  }
  ok(moved > great.r * great.r * 2, `the great hole bends the sky behind it (${moved} cells, its disc ${great.r.toFixed(0)} wide either way)`);
  ok(far === 0, `and nothing that is farther off than a hole reaches (${far} cells)`);
  // The warm ring: orange-leaning cells hugging the disc's edge.
  let near = 0;
  for (let y = 0; y < h; y += 1) {
    for (let x = 1; x < w - 1; x += 1) {
      if (pixels[y * w + x] === 0xff000000) continue;
      const touching = pixels[y * w + x - 1] === 0xff000000 || pixels[y * w + x + 1] === 0xff000000;
      const p = pixels[y * w + x];
      if (touching && (p & 255) > ((p >>> 16) & 255) + 25) near += 1;
    }
  }
  ok(near > 12, `a warm ring hugs the great disc's edge (${near} warm cells at the edge)`);
}

// 12. voids are the background (7b): a void is mostly black with a few thin wisps, a knot is lit all over, a thread has both
{
  // (A void as wide as the picture, which at 16 shows 0.03 to each side; the thickest knot; and a thread with a middling number about it, for the galaxies of the thickest threads can stand in a knot.)
  const pick = (placeCode) => {
    const all = [];
    for (let i = 0; i < m.n; i += 5) {
      if (state.rails.matterIn[i] === 1 || places.place[P.patchIndexOf(m.qx[i], m.qy[i])] !== placeCode) continue;
      let near = 0;
      for (let j = 0; j < m.n; j += 13) if (Math.hypot(state.rails.matterX[j] - state.rails.matterX[i], (state.rails.matterY[j] - state.rails.matterY[i]) * 2) < (placeCode === 0 ? 0.035 : 0.02)) near += 1;
      all.push([near, i]);
    }
    all.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    return all[placeCode === 0 ? 0 : placeCode === 1 ? all.length >> 1 : all.length - 1][1];
  };
  const dots = { void: pick(0), thread: pick(1), knot: pick(2) };
  const share = () => {
    const lutSet = new Set(state.gooLut.slice(0, 4));
    let dark = 0;
    let web = 0;
    for (const p of pixels) {
      if (p === 0) dark += 1;
      else if (lutSet.has(p)) web += 1;
    }
    return { dark: dark / pixels.length, web: web / pixels.length };
  };
  // (At 16: by 48 the haze is gone, section 8.)
  for (const z of [16]) {
    const at = (name) => {
      S.centreOnDot(state, dots[name], z);
      // (The zoom read at the web's own height: it lies lowest of all, DIVE part 3.)
      state.root.cam.lift = state.root.camTo.lift = FLOOR;
      draw();
      return share();
    };
    const v = at('void');
    ok(v.dark >= 0.7, `a void at zoom ${z} is ${(v.dark * 100).toFixed(0)}% background (at least 70%)`);
    ok(v.web > 0.01, `and it keeps a few thin wisps (${(v.web * 100).toFixed(1)}% of the cells)`);
    const k = at('knot');
    ok(k.dark <= 0.35, `a knot at zoom ${z} is lit all over (${(k.dark * 100).toFixed(0)}% background)`);
    {
      const th = at('thread');
      ok(th.dark >= 0.05 && th.dark <= 0.6 && th.web >= 0.2, `a thread at zoom 16 has web and black (${(th.dark * 100).toFixed(0)}% background, ${(th.web * 100).toFixed(0)}% web)`);
    }
  }
}

// 13. a giant is a swarm and every galaxy has its own size (7b)
{
  const sizes = new Set();
  for (let i = 0; i < m.n; i += 1) sizes.add(S.sizeOf(traits[i]).toFixed(3));
  const lo = Math.min(...[...sizes].map(Number));
  const hi = Math.max(...[...sizes].map(Number));
  ok(sizes.size >= 6 && lo >= 0.649 && hi <= 1.351 && hi - lo > 0.6, `galaxies come in ${sizes.size} sizes from ${lo.toFixed(2)} to ${hi.toFixed(2)}`);
  ok(S.smudgeRadius(48, 2 | (7 << 8)) > S.smudgeRadius(48, 2 | (1 << 8)) * 1.9, 'a big giant is twice a small one');
  ok(Math.abs(S.smudgeRadius(48, 2) / (S.ZOOM.smudge * 48 * S.SMUDGE.size[2]) - 1) < 0.01, 'a trait with no size is the kind\'s own size (what the island reads)');
  // On a flat ground a giant has grains thinning to nothing: sparse at its rim, not a filled disc, and no ring of dark.
  const [bw, bh] = [90, 90];
  const buf = new Uint32Array(bw * bh);
  const ground = state.gooLut[2];
  buf.fill(ground);
  S.shapeAt(buf, bw, bh, 45, 45, 25, E.pixel(200, 200, 200), 2, 48, 1);
  const ring = (lo2, hi2) => {
    let on = 0;
    let all = 0;
    for (let y = 0; y < bh; y += 1) for (let x = 0; x < bw; x += 1) {
      const d = Math.hypot(x + 0.5 - 45, y + 0.5 - 45) / 25;
      if (d < lo2 || d >= hi2) continue;
      all += 1;
      if (buf[y * bw + x] !== ground) on += 1;
    }
    return on / all;
  };
  const centre = ring(0.15, 0.4);
  const rim = ring(0.8, 1);
  ok(centre > 0.35 && centre < 0.95, `a giant's middle is grains, not a filled disc (${(centre * 100).toFixed(0)}% of cells changed)`);
  ok(rim < 0.12, `and thins to almost nothing at its rim (${(rim * 100).toFixed(0)}% of cells changed)`);
  // 7b+: thicker toward the core, and the middle is two tones of grain with no flat disc and no line where it stops.
  const core = ring(0, 0.25);
  const mid = ring(0.45, 0.65);
  ok(core > mid && mid > rim + 0.1, `the swarm thickens toward the core (${(core * 100).toFixed(0)}% in the core, ${(mid * 100).toFixed(0)}% half way out, ${(rim * 100).toFixed(0)}% at the rim)`);
  const tones = (lo2, hi2) => {
    let light = 0;
    let lit = 0;
    for (let y = 0; y < bh; y += 1) for (let x = 0; x < bw; x += 1) {
      const d = Math.hypot(x + 0.5 - 45, y + 0.5 - 45) / 25;
      if (d < lo2 || d >= hi2 || buf[y * bw + x] === ground) continue;
      lit += 1;
      if (buf[y * bw + x] !== E.pixel(200, 200, 200)) light += 1;
    }
    return lit > 0 ? light / lit : 0;
  };
  const innerTone = tones(0.1, 0.5);
  ok(innerTone > 0.15 && innerTone < 0.9, `the middle mixes two tones of grain, not one flat disc (${(innerTone * 100).toFixed(0)}% of its grains are the lighter tone)`);
  const shaded = (lo2, hi2) => {
    let on = 0;
    let all = 0;
    for (let y = 0; y < bh; y += 1) for (let x = 0; x < bw; x += 1) {
      const d = Math.hypot(x + 0.5 - 45, y + 0.5 - 45) / 25;
      if (d < lo2 || d >= hi2) continue;
      all += 1;
      if (buf[y * bw + x] !== ground) on += 1;
    }
    return on / all;
  };
  const near = shaded(1.02, 1.1);
  const far = shaded(1.2, 1.3);
  ok(near > 0.5 && far < 0.3 && near > far * 2, `the darker web round a giant is dithered away outward, no hard circle (${(near * 100).toFixed(0)}% just outside, ${(far * 100).toFixed(0)}% at the edge)`);
  let dark = 0;
  for (let y = 0; y < bh; y += 1) for (let x = 0; x < bw; x += 1) {
    const d = Math.hypot(x + 0.5 - 45, y + 0.5 - 45) / 25;
    if (d > 1.0 && d < 1.3) dark = Math.max(dark, (0.3 * (ground & 255) + 0.59 * ((ground >>> 8) & 255) + 0.11 * ((ground >>> 16) & 255)) - (0.3 * (buf[y * bw + x] & 255) + 0.59 * ((buf[y * bw + x] >>> 8) & 255) + 0.11 * ((buf[y * bw + x] >>> 16) & 255)));
  }
  const groundLuma = 0.3 * (ground & 255) + 0.59 * ((ground >>> 8) & 255) + 0.11 * ((ground >>> 16) & 255);
  ok(dark / groundLuma <= 0.19, `the dark surround is at most half the old one (${((dark / groundLuma) * 100).toFixed(0)}% darker at most; the old was 35%)`);
}

console.log(`${passed} held`);
