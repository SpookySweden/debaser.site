/*
 * A PLANET AND ITS GROUND UNDER THE GALAXY (CYCLICAL OMEGA's, GRAND part 6): the far ground runs off into its air's haze, a thin
 * line of lit air stands round the edge of a world that has any, the sky by night lets what is behind it through and by day
 * covers it, the world's own sun shows through the air, and the night ground close in is lit by its galaxy's heart where it
 * has one. Each claim is measured on the drawn cells of `terrainDraw` (app/lib/backdrops/starfieldplus/terrain/globe.ts).
 *   npx tsc app/lib/backdrops/starfieldplus/terrain/index.ts app/lib/backdrops/starfieldplus/bodies.ts app/lib/ui/themes.ts --outDir Temp/starfield-ground-out --rootDir app/lib --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop
 * Alone: `node Temp/check-starfield-ground.cjs [out] [--mutants]`: with --mutants each planted fault must turn a claim red.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const argv = process.argv.slice(2);
const given = path.resolve(argv.find((a) => !a.startsWith('--')) ?? path.join(__dirname, 'starfield-ground-out'));
const OUT = fs.existsSync(path.join(given, 'backdrops')) ? given : path.dirname(given);

const [W, H] = [320, 180];
const FOV = 0.5;
const R = H / 2;
/** The night ground's mean colour close in, its strongest channel: measured 2026-12-11 (black with the stars' tones gone: 28). */
const NIGHT_SEEN = 34;
const K = Math.tan(FOV);
const [SPIN, TILT] = [0.9, 0.2];
const un = ([x, y, z]) => [x, y, z].map((v) => v / Math.hypot(x, y, z));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const toPlanet = (hx, hy, hz) => {
  const [ct, st, cs, ss] = [Math.cos(TILT), Math.sin(TILT), Math.cos(SPIN), Math.sin(SPIN)];
  const [fx, fy, fz] = [hx, -hy, -hz];
  const rx = ct * fx - st * fy;
  const ry = st * fx + ct * fy;
  return [rx * cs + fz * ss, ry, -rx * ss + fz * cs];
};

/** THE HUE RULE (P4): a copy of `world` drawn in natural colours (by the given compiled hue.js), as it was before the rule. */
const inNaturalColours = (Hu, world) => {
  const copy = { ...world };
  const real = Hu.hueOf;
  Hu.hueOf = (w) => (w === copy ? { ...real(world), look: 'not' } : real(w));
  return copy;
};

function claims(root) {
  const dir = path.join(root, 'backdrops', 'starfieldplus');
  // ROUND EIGHT (finish.ts R8.on) is ON since 2026-12-19 (Luke, D17: "Switch it on"). This check judges the noise ground it was written for: pinned
  // OFF here, named. Round eight's own proof: check-terrain-bake2 (every tile bit for bit) and check-terrain-r8-look. Run with R8_ON=1 (TERRAIN-2, 2026-12-18) it
  // shows four reds, each named: the far ground's colour (natural world, sun 40 degrees: 82.4 from the horizon's colour against 90.9) and its lightness (desert, sun 6
  // degrees: 9.2 against 4.2): round eight's own ground colours, by design (the desert colours Luke judged); its slopes lit from the side at night (930 cells brighter,
  // 10868 darker) and crests bright with their backs dark (73 and 13): flatter planes shade the side light about a quarter as much, by design and carried by r8-look SLOPES.
  require(path.join(dir, 'terrain', 'one-light.js')).ONE_LIGHT.on = false; // (ONE LIGHT, terrain/one-light.ts, 2026-12-27: OFF here, named: these claims know land, sea, day and night by the inks before it. Its own proof: check-terrain-one-light.)
  if (!process.env.R8_ON) require(path.join(dir, 'terrain', 'finish.js')).R8.on = false; // R8_ON=1: see what round eight does to its claims (measured, not kept)
  const T = require(path.join(dir, 'terrain', 'index.js'));
  const B = require(path.join(dir, 'bodies.js'));
  const U = require(path.join(dir, 'universe.js'));
  const E = require(path.join(root, 'backdrops', 'engine.js'));
  const Hu = require(path.join(dir, 'terrain', 'hue.js'));
  const themes = require(path.join(root, 'ui', 'themes.js'));
  const palette = {};
  // EDITORIAL's paper tints are left out (2026-12-22): the page never hands them to a background (engine.ts DYES), and with them
  // here the world's ink was picked from them, which moved this globe's numbers for a theme that draws no ground.
  // OBSERVATORY's blues are left out for the same reason.
  for (const [name, hex] of Object.entries(themes.DYES)) if (!/^(editorial|observatory)/.test(name)) palette[name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)] = E.pixelFromHex(hex);
  const failed = [];
  let count = 0;
  const ok = (yes, what) => {
    count += 1;
    if (!yes) failed.push(what);
  };

  const worlds = {};
  const systems = U.makeUniverse();
  for (const entry of B.makeBodies(systems)) {
    for (const body of entry.bodies) {
      if (body.kind === 'gas' || body.kind === 'anomaly') continue;
      const w = T.makeWorld(body, entry.suns[0]);
      if (worlds[w.kind] === undefined) worlds[w.kind] = w;
    }
    if (worlds.temperate && worlds.airless && worlds.desert) break;
  }

  // (And the temperate one left in natural colours: a natural world's haze still takes the horizon's colour.)
  worlds.natural = inNaturalColours(Hu, worlds.temperate);

  /* The place: looking along `f` from `up`, tipped down a little; the sun `high` degrees over it, ahead. */
  const up = un([0.3, 0.5, 0.81]);
  const ahead = un(cross(up, [0, 0, 1]));
  const right = un(cross(ahead, up));
  const facing = (p) => {
    const [ex, ey, ez] = [toPlanet(1, 0, 0), toPlanet(0, 1, 0), toPlanet(0, 0, 1)];
    return { lx: dot(p, ex), ly: dot(p, ey), lz: dot(p, ez) };
  };
  const sunAt = (high) => {
    const a = (high * Math.PI) / 180;
    return facing(up.map((v, n) => v * Math.sin(a) + ahead[n] * Math.cos(a)));
  };
  // (Tipped so the level horizon is a third of the way down, as the view stands close in.)
  const TIP = Math.atan(K * 0.33);
  const f = up.map((v, n) => ahead[n] * Math.cos(TIP) - v * Math.sin(TIP));
  const d = up.map((v, n) => -v * Math.cos(TIP) - ahead[n] * Math.sin(TIP));
  const cam = (D) => ({ px: up[0] * D, py: up[1] * D, pz: up[2] * D, rx: right[0], ry: right[1], rz: right[2], dx: d[0], dy: d[1], dz: d[2], fx: f[0], fy: f[1], fz: f[2] });
  const base = { cx: W / 2, cy: H / 2, r: R, away: Infinity, spin: SPIN, tilt: TILT, colour: palette['light-blue'], sun: palette.flavine, airHeight: 0.04, palette, clock: 0, manmade: false, weather: null };
  const low = (D, high, over = {}) => ({ ...base, fovHalf: FOV, camera: cam(D), ...sunAt(high), ...over });
  /** A world drawn over what is behind it (`under`: a colour, or a picture), once its tiles are baked. */
  const states = new Map();
  const drawn = (world, v, under = 0) => {
    const ts = states.get(world) ?? Object.assign(T.makeTerrainState(), { riversAtOnce: true });
    states.set(world, ts);
    const pix = new Uint32Array(W * H);
    for (let n = 0; n < 80; n += 1) {
      pix.fill(0);
      const s = T.terrainDraw(ts, world, pix, W, H, { ...v, bakeMs: 1e6, clock: 100 + n });
      if (s.wanted === 0 && s.baked === 0) break;
    }
    if (typeof under === 'number') pix.fill(under);
    else pix.set(under);
    T.terrainDraw(ts, world, pix, W, H, { ...v, bakeMs: 1e6, clock: 400 });
    return pix;
  };
  const rgb = (p) => [p & 255, (p >>> 8) & 255, (p >>> 16) & 255];
  const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const mean = (pix, cells) => cells.reduce((s, i) => rgb(pix[i]).map((v, n) => s[n] + v / cells.length), [0, 0, 0]);
  const D0 = 1.004;

  /* Which cells are ground: what is behind a world by night, marked, and not drawn over by anything but its ground. */
  const MARK = 0xff010203;
  const groundOf = (world) => {
    // (With no air the sky is what is behind it, so the land's own outline shows.)
    const pix = drawn(world, low(D0, 40, { airHeight: 0 }), MARK);
    return Uint8Array.from(pix, (p) => (p === MARK ? 0 : 1));
  };
  /** The ground by how far down each column it is: the farthest rows, the nearest fifth; and the sky's lowest cells. */
  const bandsOf = (ground) => {
    const [far, near, sky] = [[], [], []];
    for (let x = 0; x < W; x += 1) {
      let top = 0;
      while (top < H && ground[top * W + x] === 0) top += 1;
      for (let y = top; y < H; y += 1) {
        if (y < top + 2) far.push(y * W + x);
        else if (y >= H - (H - top) / 5) near.push(y * W + x);
      }
      for (let y = Math.max(0, top - 5); y < top; y += 1) sky.push(y * W + x);
    }
    return { far, near, sky };
  };

  /* ---------------------------------------------------------------- the far ground runs off into haze */
  // (SURFACE SKY, 2026-12-12: the sky from below goes by each world's own depth of air, a thin one darker; the haze is
  // measured against a deep sky, as it was made, and the thin skies are check-starfield-terrain's COVER and NIGHT.)
  const SC = T.SKYCOVER;
  if (SC) SC.depth = 1;
  const plain = load0(root);
  ok(plain !== null, `the haze can be switched off in a copy (farHaze in globe.js)`);
  for (const kind of ['natural', 'temperate', 'desert', 'airless']) {
    const world = worlds[kind];
    ok(world !== undefined, `there is a ${kind} world to measure`);
    if (world === undefined) continue;
    const tinted = Hu.hueOf(world).look !== 'not';
    const airHeight = kind === 'airless' ? 0 : 0.04;
    const bands = bandsOf(groundOf(world));
    for (const high of [40, 6]) {
      const v = low(D0, high, { airHeight });
      const now = drawn(world, v);
      const was = plain === null ? now : drawnBy(plain, world, v, 0);
      let off = 0;
      for (let i = 0; i < now.length; i += 1) if (now[i] !== was[i]) off += 1;
      if (kind === 'airless') {
        ok(off === 0, `${kind}, the sun ${high} degrees up: no air, so no haze (${off} cells differ)`);
        continue;
      }
      const horizon = mean(now, bands.sky);
      const [farNow, farWas] = [mean(now, bands.far), mean(was, bands.far)];
      const shown = [farNow, farWas, horizon].map((c) => c.map(Math.round)).join(' / ');
      if (!tinted) {
        const [a, b] = [gap(farNow, horizon), gap(farWas, horizon)];
        ok(a < b * (high > 20 ? 0.72 : 0.95), `${kind}, the sun ${high} degrees up: the far ground is nearer the horizon's colour than it was (${a.toFixed(1)} from it, ${b.toFixed(1)} without; ${shown})`);
      } else {
        // THE HUE RULE (coordinator-1211, 12-13: "keep the far ground's own hue, and haze it by lightness and distance
        // only"): a tinted world's far ground goes off in the horizon's lightness, and stays its own colour.
        const light = (c) => 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
        const [a, b] = [Math.abs(light(farNow) - light(horizon)), Math.abs(light(farWas) - light(horizon))];
        // (Under a low sun the two can already be as light as each other: then haze may not push them apart.)
        ok(a < b * (high > 20 ? 0.72 : 0.95) || (high <= 20 && b < 12 && a < b + 1), `${kind}, the sun ${high} degrees up: the far ground is nearer the horizon's lightness than it was (${a.toFixed(1)} from it, ${b.toFixed(1)} without; ${shown})`);
        const hueOfRgb = ([r, g, b]) => (Math.atan2(Math.sqrt(3) * (g - b), 2 * r - g - b) * 180) / Math.PI;
        const turned = Math.abs(((hueOfRgb(farNow) - hueOfRgb(farWas) + 540) % 360) - 180);
        ok(turned < 8, `${kind}, the sun ${high} degrees up: the far ground keeps its own hue (turned ${turned.toFixed(1)} degrees; ${shown})`);
      }
      const under = gap(mean(now, bands.near), mean(was, bands.near));
      ok(under < 10, `${kind}, the sun ${high} degrees up: the ground underfoot is the colour it was (${under.toFixed(1)} from it)`);
    }
  }

  /* ---------------------------------------------------------------- what is behind the sky */
  // (With SURFACE SKY's gate off, the rule as it was: anything behind shows by night. With it on, what shows goes by its
  // brightness against the sky's (a mark this dark never would): check-starfield-terrain's COVER, NIGHT and AURORA.)
  if (SC) (SC.on = false), (SC.depth = null);
  {
    const SKY = (pix, ground) => {
      let kept = 0;
      let all = 0;
      for (let i = 0; i < pix.length; i += 1) {
        if (ground[i] === 1) continue;
        all += 1;
        if (pix[i] === MARK) kept += 1;
      }
      return kept / all;
    };
    const ground = groundOf(worlds.temperate);
    const through = (high, world = worlds.temperate, airHeight = 0.04, g = ground) => SKY(drawn(world, low(D0, high, { airHeight }), MARK), g);
    const [day, dusk, night] = [through(40), through(-4), through(-40)];
    ok(day < 0.02, `by day nothing shows through the air (${(day * 100).toFixed(0)}% of what is behind it)`);
    ok(night > 0.9, `by night nearly all of it does (${(night * 100).toFixed(0)}%)`);
    ok(dusk > 0.1 && dusk < 0.95, `at dusk, part of it (${(dusk * 100).toFixed(0)}%)`);
    // It comes out star by star as the sun goes down: never less, and no step of it more than a third.
    let was = through(8);
    let least = 0;
    let most = 0;
    for (let high = 6; high >= -30; high -= 2) {
      const k = through(high);
      least = Math.min(least, k - was);
      most = Math.max(most, k - was);
      was = k;
    }
    ok(least > -0.02 && most < 0.34, `it comes out as the sun goes down, a little at a time (its largest step ${(most * 100).toFixed(0)}%, the most it went back ${(-least * 100).toFixed(0)}%)`);
    const airless = through(40, worlds.airless, 0, groundOf(worlds.airless));
    ok(airless > 0.98, `an airless world's sky is all of what is behind it, at noon too (${(airless * 100).toFixed(0)}%)`);
  }
  if (SC) SC.on = true;

  /* ---------------------------------------------------------------- its own sun through the air */
  {
    const disc = { x: W * 0.5, y: H * 0.14, r: 18 };
    const SUN = palette.tangerine;
    const under = new Uint32Array(W * H);
    const inside = [];
    const beside = [];
    const apart = [];
    for (let y = 0; y < H; y += 1) {
      for (let x = 0; x < W; x += 1) {
        const out = Math.hypot(x + 0.5 - disc.x, y + 0.5 - disc.y);
        if (out < disc.r) under[y * W + x] = SUN;
        if (out < disc.r * 0.6) inside.push(y * W + x);
        else if (out > disc.r + 2 && out < disc.r + 10 && y < disc.y) beside.push(y * W + x);
        else if (out > 110 && y < 30) apart.push(y * W + x);
      }
    }
    const v = low(D0, 30, { sunDisc: disc });
    const pix = drawn(worlds.temperate, v, under);
    const [sun, sky, far] = [mean(pix, inside), mean(pix, beside), mean(pix, apart)];
    ok(sun[0] > 180 && sun[0] - sun[2] > 25, `by day a sun shows through the air, bright (${sun.map(Math.round)})`);
    ok(gap(sun, sky) > 30, `and stands out from the sky beside it (${gap(sun, sky).toFixed(0)})`);
    ok(gap(sky, far) > 8, `and the sky round it glows (${gap(sky, far).toFixed(0)} from the sky far from it)`);
    // (A ringed sun: a ball, a dark gap, a ring. Its gap is sky by day, never a black band.)
    const ringed = Uint32Array.from(under);
    const dark = [];
    for (let y = 0; y < H; y += 1) {
      for (let x = 0; x < W; x += 1) {
        const out = Math.hypot(x + 0.5 - disc.x, y + 0.5 - disc.y);
        if (out < disc.r * 0.8 || out > disc.r * 0.95) continue;
        ringed[y * W + x] = 0xff0a0806;
        if (out > disc.r * 0.83 && out < disc.r * 0.92) dark.push(y * W + x);
      }
    }
    const drawnRing = drawn(worlds.temperate, low(D0, 6, { sunDisc: disc }), ringed);
    const [band, round] = [mean(drawnRing, dark), mean(drawnRing, beside)];
    ok(Math.max(...band) > Math.max(...round) * 0.8, `and the gap inside a ringed sun is the sky's glow, not a band of its own (${band.map(Math.round)}, beside it ${round.map(Math.round)})`);
    const hidden = drawn(worlds.temperate, low(D0, 30), under);
    ok(gap(mean(hidden, inside), far) < 60 && mean(hidden, inside)[0] < sun[0], 'with no sun told of, the day sky covers it as it always has');
    const off = drawn(worlds.temperate, low(D0, 30, { sunDisc: { ...disc, x: -400 } }), 0);
    const none = drawn(worlds.temperate, low(D0, 30), 0);
    ok(off.every((p, i) => p === none[i]), 'a sun well out of the view changes nothing in it');
  }

  /* ---------------------------------------------------------------- the lit edge, from orbit */
  {
    const r = 60;
    const orbit = (world, airHeight, light) => drawn(world, { ...base, r, away: 3, airHeight, ...light }, 0);
    const ring = (pix, from, to, side) => {
      let lit = 0;
      let all = 0;
      let bright = 0;
      for (let y = 0; y < H; y += 1) {
        for (let x = 0; x < W; x += 1) {
          const [dx, dy] = [x + 0.5 - W / 2, y + 0.5 - H / 2];
          const out = Math.hypot(dx, dy);
          if (out < r + from || out >= r + to || dx * side < out * 0.5) continue;
          all += 1;
          if (pix[y * W + x] === 0) continue;
          lit += 1;
          bright += Math.max(...rgb(pix[y * W + x]));
        }
      }
      return { share: lit / all, bright: lit > 0 ? bright / lit : 0 };
    };
    const light = { lx: 0.9, ly: 0, lz: -0.43 };
    const air = orbit(worlds.temperate, 0.008, light);
    const none = orbit(worlds.airless, 0, light);
    const day = ring(air, 0.75, 1.75, 1);
    const night = ring(air, 0.75, 1.75, -1);
    ok(day.share > 0.45, `from orbit a line of lit air stands outside the day's edge (${(day.share * 100).toFixed(0)}% of its first cell)`);
    ok(day.bright > 70, `and it is bright (${day.bright.toFixed(0)})`);
    ok(day.bright > 190, `toward the sun its first cell is nearly white (${day.bright.toFixed(0)})`);
    const side = ring(air, 1.75, 2.75, 1).share;
    ok(side > 0.5, `and it is more than a cell deep there (${(side * 100).toFixed(0)}% of its second)`);
    ok(ring(air, 4.2, 7, 1).share < 0.02, 'and thin: nothing four cells out');
    ok(night.share < day.share && night.bright < day.bright, `fainter by night (${(night.share * 100).toFixed(0)}%, ${night.bright.toFixed(0)})`);
    ok(ring(none, 1.2, 6, 1).share === 0 && ring(none, 1.2, 6, -1).share === 0, 'and an airless world has none');
  }

  /* ---------------------------------------------------------------- the night ground's light */
  {
    const gold = palette.tangerine;
    const ground = groundOf(worlds.temperate);
    const cells = [];
    for (let i = 0; i < ground.length; i += 1) if (ground[i] === 1) cells.push(i);
    const v = low(D0, -40);
    const blue = mean(drawn(worlds.temperate, v), cells);
    const lit = mean(drawn(worlds.temperate, { ...v, nightLight: gold }), cells);
    ok(Math.max(...blue) > NIGHT_SEEN, `the night ground close in can be seen (${blue.map(Math.round)})`);
    ok(lit[0] - lit[2] > blue[0] - blue[2] + 10, `in its galaxy's heart's court it is lit gold (${lit.map(Math.round)})`);
    // Lit from where it hangs: the same ground by the same light from the left and from the right. A slope facing one has its
    // back to the other, so many cells are brighter by the one, and many by the other.
    const from = (p) => drawn(worlds.temperate, { ...v, nightLight: gold, nightFrom: { x: p.lx, y: p.ly, z: p.lz } });
    const lightOf = (p) => Math.max(...rgb(p));
    const [one, other] = [-1, 1].map((s) => from(facing(up.map((c, n) => c * 0.35 + right[n] * 0.94 * s))));
    let [more, less] = [0, 0];
    for (const i of cells) {
      const d = lightOf(one[i]) - lightOf(other[i]);
      if (d > 20) more += 1;
      else if (d < -20) less += 1;
    }
    ok(Math.min(more, less) > cells.length * 0.04, `its slopes are lit from its side: from the left and from the right, ${more} cells brighter and ${less} darker of ${cells.length}`);
    const tones = cells.map((i) => lightOf(one[i])).sort((p, q) => p - q);
    const [back, crest] = [tones[Math.floor(tones.length * 0.05)], tones[Math.floor(tones.length * 0.95)]];
    ok(crest > back + 60, `crests bright, their backs dark (${crest} and ${back})`);
    const a = drawn(worlds.temperate, low(D0, 40));
    const b = drawn(worlds.temperate, low(D0, 40, { nightLight: gold, nightFrom: { x: 0.9, y: -0.4, z: 0 } }));
    ok(a.every((p, i) => p === b[i]), 'and by day it is the colour it always is');
  }
  return { failed, count };

  /** The same compiled copy with no haze: a second one, loaded beside it. */
  function load0(from) {
    const copy = path.join(__dirname, 'starfield-ground-plain');
    fs.rmSync(copy, { recursive: true, force: true });
    fs.cpSync(from, copy, { recursive: true });
    const file = path.join(copy, 'backdrops', 'starfieldplus', 'terrain', 'globe.js');
    const text = fs.readFileSync(file, 'utf8');
    if (!/HAZE_MOST = 0\.7;/.test(text)) return null;
    fs.writeFileSync(file, text.replace(/HAZE_MOST = 0\.7;/, 'HAZE_MOST = 0;'));
    for (const k of Object.keys(require.cache)) if (k.startsWith(copy)) delete require.cache[k];
    // (The copy has its own hue.js: the natural world is natural there too.)
    const Hp = require(path.join(copy, 'backdrops', 'starfieldplus', 'terrain', 'hue.js'));
    const real = Hp.hueOf;
    Hp.hueOf = (w) => (w === worlds.natural ? { ...real(worlds.temperate), look: 'not' } : real(w));
    require(path.join(copy, 'backdrops', 'starfieldplus', 'terrain', 'one-light.js')).ONE_LIGHT.on = false;
    if (!process.env.R8_ON) require(path.join(copy, 'backdrops', 'starfieldplus', 'terrain', 'finish.js')).R8.on = false;
    return require(path.join(copy, 'backdrops', 'starfieldplus', 'terrain', 'index.js'));
  }
  function drawnBy(T0, world, v, under) {
    const ts = Object.assign(T0.makeTerrainState(), { riversAtOnce: true });
    const pix = new Uint32Array(W * H);
    for (let n = 0; n < 80; n += 1) {
      pix.fill(0);
      const s = T0.terrainDraw(ts, world, pix, W, H, { ...v, bakeMs: 1e6, clock: 100 + n });
      if (s.wanted === 0 && s.baked === 0) break;
    }
    pix.fill(under);
    T0.terrainDraw(ts, world, pix, W, H, { ...v, bakeMs: 1e6, clock: 400 });
    return pix;
  }
}

const FAULTS = [
  ['haze on an airless world', /const farHaze = [^;]*;/, () => 'const farHaze = 0.7;'],
  ['no haze at all', /const farHaze = /, () => 'const farHaze = 0 * '],
  ['haze from underfoot', /HAZE_FROM = 0.3;/, () => 'HAZE_FROM = -2;'],
  ['the sky never covers what is behind it by day', /SKY_OVER = 0\.3;/, () => 'SKY_OVER = 9;'],
  ['the sky covers what is behind it by night too', /SKY_UNDER = 0\.2;/, () => 'SKY_UNDER = -9;'],
  ['the sun cut off by the air', /const nearSun = \(x, y\) => sunR > 0/, () => 'const nearSun = (x, y) => sunR > 1e9'],
  ['a ringed sun with a black band', 'const sunDark = 0.28', 'const sunDark = -1'],
  ['no lit edge', /EDGE_LEAST = 12;/, () => 'EDGE_LEAST = 1e9;'],
  ['the night ground black', /0\.32 \+ 0\.21 \* n/, () => '0.02'],
  ['the heart lights nothing from its side', 'HEART_RELIEF = 24;', () => 'HEART_RELIEF = 0;'],
  ['the edge no brighter toward the sun', 'const sunward = ', () => 'const sunward = 0 * '],
  ['no light from its heart', 'v.nightLight ?? (0, engine_1.mix)', '(0, engine_1.mix)'],
];

const green = claims(OUT);
// AIMED: every planted fault still finds its line, once, in today's globe (a fault whose line was rewritten tests nothing,
// and only a --mutants run, which the daily runs never make, would say so).
const globeNow = fs.readFileSync(path.join(OUT, 'backdrops', 'starfieldplus', 'terrain', 'globe.js'), 'utf8');
for (const [name, from] of FAULTS) {
  const found = typeof from === 'string' ? globeNow.split(from).length - 1 : (globeNow.match(new RegExp(from.source, 'g')) ?? []).length;
  if (found === 1) green.count += 1;
  else green.failed.push(`AIMED: the fault "${name}" finds its line in globe.js once (found ${found})`);
}
for (const what of green.failed) console.log(`  RED ${what}`);
assert.equal(green.failed.length, 0, `check-starfield-ground: ${green.failed.length} of ${green.count} failed`);
console.log(`check-starfield-ground: ${green.count} claims held`);
if (argv.includes('--mutants')) {
  let missed = 0;
  for (const [name, from, to] of FAULTS) {
    const copy = path.join(__dirname, 'starfield-ground-mutant');
    fs.rmSync(copy, { recursive: true, force: true });
    fs.cpSync(OUT, copy, { recursive: true });
    const file = path.join(copy, 'backdrops', 'starfieldplus', 'terrain', 'globe.js');
    const text = fs.readFileSync(file, 'utf8');
    if (typeof from === "string" ? !text.includes(from) : !from.test(text)) {
      console.log(`  fault "${name}": its line was not found`);
      missed += 1;
      continue;
    }
    fs.writeFileSync(file, text.replace(from, to));
    for (const k of Object.keys(require.cache)) if (k.startsWith(copy)) delete require.cache[k];
    const { failed } = claims(copy);
    console.log(`  fault "${name}": ${failed.length > 0 ? `CAUGHT (${failed[0]})` : 'MISSED'}`);
    if (failed.length === 0) missed += 1;
  }
  assert.equal(missed, 0, `${missed} planted fault(s) missed`);
}
