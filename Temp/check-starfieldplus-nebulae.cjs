/*
 * NEBULAE (OMEGA GRAND part 3, GRAND.md): a galaxy's own clouds (app/lib/backdrops/cyclical/clouds.ts makes them,
 * app/lib/backdrops/starfieldplus/nebulae.ts draws them).
 *
 *   1. one galaxy's clouds are the same every time, two galaxies' differ; each kind has as many as designed, as big, in lobes as designed.
 *   2. a spiral's lie in its disc, near its plane (where on its arms the field puts them: check-omega-clouds, LIVING SKY part 2).
 *   3. a cloud is not a disc: one round ball of gas has a ragged outline and dark runs through it; every lit cloud is in two
 *      inks at least and four tones at least.
 *   4. a dark cloud over a field of grains leaves none where it is thick, and all of them where it is not; in a galaxy seen
 *      from outside it blots the galaxy's own grains.
 *   5. the camera moved 300 units, a cloud 600 away moves 3 times the cells of one 2,400 away.
 *   6. inside one its far walls are seen, dark gaps between, and all but a few of the stars and the body's haze as if it were not there; the suns in it glow on it
 *      as they do on the empty sky; round the sun followed it takes that sun's colour and no hole is cut in it (Luke, 2026-12-23: a cloud is one body); night dims all of it alike. From far outside it is a stain: no arm's star hidden, none out-shone, none pale.
 *   7. the samples worked out never pass the budget.
 *   8. the old NEBULAE at 0 and at 100 the same, dot for dot (the place says, LIVING SKY part 2); a galaxy with none: without them; a portrait with no clouds has the old nine; motion off: still.
 *   9. a lit cloud's heart takes the colour of a sun in it (by place, from its 4 nearest: check-omega-gaslight-real, LIVING SKY part 6).
 *  10. behind a hole that bends the sky it is seen where the sky's light comes from, none in the dark; before the hole, as ever.
 *  11. worked out again when the view has moved, not when it has not, and shared out over four pictures: none has more than 0.35 of
 *      it to do, and while the view turns and moves on it is where it would be if each had it all; a jump is worked out at once.
 *
 * Planted bugs: node Temp/omega-crowd/mutate-nebulae.cjs. Run: npm run checks -- --only check-starfieldplus-nebulae
 */
const assert = require('node:assert');
setTimeout(() => process.exit(3), 4 * 60_000).unref();
const kit = require('./omega-crowd/portrait-kit.cjs');
const { E, L, ST } = kit;
// This check tests the clouds' shape and light, not the colour pick: OMEGA's default COLOURS is now 'mix' (suns SKY), so pin 'rainbow' here.
{ const values = kit.VALUES; kit.VALUES = (changes = {}) => values({ colours: 'rainbow', ...changes }); }
const N = kit.of('starfieldplus', 'nebulae.ts');
const C = kit.of('cyclical', 'clouds.ts');
// (THE BLOOM lights the empty sky between the gas's dots: it has a check of its own.)
kit.of('starfieldplus', 'bloom.ts').BLOOM.on = false;

const [W, H] = [640, 360];
const BLACK = E.pixel(8, 8, 10);
const rgb = (c) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
const cam = (x = 0, y = 0, z = 0) => ({ x, y, z, rx: 1, ry: 0, rz: 0, ux: 0, uy: 1, uz: 0, fx: 0, fy: 0, fz: 1, focal: 352 });
const look = (more = {}) => ({ thick: 0.6, palette: kit.palette, colours: 'dyes', ground: BLACK, clock: 0, radius: 4000, endCells: 60, ...more });
/** A cloud drawn by itself on an empty sky (or on `pixels`), the camera at the middle looking down z. */
function alone(clouds, { w = W, h = H, camera = cam(), pixels = new Uint32Array(w * h), ...more } = {}) {
  N.drawClouds(pixels, w, h, camera, [clouds].flat(), look(more));
  return pixels;
}
const moved = (cloud, x, y, z) => ({ ...cloud, x, y, z });
const bare = (cloud) => ({ ...cloud, stars: new Float32Array(0) });
/** Two pictures the same, cell for cell (or not). */
const apart = (a, b) => a.reduce((s, c, n) => s + (c === b[n] ? 0 : 1), 0);
const same = (a, b, what) => assert.equal(apart(a, b), 0, what);
const notSame = (a, b, what) => assert.notEqual(apart(a, b), 0, what);
const share = (n, of) => n / Math.max(1, of);
const SPIRAL_R = L.RADIUS.spiral;
const all = (kind, seeds) => seeds.flatMap((s) => C.makeClouds(kind, s, L.RADIUS[kind]));
const SEEDS = Array.from({ length: 24 }, (_, n) => 1000 + n * 37);
const SPIRALS = all('spiral', SEEDS);
const LIT = SPIRALS.filter((c) => c.kind === 'lit');
const DARK = SPIRALS.filter((c) => c.kind === 'dark');
/** How bright each block of 8 by 8 cells is on the whole, 0 to 1. */
function blocks(pixels, w = W, h = H) {
  const [bw, bh] = [w >> 3, h >> 3];
  const out = new Float32Array(bw * bh);
  for (let y = 0; y < bh * 8; y += 1) for (let x = 0; x < bw * 8; x += 1) out[(y >> 3) * bw + (x >> 3)] += Math.max(...rgb(pixels[y * w + x])) / (255 * 64);
  return { bw, bh, out };
}

/* ---- 1. whose clouds are whose */
{
  const a = C.makeClouds('spiral', 1998, SPIRAL_R);
  assert.deepStrictEqual(C.makeClouds('spiral', 1998, SPIRAL_R), a, "a galaxy's clouds are the same every time");
  const seen = new Set(SEEDS.map((s) => C.makeClouds('spiral', s, SPIRAL_R).map((c) => `${Math.round(c.x)},${Math.round(c.z)},${c.kind}`).join(' ')));
  assert.equal(seen.size, SEEDS.length, "no two galaxies' clouds are alike");
  for (const [kind, [least, most]] of Object.entries(C.CLOUD_COUNT)) {
    const counts = SEEDS.map((s) => C.makeClouds(kind, s, L.RADIUS[kind]).length);
    assert.ok(Math.min(...counts) >= least && Math.max(...counts) <= most, `a ${kind} has ${least} to ${most} clouds: ${counts}`);
    assert.ok(new Set(counts).size > 1, `${kind}s do not all have as many`);
  }
  for (const cloud of [...SPIRALS, ...all('dwarf', SEEDS), ...all('giant', SEEDS)]) {
    const lobes = cloud.lobes.length / 4;
    assert.ok(lobes >= 5 && lobes <= 9, `five to nine lobes: ${lobes}`);
    assert.ok(cloud.r >= 260 && cloud.r <= 900, `260 to 900 in size: ${cloud.r}`);
    for (let n = 0; n < lobes; n += 1) {
      const [x, y, z, r] = cloud.lobes.slice(n * 4, n * 4 + 4);
      assert.ok(r >= cloud.r * 0.349 && r <= cloud.r * 0.701, `a lobe 0.35 to 0.7 of it: ${r / cloud.r}`);
      assert.ok(Math.hypot(x, y, z) <= cloud.r * 0.601, `a lobe within 0.6 of it: ${Math.hypot(x, y, z) / cloud.r}`);
    }
  }
  // (LIVING SKY part 2: how many of each the field keeps: `check-omega-clouds`. Here: a spiral has all three.)
  const of = (kind) => share(SPIRALS.filter((c) => c.kind === kind).length, SPIRALS.length);
  for (const kind of ['lit', 'blue', 'dark']) assert.ok(of(kind) > 0.04, `a spiral's are lit, blue and dark: ${kind} ${of(kind).toFixed(2)}`);
}

/* ---- 2. in its disc (where on its arms: `check-omega-clouds`) */
{
  for (const c of SPIRALS) {
    const r = Math.hypot(c.x, c.z);
    assert.ok(r >= SPIRAL_R * 0.1 && r <= SPIRAL_R * 1.15, `0.1 to 1.15 of the way out: ${(r / SPIRAL_R).toFixed(2)}`);
    assert.ok(Math.abs(c.y) <= 60.01, `within 60 of the plane: ${c.y}`);
  }
}

/* ---- 3. not a disc */
{
  // One round ball of gas: all that is not round in it is the noise.
  let [ragged, dips] = [0, 0];
  const balls = LIT.slice(0, 12);
  for (const of of balls) {
    const ball = bare({ ...moved(of, 0, 0, 900), lobes: Float32Array.from([0, 0, 0, 400]), r: 400, reach: 400, hot: { x: 0, y: 0, z: 0 } });
    const { bw, bh, out } = blocks(alone(ball));
    const at = (x, y) => (x < 0 || y < 0 || x >= bw || y >= bh ? 0 : out[y * bw + x]);
    let [least, most] = [Infinity, 0];
    for (let n = 0; n < 32; n += 1) {
      let far = 0;
      for (let d = 0; d < 24; d += 0.5) if (at(Math.floor(bw / 2 + Math.cos((n * Math.PI) / 16) * d), Math.floor(bh / 2 + Math.sin((n * Math.PI) / 16) * d)) > 0.05) far = d;
      least = Math.min(least, far);
      most = Math.max(most, far);
    }
    if (most >= Math.max(1, least) * 1.5) ragged += 1;
    // A dark run: along a row or a column by its middle, half as bright as what is each side of it.
    let dip = false;
    for (const line of [...[-6, -3, 0, 3, 6].map((o) => Array.from({ length: 25 }, (_, k) => at((bw >> 1) + k - 12, (bh >> 1) + o))), ...[-6, -3, 0, 3, 6].map((o) => Array.from({ length: 25 }, (_, k) => at((bw >> 1) + o, (bh >> 1) + k - 12)))]) {
      for (let k = 3; k < line.length - 3; k += 1) if (line[k] < 0.5 * Math.min(Math.max(...line.slice(0, k)), Math.max(...line.slice(k + 1)))) dip = true;
    }
    if (dip) dips += 1;
  }
  assert.ok(ragged >= balls.length * 0.75, `a ball of gas is not round on the screen: ${ragged} of ${balls.length}`);
  assert.ok(dips === balls.length, `dark runs through its lit middle: ${dips} of ${balls.length}`);
  // Every lit cloud: two inks, four tones, as it is drawn at full strength (a weak one is thinner and paler, its tones fewer:
  // LIVING SKY part 2, 0.35 to 1 by its place; check-omega-clouds holds that).
  for (const cloud of LIT.slice(0, 12)) {
    const pixels = alone(bare(moved({ ...cloud, strength: 1 }, 0, 0, cloud.r * 1.6)));
    const hues = new Array(24).fill(0);
    const tones = new Array(8).fill(0);
    let lit = 0;
    for (const c of pixels) {
      if (c === 0) continue;
      lit += 1;
      const [r, g, b] = rgb(c);
      const most = Math.max(r, g, b);
      const span = most - Math.min(r, g, b);
      const hue = span === 0 ? 0 : most === r ? ((g - b) / span + 6) % 6 : most === g ? (b - r) / span + 2 : (r - g) / span + 4;
      hues[Math.floor(hue * 4) % 24] += 1;
      tones[most >> 5] += 1;
    }
    assert.ok(lit > 4000, `a cloud near by is big: ${lit} cells`);
    const inks = hues.filter((n) => n > lit * 0.05).length;
    const steps = tones.filter((n) => n > lit * 0.02).length;
    assert.ok(inks >= 2, `two inks in a cloud (${cloud.inks}): ${inks}`);
    assert.ok(steps >= 4, `four tones in a cloud: ${steps} (${tones}; ${cloud.inks}, strength ${cloud.strength}, r ${Math.round(cloud.r)}, number ${LIT.indexOf(cloud)})`);
  }
}

/* ---- 4. a dark one blots out what is behind it */
{
  const grain = E.pixel(250, 240, 220);
  const field = () => Uint32Array.from({ length: W * H }, (_, n) => ((n * 7 + Math.floor(n / W) * 3) % 5 === 0 ? grain : 0));
  let found = 0;
  for (const cloud of DARK.slice(0, 8)) {
    // At full strength (a weak one is thinner, LIVING SKY part 2: check-omega-clouds).
    const after = alone(bare(moved({ ...cloud, strength: 1 }, 0, 0, cloud.r * 1.8)), { pixels: field() });
    const before = field();
    let [clear, dark] = [0, 0];
    for (let y = 0; y < H; y += 8) {
      for (let x = 0; x < W; x += 8) {
        let left = 0;
        for (let j = 0; j < 8; j += 1) for (let i = 0; i < 8; i += 1) if (after[(y + j) * W + x + i] === grain) left += 1;
        if (left === 0) dark += 1;
        // Well outside all of it every one is left.
        const off = Math.hypot(x + 4 - W / 2, y + 4 - H / 2);
        if (off > (cloud.reach * 352) / Math.sqrt((cloud.r * 1.8) ** 2 - cloud.reach ** 2) + 24) {
          clear += 1;
          let was = 0;
          for (let j = 0; j < 8; j += 1) for (let i = 0; i < 8; i += 1) if (before[(y + j) * W + x + i] === grain) was += 1;
          assert.equal(left, was, 'no grain is lost outside it');
        }
      }
    }
    assert.ok(clear > 100, 'some of the sky is outside it');
    if (dark >= 60) found += 1;
  }
  assert.ok(found >= 7, `a dark cloud leaves no grain where it is thick: ${found} of 8`);
  // In a galaxy, seen from outside: over its own grains.
  let blotted = 0;
  for (const seed of [4711, 1998, 815]) {
    const world = kit.galaxy('spiral', seed, { tilt: 0.6 }).world;
    const only = (clouds) => {
      const w2 = { ...world, portrait: { ...world.portrait, clouds } };
      const { state, e } = kit.stateAt(w2, W, H, VALUES, 40, 0.5);
      return kit.picture(state, VALUES, W, H, e);
    };
    const VALUES = kit.VALUES({ nebulae: 100, orbits: 0 });
    const [none, some] = [only([]), only(world.portrait.clouds.filter((c) => c.kind === 'dark'))];
    for (let n = 0; n < none.length; n += 1) if (none[n] !== 0 && Math.max(...rgb(some[n])) < Math.max(...rgb(none[n])) * 0.5) blotted += 1;
  }
  assert.ok(blotted > 150, `a galaxy's dark clouds blot its own grains: ${blotted} cells`);
}

/* ---- 5. near ones slide across far ones */
{
  const small = bare({ ...LIT[0], r: 150, reach: 150, lobes: Float32Array.from([0, 0, 0, 120]), hot: { x: 0, y: 0, z: 0 } });
  const middle = (z, x) => {
    const pixels = alone(moved(small, 0, 0, z), { w: 1200, camera: cam(x) });
    let [sum, n] = [0, 0];
    for (let k = 0; k < pixels.length; k += 1) if (pixels[k] !== 0) [sum, n] = [sum + (k % 1200), n + 1];
    assert.ok(n > 50, `the cloud ${z} away is seen: ${n}`);
    return sum / n;
  };
  const near = middle(600, 0) - middle(600, 300);
  const far = middle(2400, 0) - middle(2400, 300);
  assert.ok(near > 100 && near >= far * 3, `a near one moves 3 times as far: ${near.toFixed(0)} cells to ${far.toFixed(0)}`);
}

/* ---- 6. from within */
{
  // (At ratio 1. With G1 (SCALE-STRETCH 17.1: a system drawn STARS 211 times smaller, 24 rolls more)'s gear on, the walls, gaps and stars hold as well; but the suns sharing the cloud are truly STARS times
  // as far, far sparks the brighter gas keeps under it, so 'the suns in it glow on it' is the followed sun's alone: 2026-12-18.)
  const STRETCH = kit.of('starfieldplus', 'stretch.ts');
  const gear = STRETCH.RATIOS.STARS;
  STRETCH.gearStars(false);
  // (TRUE BODIES, 2026-12-22: and the true width, a ruler of its own: with it alone on the suns sharing the cloud are 52 times as far, as with the gear.)
  const wide = STRETCH.RATIOS.SUN !== 1;
  STRETCH.trueSun(false);
  STRETCH.trueMoons(false);
  const VALUES = kit.VALUES({ orbits: 0 });
  // (The sky as it is just before the gas is laid on it, and just after: the suns and their glow come later.)
  const drawClouds = N.drawClouds;
  let [before, after] = [null, null];
  // (NIGHT SKY's law sleeps in this world of ratio 1: `night` has it whole, as it is close to a star in OMEGA.)
  const FAR = kit.of('starfieldplus', 'faraway.ts').farNow;
  let night = false;
  N.drawClouds = (pixels, ...rest) => {
    before = pixels.slice();
    const { along } = FAR;
    if (night) FAR.along = 1;
    drawClouds(pixels, ...rest);
    FAR.along = along;
    after = pixels.slice();
  };
  let [glows, glowing] = [0, 0];
  let tried = 0;
  let mostLit = 0;
  for (const seed of [1998, 4711, 4242, 1111, 2222, 3333]) {
    const { world } = kit.galaxy('spiral', seed, { home: seed === 1998 });
    for (const cloud of world.portrait.clouds.filter((c) => c.kind === 'lit')) {
      const k = world.systems.findIndex((s) => Math.hypot(s.x - cloud.x, s.y - cloud.y, s.z - cloud.z) < cloud.r * 0.3);
      if (k < 0 || tried >= 6) continue;
      const seen = (clouds) => {
        // (No field, so no wisps, LIVING SKY part 4: a cell lit after the gas is then a sun's glow, not a wisp's veil.)
        const { state, e } = kit.stateAt({ ...world, portrait: { ...world.portrait, clouds, field: undefined } }, W, H, VALUES, k, 0);
        return { pixels: kit.picture(state, VALUES, W, H, e), state, before, after };
      };
      const { pixels: without, before: sky } = seen([]);
      const { pixels: within, state, after: gas } = seen([cloud]);
      night = true;
      const { pixels: atNight } = seen([cloud]);
      night = false;
      let [empty, lit, bright, near, nearBright, stars, shown] = [0, 0, 0, 0, 0, 0, 0];
      const s = state.systems[k];
      const c = ST.galaxyCameraOf(state);
      // (The camera in it too, and not only the sun.)
      if (Math.hypot(c.x - cloud.x, c.y - cloud.y, c.z - cloud.z) > cloud.r * 0.6) continue;
      tried += 1;
      const depth = (s.x - c.x) * c.fx + (s.y - c.y) * c.fy + (s.z - c.z) * c.fz;
      const reach = (s.reach * c.focal) / depth;
      for (let n = 0; n < within.length; n += 1) {
        if (sky[n] !== 0) [stars, shown] = [stars + 1, shown + (gas[n] === sky[n] ? 1 : 0)];
        // A cell of a sun's glow (it comes after, on an empty cell), the gas there too: is it on the gas?
        else if (without[n] !== 0 && gas[n] !== 0) [glows, glowing] = [glows + 1, glowing + (within[n] !== gas[n] ? 1 : 0)];
        if (without[n] !== 0) continue;
        empty += 1;
        const top = Math.max(...rgb(within[n]));
        if (Math.hypot((n % W) - W / 2, Math.floor(n / W) - H / 2) < reach * 0.6) [near, nearBright] = [near + 1, nearBright + Math.max(...rgb(atNight[n]))];
        if (within[n] === 0) continue;
        lit += 1;
        bright += top;
      }
      if (process.env.DEBUG) console.log(seed, k, cloud.r.toFixed(0), (Math.hypot(c.x - cloud.x, c.y - cloud.y, c.z - cloud.z) / cloud.r).toFixed(2), share(lit, empty).toFixed(2), share(bright, lit).toFixed(0), near, share(nearBright, near).toFixed(0), 'stars', share(shown, stars).toFixed(3), JSON.stringify(N.CLOUDS_DREW));
      assert.ok(share(lit, empty) >= 0.03, `inside a cloud its far walls are seen: ${(share(lit, empty) * 100).toFixed(0)}%`);
      assert.ok(share(lit, empty) < 0.7, `and dark gaps between them: ${(share(lit, empty) * 100).toFixed(0)}%`);
      // (Counted as they are when the gas is laid on them: the suns' glows come after.)
      assert.ok(share(shown, stars) > 0.97, `and the stars show through: ${(share(shown, stars) * 100).toFixed(0)}%`);
      mostLit = Math.max(mostLit, share(lit, empty));
      assert.ok(share(bright, lit) < 190, `and thinly: ${share(bright, lit).toFixed(0)} of 255`);
      if (near > 200) assert.ok(share(nearBright, near) < 85, `thinner still before its planets, by night: ${share(nearBright, near).toFixed(0)} of 255`);
    }
  }
  N.drawClouds = drawClouds;
  if (process.env.DEBUG) console.log({ glows, glowing });
  assert.ok(glows > 1000 && share(glowing, glows) > 0.9, `the suns in it glow on it: ${glowing} cells of ${glows}`);
  STRETCH.RATIOS.STARS = gear;
  STRETCH.trueSun(wide);
  STRETCH.trueMoons(wide);
  assert.ok(tried >= 4, `systems inside clouds were found: ${tried}`);
  assert.ok(mostLit > 0.3, `and they are no wisp: ${(mostLit * 100).toFixed(0)}%`);
  // By itself: it is thinner from its middle than from just outside it, and thinner still before the planets of the sun you are at.
  const mean = (pixels, near = Infinity) => {
    let [sum, n] = [0, 0];
    for (let k = 0; k < pixels.length; k += 1) if (Math.hypot((k % W) - W / 2, Math.floor(k / W) - H / 2) < near) [sum, n] = [sum + Math.max(...rgb(pixels[k])), n + 1];
    return sum / n;
  };
  const ball = (z) => bare({ ...moved(LIT[0], 0, 0, z), r: 600, reach: 600, lobes: Float32Array.from([0, 0, 0, 600]), hot: { x: 0, y: 0, z: 0 } });
  const middle = mean(alone(ball(60)));
  // (Against the same ball seen from 10 outside its edge, through all of it: from within 0.24 of that; as thick within as out, 0.31.)
  const outside = mean(alone(ball(610)));
  if (process.env.DEBUG) console.log({ middle, outside });
  assert.ok(middle > 5 && middle < outside * 0.28, `thinner from within: ${middle.toFixed(1)}, from just outside ${outside.toFixed(1)}`);
  // Right in its heart, all of it nearer than the clear air reaches: its far part is seen all the same.
  const heart = mean(alone({ ...ball(60), lobes: Float32Array.from([0, 0, 0, 220]) }));
  if (process.env.DEBUG) console.log({ heart });
  assert.ok(heart > 3, `a small lobe all round you is not lost: ${heart.toFixed(1)}`);
  // ROUND THE SUN FOLLOWED: the gas about it lit in its colour, and no hole cut in it, for a sun in it or one only before it. (Till 2026-12-23 a clear hollow
  // was: it made a ring of the cloud, that jumped from star to star.)
  const green = E.pixel(60, 255, 80);
  const ring = (pixels, from, to) => {
    let [light, hue, n, lit] = [0, 0, 0, 0];
    for (let k = 0; k < pixels.length; k += 1) {
      const off = Math.hypot((k % W) - W / 2, Math.floor(k / W) - H / 2);
      if (off < from || off >= to) continue;
      const [r, g, b] = rgb(pixels[k]);
      [light, n] = [light + Math.max(r, g, b), n + 1];
      if (pixels[k] !== 0) [hue, lit] = [hue + (g - (r + b) / 2) / Math.max(r, g, b), lit + 1];
    }
    return { light: light / n, hue: hue / Math.max(1, lit) };
  };
  const sun = (z) => ({ x: 0, y: 0, z, colour: green });
  const balls = LIT.slice(0, 8).map((c) => bare({ ...moved(c, 0, 0, 1500), r: 600, reach: 600, lobes: Float32Array.from([0, 0, 0, 600]), hot: { x: 0, y: 0, z: 0 } }));
  for (const [n, b] of balls.entries()) for (const z of [1500, 90]) {
    const [whole, lit] = [alone(b), alone(b, { sun: sun(z) })];
    for (const [from, to] of [[0, 20], [35, 60], [50, 80]]) {
      const [was, now] = [ring(whole, from, to), ring(lit, from, to)];
      // (Its brightest ink turning from red half to green loses up to 0.4 of this measure; the old hollow left under 3 of 255.)
      if (was.light > 20) assert.ok(now.light > was.light * 0.6, `no hole round the sun followed (cloud ${n}, sun ${z} off, ${from} to ${to} cells from it): ${was.light.toFixed(0)} to ${now.light.toFixed(0)}`);
    }
    if (ring(whole, 0, 20).light > 20) assert.ok(ring(lit, 0, 20).hue > ring(whole, 0, 20).hue + 0.2, `the gas round it is lit by it: ${ring(whole, 0, 20).hue.toFixed(2)} to ${ring(lit, 0, 20).hue.toFixed(2)}`);
  }
  assert.ok(balls.filter((b) => ring(alone(b), 0, 20).light > 20).length >= 4, 'most of them have gas where the sun is');
  // AT A STAR, seen from outside: thin enough that worlds and orbits read against it, by night's dimming of all of it alike.
  const by = (along) => { FAR.along = along; const out = balls.map((b) => alone(b)); FAR.along = 0; return out; };
  const [byDay, byNight] = [by(0), by(1)];
  for (const [n, d] of byDay.entries()) for (const [from, to] of [[0, 30], [50, 80], [90, 120]]) {
    const [was, now] = [ring(d, from, to).light, ring(byNight[n], from, to).light];
    if (was > 20) assert.ok(now > was * 0.2 && now < was * 0.6, `thin all over before the planets you are at (cloud ${n}, ${from} to ${to} cells): ${was.toFixed(0)} to ${now.toFixed(0)}`);
  }
}

/* ---- 6b. from far outside: a stain in the arms */
{
  const values = kit.VALUES({ nebulae: 60, orbits: 0 });
  for (const seed of [1998, 4711]) {
    const { world } = kit.galaxy('spiral', seed, { home: seed === 1998, tilt: null });
    // At a sun in a lit cloud (LIVING SKY part 2 deals the clouds by the field, so sun 40 is no longer in one).
    const inCloud = world.systems.findIndex((s) => world.portrait.clouds.some((c) => c.kind === 'lit' && Math.hypot(s.x - c.x, s.y - c.y, s.z - c.z) < c.r * 0.3));
    const k = inCloud < 0 ? 40 : inCloud;
    const seen = (clouds, p) => {
      const { state, e } = kit.stateAt({ ...world, portrait: { ...world.portrait, clouds } }, W, H, values, k, p);
      return kit.picture(state, values, W, H, e);
    };
    const [none, some] = [seen([], 0.7), seen(world.portrait.clouds, 0.7)];
    let [hidden, stars, gas, least] = [0, [], [], 0];
    const top = (c) => Math.max(...rgb(c));
    const ground = top(kit.ground);
    for (let n = 0; n < none.length; n += 1) {
      if (none[n] !== 0) {
        stars.push(top(none[n]));
        if (some[n] !== none[n]) hidden += 1;
      } else if (some[n] !== 0) {
        gas.push(top(some[n]));
        // Its own hue: how grey the light it adds to the sky is, 0 to 1 (0.16 and 0.32 as drawn).
        const lift = rgb(some[n]).map((v, i) => Math.max(0, v - rgb(kit.ground)[i]));
        least += Math.min(...lift) / Math.max(1, ...lift);
      }
    }
    const at = (list, part) => list.sort((a, b) => a - b)[Math.floor(list.length * part)];
    if (process.env.DEBUG) console.log({ seed, hidden, stars: stars.length, gas: gas.length, least, star: at(stars, 0.5), gasMost: at(gas, 0.98), ground });
    assert.ok(gas.length > 150, `a stain is seen: ${gas.length} cells`);
    assert.ok(hidden < none.length * 0.0005, `no star of an arm is hidden: ${hidden}`); // (A few faint lights are drawn later, on empty cells only.)
    assert.ok(at(gas, 0.98) <= at(stars, 0.5), `no brighter than the arm's stars: ${at(gas, 0.98)} to ${at(stars, 0.5)}`);
    assert.ok(share(least, gas.length) < 0.45, `nor pale: ${share(least, gas.length).toFixed(2)} (seed ${seed}, ${gas.length} cells)`);
    // And rolling in it grows to its full self.
    const full = seen(world.portrait.clouds, 0);
    const bare0 = seen([], 0);
    let bright = 0;
    for (let n = 0; n < full.length; n += 1) if (bare0[n] === 0 && top(full[n]) > 150) bright += 1;
    assert.ok(seed !== 1998 || bright > 1000, `from inside, its full self: ${bright} cells`);
  }
}

/* ---- 7. its budget */
{
  const crowd = Array.from({ length: 60 }, (_, n) => bare(moved(LIT[n % LIT.length], ((n * 37) % 100) * 12 - 600, ((n * 61) % 100) * 6 - 300, 1300 + n * 40)));
  alone(crowd);
  assert.ok(N.CLOUDS_DREW.samples > N.MOST_SAMPLES * 0.4, `a crowded sky is drawn: ${N.CLOUDS_DREW.samples}`);
  assert.ok(N.CLOUDS_DREW.samples <= N.MOST_SAMPLES, `never more samples than ${N.MOST_SAMPLES}: ${N.CLOUDS_DREW.samples}`);
  assert.ok(N.CLOUDS_DREW.clouds < 60, 'the rest go without');
  assert.ok(N.MOST_SAMPLES <= (W * H) / 2, 'half a screen at the most');
  // The bigger half of those left out are not the nearest: the great ones are kept.
  alone([...crowd, bare(moved(LIT[0], 0, 0, 900))]);
  for (const seed of SEEDS.slice(0, 8)) {
    const clouds = C.makeClouds('spiral', seed, SPIRAL_R);
    for (let t = 0; t < 8; t += 1) {
      const [x, z] = [Math.cos(t) * SPIRAL_R * 0.5, Math.sin(t) * SPIRAL_R * 0.5];
      alone(clouds, { camera: cam(x, 60, z) });
      assert.ok(N.CLOUDS_DREW.samples <= N.MOST_SAMPLES, `never past the budget: ${N.CLOUDS_DREW.samples}`);
    }
  }
}

/* ---- 8. none */
{
  const { world } = kit.galaxy('spiral', 4711);
  const none = { ...world, portrait: { ...world.portrait, clouds: [] } };
  const old = { ...world, portrait: { ...world.portrait, clouds: undefined } };
  const seen = (of, nebulae, { p = 0, clock = null, still = false } = {}) => {
    // (The knob's value laid straight on: OMEGA's window has no NEBULAE now, LIVING SKY part 2, so a reader's is never read in.)
    const values = { ...kit.VALUES({}), nebulae };
    const { state, e } = kit.stateAt(of, W, H, values, 40, p, { still });
    if (clock !== null) state.t = clock; // (ONE WORLD CLOCK: the gas goes by world time.)
    // (Each worked out afresh: not the last one's, kept.)
    N.drawClouds(new Uint32Array(64), 8, 8, cam(), [moved(LIT[0], 0, 0, 900)], look());
    N.drawClouds(new Uint32Array(64), 8, 8, cam(), [], look());
    return kit.picture(state, values, W, H, e);
  };
  // LIVING SKY part 2: the place says how thick they are, not the old knob.
  for (const p of [0, 0.5]) same(seen(world, 0, { p }), seen(world, 100, { p }), `the old NEBULAE at 0 and at 100: dot for dot the same (p ${p})`);
  notSame(seen(world, 0), seen(none, 0), 'they are there, whatever the old knob says');
  // (The empty sky outside OMEGA's galaxies has the old nine still.)
  N.drawClouds(new Uint32Array(4), 2, 2, cam(), [], look());
  const nine = seen(old, 60);
  assert.equal(N.CLOUDS_DREW.samples, 0, 'a portrait with no clouds draws none');
  notSame(nine, seen(old, 0), 'but the old nine');
  notSame(nine, seen(none, 60), 'and one with clouds does not draw the old nine');
  // Motion off: still. (Where nothing else of the sky is: the planets keep their places by the clock.)
  for (const still of [true, false]) {
    const [a, b, c, d] = [world, none].flatMap((of) => [40, 4000].map((clock) => seen(of, 60, { still, clock })));
    let changed = 0;
    for (let n = 0; n < a.length; n += 1) if (c[n] === 0 && d[n] === 0 && a[n] !== b[n]) changed += 1;
    if (still) assert.ok(changed < 40, `motion off: the gas is still: ${changed} cells changed`);
    else assert.ok(changed > 1000, `motion on: it stirs: ${changed} cells changed`);
  }
  same(alone(moved(LIT[0], 0, 0, 900), { thick: 0 }), new Uint32Array(W * H), 'NEBULAE 0 draws nothing');
  const [little, much] = [0.2, 1].map((thick) => alone(bare(moved(LIT[0], 0, 0, 900)), { thick }).reduce((s, c) => s + Math.max(...rgb(c)), 0));
  assert.ok(much > little * 1.3, `the knob thickens them: ${little} to ${much}`);
  // At the far end, where the cosmos's own dot takes over: none.
  N.drawClouds(new Uint32Array(W * H), W, H, cam(0, 0, -4000 * 24), [moved(LIT[0], 0, 0, 0)], look());
  assert.equal(N.CLOUDS_DREW.cells, 0, 'none at the far end');
}

/* ---- 9. its heart in the colour of the sun in it */
{
  const mint = E.pixel(60, 255, 80); // (a sun no cloud has the colour of)
  const cloud = bare({ ...moved(LIT[0], 0, 0, 1100), hot: { x: 0, y: 0, z: 0 }, inks: ['orchid', 'brilliant-pink', 'salmon'], lobes: Float32Array.from([0, 0, 0, 380]), r: 400, reach: 400 });
  const sun = (x, heat, radius = 8) => ({ x, y: 0, z: 1100, radius, heat });
  /** How green the gas is by its middle, and by its edge, less how pink. */
  const green = (pixels) => {
    const sums = [[0, 0], [0, 0]];
    for (let n = 0; n < pixels.length; n += 1) {
      if (pixels[n] === 0) continue;
      const off = Math.hypot((n % W) - W / 2, Math.floor(n / W) - H / 2);
      const where = off < 30 ? 0 : off > 78 ? 1 : -1;
      if (where < 0) continue;
      const [r, g, b] = rgb(pixels[n]);
      sums[where][0] += (g - (r + b) / 2) / Math.max(r, g, b);
      sums[where][1] += 1;
    }
    return sums.map(([s, n]) => s / Math.max(1, n));
  };
  // (Lit from its middle all the while, by a sun that has no colour of its own, so only the colour changes.)
  const seen = (suns, colours, of = cloud) => green(alone(of, { suns, sunColour: (k) => colours[k] }));
  const own = seen([], []);
  const taken = seen([sun(0, 0.9)], [mint]);
  assert.ok(taken[0] > own[0] + 0.15, `its heart takes the colour of the sun in it: ${own[0].toFixed(2)} to ${taken[0].toFixed(2)}`);
  // (Its edge and the suns past 0.8 of its size: LIVING SKY part 6 lights a cloud by place from its 4 nearest suns, so a sun lights
  // the gas near it wherever it is, the edge too: Temp/check-omega-gaslight-real.cjs holds that.)
  assert.equal(N.sunWithin(cloud, { suns: [sun(10, 0.2), sun(60, 0.9), sun(20, 0.5)], sunColour: () => 1 }), 1, 'the brightest one');
  assert.equal(N.sunWithin(cloud, { suns: [sun(10, 0.2), sun(60, 0.9), sun(20, 0.5)], sunColour: (k) => (k === 1 ? 0 : 1) }), 2, 'of those shown');
  // In the sky: the suns are handed on.
  let heard = 0;
  const { world } = kit.galaxy('spiral', 1998, { home: true });
  const values = kit.VALUES({});
  const inIt = world.portrait.clouds.find((c) => c.kind !== 'dark' && world.systems.some((s) => Math.hypot(s.x - c.x, s.y - c.y, s.z - c.z) < c.r * 0.5));
  const k = world.systems.findIndex((s) => Math.hypot(s.x - inIt.x, s.y - inIt.y, s.z - inIt.z) < inIt.r * 0.5);
  const draw = (heat) => {
    const lit = world.systems.map((s) => ({ ...s, heat }));
    const w2 = { ...world, systems: lit, portrait: { ...world.portrait, clouds: [inIt] } };
    const { state, e } = kit.stateAt(w2, W, H, values, k, 0);
    const a = kit.picture(state, values, W, H, e);
    const w3 = kit.stateAt({ ...w2, portrait: { ...w2.portrait, clouds: [] } }, W, H, values, k, 0);
    const b = kit.picture(w3.state, values, W, H, w3.e);
    const sum = [0, 0, 0];
    for (let n = 0; n < a.length; n += 1) if (b[n] === 0 && a[n] !== 0) rgb(a[n]).forEach((v, i) => (sum[i] += v));
    return sum.map((v) => v / (sum[0] + sum[1] + sum[2]));
  };
  const [cool, hot] = [draw(0.1), draw(0.9)];
  heard = Math.max(...cool.map((v, i) => Math.abs(v - hot[i])));
  assert.ok(heard > 0.03, `the sky it is in takes its sun's colour: ${heard.toFixed(3)}`);
}

/* ---- 10. round a hole that bends the sky */
{
  const [across, down] = [(W + 1) >> 1, (H + 1) >> 1];
  const sky = (turn, hole) => {
    const s = { x: new Float32Array(across * down), y: new Float32Array(across * down), z: new Float32Array(across * down), hole };
    for (let gy = 0; gy < down; gy += 1) {
      for (let gx = 0; gx < across; gx += 1) {
        const d = turn((gx * 2 - W / 2) / 352, (H / 2 - gy * 2) / 352);
        const l = d === null ? 1 : Math.hypot(...d);
        [s.x[gy * across + gx], s.y[gy * across + gx], s.z[gy * across + gx]] = d === null ? [0, 0, 0] : d.map((v) => v / l);
      }
    }
    return s;
  };
  const hole = (distance) => ({ ex: 0, ey: 0, ez: 1, distance, ring: 0.2, edge: 0.1 });
  const cloud = bare(moved(LIT[1], 500, 0, 1600));
  const straight = alone(cloud);
  const middle = (pixels) => {
    let [sum, n] = [0, 0];
    pixels.forEach((c, k) => {
      if (c !== 0) [sum, n] = [sum + (k % W), n + 1];
    });
    return sum / Math.max(1, n);
  };
  const mirrored = alone(cloud, { sky: sky((a, b) => [-a, b, 1], hole(5)) });
  assert.ok(middle(straight) > W / 2 + 40 && middle(mirrored) < W / 2 - 40, `seen where the sky's light comes from: ${middle(straight).toFixed(0)} to ${middle(mirrored).toFixed(0)}`);
  same(alone(cloud, { sky: sky(() => null, hole(5)) }), new Uint32Array(W * H), "none in the hole's dark");
  same(alone(cloud, { sky: sky((a, b) => [-a, b, 1], hole(9000)) }), straight, 'one nearer than the hole is not bent');
  same(alone(cloud, { sky: null }), straight, 'with no hole none is');
  // At the heart itself.
  const { world } = kit.galaxy('spiral', 1998, { home: true });
  const values = kit.VALUES({});
  const { state, e } = kit.stateAt(world, W, H, values, 40, 0);
  ST.goToHeart(state, 40, values);
  for (let n = 0; n < 200; n += 1) ST.starfieldplusEngine.step(state, values, { ...e, dt: 0.1 });
  Object.assign(state.visit, { arrive: 1, zoom: 1, shown: 1, yaw: 2 });
  for (let n = 0; n < 30; n += 1) ST.starfieldplusEngine.step(state, values, { ...e, dt: 0.1 });
  const G = kit.of('starfieldplus', 'grand.ts');
  // (The clouds the sim shows there: LIVING SKY part 2 hands it those the gas left holds, as strong as it leaves them.)
  const drawClouds = N.drawClouds;
  let shown = world.portrait.clouds;
  N.drawClouds = (pixels, w, h, camera, clouds, ...rest) => {
    shown = clouds;
    drawClouds(pixels, w, h, camera, clouds, ...rest);
  };
  const real = kit.picture(state, values, W, H, e);
  N.drawClouds = drawClouds;
  assert.ok(G.grand.on, 'the hole bends the sky there');
  const cells = N.CLOUDS_DREW.cells;
  const skyWas = G.skyX.reduce((s, v) => s + (v !== 0 ? 1 : 0), 0);
  // (The sky is not wiped here any more: since GRAND SPEED (74243556) a picture of the very same view keeps the sky it worked
  // out, so the picture below leaves it as the sim's own for this view, which the bent clouds are drawn with.)
  // (Fewer since LIVING SKY part 2 deals them by the field: 672 at its heart; 2,000 before.)
  assert.ok(real.length > 0 && cells > 400, `clouds are seen round it: ${cells} cells`);
  // (The same clouds, the same camera, with no hole: not the same picture.)
  const flat = new Uint32Array(W * H);
  const bent = new Uint32Array(W * H);
  kit.picture(state, values, W, H, e);
  const given = look({ radius: world.portrait.radius, endCells: world.portrait.endCells });
  N.drawClouds(flat, W, H, ST.galaxyCameraOf(state), shown.map(bare), given);
  N.drawClouds(bent, W, H, ST.galaxyCameraOf(state), shown.map(bare), { ...given, sky: { x: G.skyX, y: G.skyY, z: G.skyZ, hole: G.grand } });
  let differ = 0;
  for (let n = 0; n < flat.length; n += 1) if ((flat[n] === 0) !== (bent[n] === 0)) differ += 1;
  assert.ok(differ > 3000, `bent: ${differ} cells differ`);
  let [there, as] = [0, 0];
  for (let n = 0; n < bent.length; n += 1) if (bent[n] !== 0 && flat[n] === 0) [there, as] = [there + 1, as + (real[n] !== 0 ? 1 : 0)];
  // By the sim's own sky (the ways it worked out for this picture): the clouds the hole bends round it show, as many as unbent
  // (a heart among its veils, those near and behind you no more taking all the time: they did, and 26 cells were left).
  const [seenFlat, seenBent] = [flat, bent].map((p) => p.filter((c) => c !== 0).length);
  assert.ok(skyWas > 1000, `the sim worked out its sky's ways: ${skyWas}`);
  assert.ok(seenBent > seenFlat * 0.3 && seenBent > 10000, `the clouds behind the hole show bent round it: ${seenBent} cells, ${seenFlat} unbent`);
  assert.ok(there > 1000 && share(as, there) > 0.9, `and the sim draws them there itself: ${(share(as, there) * 100).toFixed(0)}% of ${there}`);
}

/* ---- 11. worked out no oftener than it must be */
{
  // (A great one, as the first was before LIVING SKY part 2 dealt them by place: a small one is so few squares of 8 cells that
  // its dither alone is a tenth of its light.)
  const clouds = [bare(moved(LIT.slice(0, 8).reduce((a, c) => (c.r > a.r ? c : a)), 0, 0, 1500))];
  const at = (camera, more = {}) => {
    const pixels = new Uint32Array(W * H);
    N.drawClouds(pixels, W, H, camera, clouds, look({ keep: true, ...more }));
    return { pixels, kept: N.CLOUDS_DREW.kept, samples: N.CLOUDS_DREW.samples };
  };
  const turned = (cells) => {
    const a = cells / 352;
    return { ...cam(), fx: Math.sin(a), fz: Math.cos(a), rx: Math.cos(a), rz: -Math.sin(a) };
  };
  const first = at(cam());
  const run = Array.from({ length: 10 }, () => at(cam()));
  const [T, F] = [true, false];
  assert.equal(N.SHARE.pictures, 4, 'shared out over four pictures');
  assert.deepEqual([first, ...run].map((r) => r.kept), [F, T, T, T, F, F, F, F, T, T, T], 'at rest it is worked out again after three pictures, over four');
  const shares = run.slice(3, 7).map((r) => r.samples);
  assert.equal(shares.reduce((a, b) => a + b), first.samples, `all of it between them: ${shares} of ${first.samples}`);
  assert.ok(Math.max(...shares) < first.samples * 0.35, `no picture has much of it to do: ${shares} of ${first.samples}`);
  for (const r of run) same(r.pixels, first.pixels, 'and they are all alike');
  for (const [what, camera, more] of [
    ['the view turned a cell', turned(1.2)],
    ['the view moved on', cam(0, 0, 60)],
    ['the view moved aside', cam(8, 0, 0)],
    ['the galaxy rolled', { ...cam(), rx: Math.cos(0.01), ry: Math.sin(0.01), ux: -Math.sin(0.01), uy: Math.cos(0.01) }],
    ['the knob', cam(), { thick: 0.3 }],
    ['the colours', cam(), { colours: 'rainbow' }],
    ['the ground', cam(), { ground: E.pixel(40, 10, 20) }],
  ]) {
    at(cam(), { keep: false });
    assert.equal(at(cam()).kept, true, `${what}: kept while still`);
    const second = at(camera, more);
    assert.equal(second.kept, false, `${what}: worked out again`);
    N.drawClouds(second.pixels.fill(0), W, H, camera, clouds, look(more));
    notSame(second.pixels, first.pixels, `${what}: another picture`);
  }
  at(cam());
  assert.equal(at(cam(), { keep: false }).kept, false, 'a picture alone is always worked out');
  const other = [bare(moved(LIT[1], 0, 0, 1500))];
  at(cam());
  N.drawClouds(new Uint32Array(W * H), W, H, cam(), other, look({ keep: true }));
  assert.equal(N.CLOUDS_DREW.kept, false, "another galaxy's are worked out");
  // All the while the view turns, moves on, moves aside or rolls: each picture is as if it had all been worked out for it (by the
  // light in squares of 8 cells, so no dot counts), and has no more than its share to do.
  const light = (pixels) => {
    const out = new Float64Array((W / 8) * (H / 8));
    pixels.forEach((c, n) => (out[Math.floor(n / W / 8) * (W / 8) + Math.floor((n % W) / 8)] += Math.max(...rgb(c))));
    return out;
  };
  const apartBy = (a, b) => {
    const [p, q] = [light(a), light(b)];
    return p.reduce((sum, v, n) => sum + Math.abs(v - q[n]), 0) / q.reduce((sum, v) => sum + v, 0);
  };
  const rolled = (a) => ({ ...cam(), rx: Math.cos(a), ry: Math.sin(a), ux: -Math.sin(a), uy: Math.cos(a) });
  for (const [what, way, most] of [
    ['turning slowly', (n) => turned(n * 0.3), 0.1],
    ['turning fast', (n) => turned(n * 5), 0.2],
    ['moving aside', (n) => cam(n * 12, 0, 0), 0.2],
    ['coming nearer', (n) => cam(0, 0, n * 12), 0.2],
    ['rolling', (n) => rolled(n * 0.03), 0.2],
  ]) {
    at(way(0), { keep: false });
    const pictures = Array.from({ length: 24 }, (_, n) => at(way(n + 1)));
    const whole = Array.from({ length: 24 }, (_, n) => at(way(n + 1), { keep: false }));
    const out = pictures.map((p, n) => apartBy(p.pixels, whole[n].pixels));
    const part = Math.max(...pictures.map((p, n) => p.samples / whole[n].samples));
    if (process.env.DEBUG) console.log(what, Math.max(...out).toFixed(3), part.toFixed(2));
    assert.ok(Math.max(...out) < most, `${what}: where it would be: ${(Math.max(...out) * 100).toFixed(0)}% out`);
    assert.ok(part < 0.45, `${what}: no picture has more than its share: ${(part * 100).toFixed(0)}%`);
  }
  // A jump: all of it at once, and right.
  for (const there of [turned(200), cam(700, 0, 0), { ...cam(), fz: -1, rx: -1 }]) {
    at(cam(), { keep: false });
    const jumped = at(there);
    same(jumped.pixels, at(there, { keep: false }).pixels, 'after a jump it is all worked out at once');
  }
}

console.log('check-starfieldplus-nebulae: ok');
