/**
 * NEVER DARKER THAN THE PAGE (2026-12-22, `starfieldplus/on-page.ts`): OMEGA's light adds to the theme's own dark sky and never takes from it, so nothing fades
 * out as a black speck or a black streak. Held on every theme's sky, on the rule itself and on pictures:
 *   1. the rule: a light of any strength, in any dye, is in no colour darker than the page; a faint one over a bright one leaves it as it was; a hole's black is not lit;
 *   2. a trail (AFTERGLOW) the same, to its end;
 *   3. inside a galaxy sent on ten minutes, while its far stars fade in and out, far out and close to its hole; at a star; at a world: no speck and no streak
 *      under half the page's light, but for bodies, a hole and the solid gas round it (dust in front of a light is dark too, never under half the page's);
 *   4. STARFIELDPLUS hears nothing of it: every light as it was.
 * `--plants`: each bug below put into a copy of the code, which must turn this check red.   Run: node Temp/check-omega-never-darker.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..');
const DIR = path.join('app', 'lib', 'backdrops', 'starfieldplus');
const PLANTS = [
  // (`laidOn` raises an empty cell by itself since the review, so the fault is put back whole: a star laid as it comes, dimmed to black.)
  ['a fading star dimmed to black', 'draw-behind.ts', 'laidOn(under, overPage(black, base, Math.min(0.95, 0.14 + STAR_MORE * along * ((tone * 29) % 1) + 0.6 * bright ** 2.2) * flicker))', '(mix(black, base, Math.min(0.95, 0.14 + STAR_MORE * along * ((tone * 29) % 1) + 0.6 * bright ** 2.2) * flicker))'],
  ['the page never told', 'draw-open.ts', 'PAGE.ink = PAGE.on ? farGround : 0;', 'PAGE.ink = 0;'],
  ['a trail dimmed to black', 'draw-glow.ts', '    if (now === 0) {\n      if (r <= gr', '    if (false) {\n      if (r <= gr'],
  ['a faint streak over a bright cell darkens it', 'on-page.ts', 'under === 0 ? onPage(c) : brighter(under, c)', 'c'],
  ['a streak begins darker than the page (its first cell is laid as it comes)', 'on-page.ts', 'under === 0 ? onPage(c) :', 'under === 0 ? c :'],
  ['a faint sun a black speck on a bright cloud', 'draw-bodies.ts', 'laidOn(pixels[y * w + x], s.colour[n])', 's.colour[n]'],
  ['the crowd of far stars black specks on a bright cloud', 'draw-bodies.ts', 'laidOn(dotSky[d], dotCol[d])', 'dotCol[d]'],
  ['a dead sun\'s shell leaves black specks in a bright cloud', 'shellnear.ts', 'const below = under1 === 0 ? ground : under1;', 'const below = ground;'],
  ['the old shells laid over NEBULAE\'s clouds', 'draw-gas.ts', 'made || livedBy(state) !== null ? shown', 'livedBy(state) !== null ? shown'],
  ['STARFIELDPLUS lit by it', 'draw-open.ts', 'PAGE.on = PAGE.rule && state.features.omega;', 'PAGE.on = true;'],
];
if (process.argv.includes('--plants')) {
  let bad = 0;
  const only = process.argv[process.argv.indexOf('--plants') + 1];
  PLANTS.forEach(([name, file, from, to], n) => {
    if (only !== undefined && !only.split(',').includes(String(n))) return;
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'never-darker-'));
    try {
      fs.cpSync(path.join(ROOT, 'app', 'lib'), path.join(tmp, 'app', 'lib'), { recursive: true });
      const at = path.join(tmp, DIR, file);
      const text = fs.readFileSync(at, 'utf8').replace(/\r\n/g, '\n');
      assert.equal(text.split(from).length, 2, `the plant "${name}" finds its line once in ${file}`);
      fs.writeFileSync(at, text.replace(from, () => to));
      const run = spawnSync(process.execPath, [__filename], { encoding: 'utf8', env: { ...process.env, NIGHT_SKY_TREE: tmp } });
      const said = (run.stderr.match(/AssertionError[^\n]*: ([^\n]*)/) ?? [])[1];
      const caught = run.status !== 0 && said !== undefined;
      if (!caught) bad += 1;
      console.log(`${caught ? 'caught' : 'MISSED'} ${n} ${name}${caught ? `: ${said.slice(0, 150)}` : ` (${run.status}) ${run.stderr.slice(0, 300)}`}`);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  });
  process.exit(bad === 0 ? 0 : 1);
}

const P = require('./NIGHT-SKY/pictures.cjs');
const { L, W, H } = P;
const E = L.of('engine.ts');
const PAGE = L.of('starfieldplus/on-page.ts');
const GLOW = L.of('starfieldplus/draw-glow.ts');
const GRAND = L.of('starfieldplus/grand.ts');
const { scratch } = L.of('starfieldplus/draw-lists.ts');
const T = L.of('theme.ts');
const names = [...fs.readFileSync(path.join(ROOT, 'app', 'lib', 'backdrops', 'theme.ts'), 'utf8').matchAll(/^\s+'?([a-z-]+)'?: \{ inks/gm)].map((m) => m[1]);
const THEMES = names.map((name) => [name, T.themeGround(name, true)]);
const parts = (c) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
let held = 0;
const claim = (what, run) => { run(); held += 1; console.log(`  ok  ${what}`); };

claim('the rule: a light over the page is in no colour darker than it, on every theme; over another light it leaves that as it was', () => {
  assert.ok(THEMES.length > 15, `every theme is here (${THEMES.length})`);
  for (const [name, ground] of THEMES) {
    PAGE.PAGE.on = true;
    PAGE.PAGE.ink = ground;
    for (let k = 0; k <= 1; k += 0.05) for (const ink of [E.pixel(255, 147, 104), E.pixel(40, 60, 255), E.pixel(0, 0, 0), E.pixel(255, 255, 255)]) {
      parts(PAGE.overPage(E.pixel(0, 0, 0), ink, k)).forEach((v, n) => assert.ok(v >= parts(ground)[n], `${name}: a light at ${k.toFixed(2)} is darker than the page`));
    }
    const bright = E.pixel(200, 120, 90);
    assert.equal(PAGE.laidOn(bright, PAGE.overPage(E.pixel(0, 0, 0), E.pixel(255, 200, 100), 0.01)), bright, `${name}: a star all but out darkens what shines behind it`);
    assert.equal(PAGE.laidOn(0, ground), ground);
    // (A streak round a hole begins with a colour of its own table, dimmed to black: raised here, or its first cell is a speck.)
    parts(PAGE.laidOn(0, E.pixel(9, 4, 1))).forEach((v, n) => assert.ok(v >= parts(ground)[n], `${name}: a faint light laid on an empty cell is darker than the page`));
  }
});
claim('a trail over the empty sky is never darker than the page, to its end, on every theme', () => {
  for (const [name, ground] of THEMES) {
    let kept = GLOW.packedOf(Uint32Array.of(E.pixel(200, 60, 30)));
    let shown = 1;
    for (let n = 0; n < 60 && shown !== 0; n += 1) {
      const [into, px] = [new Uint32Array(1), Uint32Array.of(0)];
      GLOW.layPacked(kept, into, px, 0.86, (n * 0.618034) % 1, ground);
      [kept, shown] = [into, px[0]];
      if (shown !== 0) parts(shown).forEach((v, c) => assert.ok(v >= parts(ground)[c], `${name}: a trail (${parts(shown)}) is darker than the page (${parts(ground)})`));
    }
    assert.equal(shown, 0, 'and it ends');
  }
});

// What the hole and the solid gas round it black out (`drawGrand`) stands in front of the light: those very cells are left out, and nothing else near it.
const blackened = new Uint8Array(W * H);
const drawGrand = GRAND.drawGrand;
GRAND.drawGrand = (pixels, ...rest) => {
  const was = pixels.slice();
  drawGrand(pixels, ...rest);
  for (let i = 0; i < pixels.length; i += 1) if (pixels[i] === 0xff000000 && was[i] !== 0xff000000) blackened[i] = 1;
};
/** The specks and streaks under half the page's light, away from holes and bodies. */
function specks(px, ground) {
  const page = parts(ground);
  const off = new Uint8Array(px.length);
  const disc = (cx, cy, r) => { for (let y = Math.max(0, Math.floor(cy - r)); y <= Math.min(H - 1, cy + r); y += 1) for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(W - 1, cx + r); x += 1) if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r) off[y * W + x] = 1; };
  for (let n = 0; n < scratch.sx.length; n += 1) if (scratch.rad[n] > 0.7) disc(scratch.sx[n], scratch.sy[n], scratch.rad[n] * 1.15 + 2);
  let many = 0;
  for (let i = 0; i < px.length; i += 1) if (px[i] !== 0 && off[i] === 0 && blackened[i] === 0 && parts(px[i]).every((v, n) => v < page[n] * 0.45)) many += 1;
  return many;
}
const draw = (p) => { blackened.fill(0); p.draw(); return p.px; };
claim('pictures: inside a galaxy sent on ten minutes, far out and by its hole, at a star, at a world: no speck, no streak, on every theme', () => {
  const C = L.of('cyclical/cycle.ts'), S = L.of('cyclical/sim.ts');
  const to = (minute) => { S.CYCLICAL_CLOCK.now = () => C.CYCLE_EPOCH + 24 * 3_600_000 + Math.round((minute / 60) * 600_000); };
  P.LAW.on = true;
  const p = P.into({ kind: 'spiral', hour: 32 });
  let drawn = 0;
  const look = (where, name, ground, frames) => { for (let n = 0; n < frames; n += 1) { p.skip(4); const many = specks(draw(p), ground); drawn += 1; assert.equal(many, 0, `${name}, ${where}: ${many} cells under half the page's light`); } };
  const set = (ground) => { p.env.ground = ground; p.skip(1); draw(p); };
  let late = false;
  for (const rolls of [6, 5]) {
    for (let k = 0; k < rolls; k += 1) { p.act('wheel-in'); p.skip(12); }
    for (const [name, ground] of THEMES) { set(ground); late = !late; to(late ? 42 : 32); look(rolls === 6 ? 'far out' : 'by the hole', name, ground, 5); }
  }
  to(32);
  const k = P.near(p.sky, 0.5);
  for (const [where, how] of [['at a star', { zoom: 0.05 }], ['at a world', { planet: P.worldOf(p.sky.systems[k]), zoom: 1 }]]) {
    P.stand(p, k, how);
    for (const [name, ground] of THEMES) { set(ground); look(where, name, ground, 3); }
  }
  assert.ok(drawn > 300, `${drawn} pictures looked at`);
});
claim('over a bright cloud (NEBULAE) nothing smaller than a cell is a dark speck: every star, grain and faint sun of a galaxy leaves it as bright as it was', () => {
  const Y = L.of('starfieldplus/nebula/live.ts');
  // (The shells of dead suns are a claim of their own, below.)
  const N = L.of('starfieldplus/nebulae.ts');
  const [drawn, was, shells] = [Y.drawNebulae, Y.NEBULAE.on, N.drawClouds];
  N.drawClouds = () => undefined;
  const cloud = E.pixel(230, 60, 110);
  const p = P.into({ kind: 'spiral', hour: 24 });
  P.stand(p, P.near(p.sky, 0.5), { zoom: 0.05 });
  Y.NEBULAE.on = true;
  Y.drawNebulae = (sky, pixels) => { pixels.fill(cloud); return true; };
  let [most, dots] = [0, 0];
  try {
    for (let turn = 0; turn < 4; turn += 1) {
      p.sky.visit.yaw += 1.4;
      for (let n = 0; n < 6; n += 1) { p.skip(2); draw(p); }
      let dark = 0;
      const light = (c) => (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255);
      const body = (x, y) => { for (let n = 0; n < scratch.sx.length; n += 1) if ((scratch.rad[n] > 0.85 || scratch.kind[n] !== 0) && Math.abs(scratch.sx[n] - x) < scratch.rad[n] * 1.2 + 3 && Math.abs(scratch.sy[n] - y) < scratch.rad[n] * 1.2 + 3) return true; return false; };
      for (let i = 0; i < W * H; i += 1) if (light(p.px[i]) < light(cloud) * 0.8 && blackened[i] === 0 && !body(i % W, Math.floor(i / W))) dark += 1;
      for (let n = 0; n < scratch.order.length; n += 1) if (scratch.kind[n] === 0 && scratch.rad[n] < 0.9) dots += 1;
      most = Math.max(most, dark);
    }
  } finally {
    Y.drawNebulae = drawn;
    N.drawClouds = shells;
    Y.NEBULAE.on = was;
  }
  assert.ok(dots > 40, `${dots} suns smaller than a cell were drawn over it`);
  assert.ok(most <= 2, `${most} dark specks on the bright cloud`);
});
// (Till 2026-12-23 this was asked of the older shells, `deadshells.ts`, laid over a bright cloud. Those are not drawn beside NEBULAE's clouds any more; what a dead sun lets go of there is `shellnear.ts`.)
claim('a dead sun\'s shell before a bright cloud (NEBULAE) dims it evenly and never to the bare page: no black specks', () => {
  const S = L.of('starfieldplus/shellnear.ts'), cloud = E.pixel(230, 60, 110), page = E.pixel(3, 7, 5), light = (c) => (c & 255) + ((c >>> 8) & 255) + ((c >>> 16) & 255);
  const ways = { rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, fx: 0, fy: 0, fz: 1 };
  let [which, darkest] = [900, 1];
  for (const kind of ['ring', 'torn', 'lobes', 'late']) for (const age of [0.1, 0.5, 0.9]) for (const [wide, much] of [[14, 1], [90, 1], [90, 0.3]]) {
    const px = new Uint32Array(W * H).fill(cloud), form = { seed: 77, kind, axis: [0.3, 0.9, 0.3], waist: kind === 'lobes' ? 1 : 0.3, uneven: 0.6 };
    which += 1;
    for (let n = 0; n < 40; n += 1) { S.shellsMayBeMade(1); px.fill(cloud); S.drawShell(px, W, H, W / 2, H / 2, wide, which, 0, form, { lit: 1, age }, much, ways, page, 0, true); }
    let touched = 0;
    for (const c of px) if (c !== cloud) { touched += 1; darkest = Math.min(darkest, light(c) / light(cloud)); }
    assert.ok(touched > (wide === 14 ? 60 : 1000), `a ${kind} ${wide} cells wide at ${age} of its age touches only ${touched} cells of the cloud`);
  }
  console.log(`      (36 shells: the darkest cell keeps ${(100 * darkest).toFixed(0)}% of the cloud's light)`);
  assert.ok(darkest > 0.2, `a cell of the bright cloud keeps only ${(100 * darkest).toFixed(0)}% of its light`);
});
claim('the old shells of dead suns are not laid over NEBULAE\'s clouds, whether its suns live by a book or not', () => {
  const Y = L.of('starfieldplus/nebula/live.ts'), N = L.of('starfieldplus/nebulae.ts'), LIVES = L.of('starfieldplus/sun-now.ts').SUNS_LIVE;
  const [drawn, was, laid, lived] = [Y.drawNebulae, Y.NEBULAE.on, N.drawClouds, LIVES.on];
  let [seen, most] = [0, 0];
  N.drawClouds = (px, w, h, camera, near) => { most = Math.max(most, near.length); };
  try {
    for (const lives of [false, true]) {
      LIVES.on = lives;
      const p = P.into({ kind: 'spiral', hour: 30 });
      P.stand(p, P.near(p.sky, 0.5), { zoom: 0.05 });
      Y.NEBULAE.on = false;
      Y.drawNebulae = drawn;
      most = 0;
      draw(p);
      seen = Math.max(seen, most);
      Y.NEBULAE.on = true;
      Y.drawNebulae = (sky, pixels) => { pixels.fill(E.pixel(230, 60, 110)); return true; };
      most = 0;
      for (let n = 0; n < 5; n += 1) { p.skip(1); draw(p); }
      assert.equal(most, 0, `${most} of the old clouds and shells are laid over the new`);
    }
  } finally {
    Y.drawNebulae = drawn;
    N.drawClouds = laid;
    Y.NEBULAE.on = was;
    LIVES.on = lived;
  }
  assert.ok(seen > 0, 'with NEBULAE off none of the old ones is there either: nothing was asked');
});
claim('STARFIELDPLUS hears nothing of it: its lights are what they were', () => {
  const ST = L.of('starfieldplus/sim.ts');
  const def = L.of('starfieldplus/def.ts');
  const STARFIELDPLUS_DEF = def.STARFIELD_PLUS_DEF;
  const v = L.of('knobs.ts').parseValues(STARFIELDPLUS_DEF, {});
  const env = { w: 160, h: 90, pointer: null, solids: [], random: Math.random, ground: THEMES[1][1] };
  const engine = ST.starfieldplusEngine;
  const state = engine.init(env, v);
  engine.step(state, v, env);
  engine.render(state, v, new Uint32Array(160 * 90), Object.fromEntries(E.DYES.map((name) => [name, E.pixel(200, 180, 160)])), env);
  assert.deepEqual([PAGE.PAGE.on, PAGE.PAGE.ink], [false, 0], 'the page is not told');
  const faint = PAGE.overPage(E.pixel(0, 0, 0), E.pixel(255, 147, 104), 0.05);
  assert.equal(faint, E.mix(E.pixel(0, 0, 0), E.pixel(255, 147, 104), 0.05));
  assert.equal(PAGE.laidOn(E.pixel(200, 200, 200), faint), faint);
});
console.log(`check-omega-never-darker: ${held} claims hold`);
