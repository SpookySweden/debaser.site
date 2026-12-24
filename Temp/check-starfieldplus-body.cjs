/*
 * OMEGA GRAND part 2 (a galaxy's body from within, app/lib/backdrops/starfieldplus/body.ts) and part 9's
 * lit grains (cyclical/grains.ts, `lightGrains`): THINK's GRAND.md.
 *
 *   1. the sky from inside a spiral is its own disc: its plane a band, its heart the bright way; a dark lane along each arm;
 *   2. no grain nearer than 250, and none between you and the sun you are at;
 *   3. it has depth: move aside and what is near goes by fastest;
 *   4. cells struck by many grains are brighter, the first few of the grains keep the whole's lights, dust hides what is behind it;
 *   5. the haze: on the band's own cells only, never on a lit one, in colours `bodyColours` knows, the mean of its grains';
 *   6. round the giant hole it bends as the rest of the sky does: behind it, not before it;
 *   7. the suns you can visit: far ones go quiet, not the near dozen, the hottest, or the one you are at;
 *   8. grains take the colour of the sun beside them, and only a lit one's;
 *   9. round the giant hole they are thickest, thicker and thicker right up to it (THE HOLE IS FAR) and all the way round it, none in it; they wheel about it, the nearer the
 *      faster, and stand still where the clock does;
 *  10. from outside they are sharp and single: no haze.
 *
 * That STARFIELDPLUS's own sky is dot for dot what it was: the pinned pictures in Temp/check-starfieldplus.cjs.
 * Planted bugs: node Temp/omega-grand/mutate-body.cjs. What it costs: node Temp/omega-grand/bench-body.cjs. Run: npm run checks -- --only check-starfieldplus-body
 */
const assert = require('node:assert');
const crypto = require('node:crypto');
setTimeout(() => process.exit(3), 4 * 60_000).unref();
const kit = require('./omega-crowd/portrait-kit.cjs');
const B = kit.of('starfieldplus', 'body.ts');
const HOLE = kit.of('starfieldplus', 'grand.ts');
const G = kit.of('cyclical', 'grains.ts');
const FAR = kit.of('starfieldplus', 'hole-far.ts');
/** THE HOLE IS FAR: the dark of a galaxy's hole by its mass, as it is drawn (units); the hole of a galaxy of the kit's. */
const darkOf = (kind, seed, lay) => FAR.darkOf({ r: lay.heart.r, truly: { dark: kit.PL.darkOfSuns(kit.PL.heartOf(kind, seed).suns, L.LY_PER_UNIT), gulf: lay.gulf } });
const { E, L } = kit;

const N = 361;
const WHITE = E.pixel(255, 255, 255);
const GROUND = E.pixel(0, 0, 0);
const INKS = new Uint32Array(256).fill(WHITE);
/** A camera at a place, looking a way (and which way is up), ninety degrees across. */
function cameraAt(x, y, z, [fx, fy, fz], [ux, uy, uz] = [0, 1, 0], focal = N / 2) {
  const f = Math.hypot(fx, fy, fz);
  const [a, b, c] = [fx / f, fy / f, fz / f];
  let [rx, ry, rz] = [uy * c - uz * b, uz * a - ux * c, ux * b - uy * a];
  const r = Math.hypot(rx, ry, rz);
  [rx, ry, rz] = [rx / r, ry / r, rz / r];
  return { x, y, z, fx: a, fy: b, fz: c, rx, ry, rz, ux: b * rz - c * ry, uy: c * rx - a * rz, uz: a * ry - b * rx, focal };
}
const some = (list, more = {}) => ({
  n: list.length,
  x: Float32Array.from(list, (p) => p[0]),
  y: Float32Array.from(list, (p) => p[1]),
  z: Float32Array.from(list, (p) => p[2]),
  heat: new Uint8Array(list.length).fill(128),
  rank: new Uint8Array(list.length).fill(128),
  light: new Uint8Array(list.length).fill(1),
  ...more,
});
/** Grains drawn alone (no haze unless asked), into a picture N cells each way. */
function draw(grains, camera, more = {}, pixels = new Uint32Array(N * N)) {
  const drawn = B.drawBody(pixels, N, N, camera, { radius: 2200, endCells: 2, endFlat: 1, endTilt: 0, grains }, { count: grains.n, stands: 1, sun: { x: camera.x, y: camera.y, z: camera.z }, light: 1, small: 0, ground: GROUND, white: WHITE, inks: INKS, haze: 0, ...more });
  return { drawn, pixels };
}
const cellsOf = (pixels) => {
  const out = [];
  for (let i = 0; i < pixels.length; i += 1) if (pixels[i] !== 0) out.push([i % N, Math.floor(i / N), pixels[i]]);
  return out;
};
const ch = (c) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
const sumOf = (c) => ch(c).reduce((t, v) => t + v, 0);
const FACES = [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]];
HOLE.grand.on = false;

const { world: spiral, lay } = kit.galaxy('spiral', 4711);
const giant = kit.galaxy('giant', 815);
const body = spiral.portrait.grains;
const home = spiral.systems.reduce((best, s) => (Math.abs(Math.hypot(s.x, s.z) - 1400) + Math.abs(s.y) < Math.abs(Math.hypot(best.x, best.z) - 1400) + Math.abs(best.y) ? s : best));

/* ---- 1. the disc from inside */
{
  const heart = Math.hypot(home.x, home.y, home.z);
  const to = [-home.x / heart, -home.y / heart, -home.z / heart];
  let [low, high, toward, away] = [0, 0, 0, 0];
  for (const face of FACES) {
    const camera = cameraAt(home.x, home.y, home.z, face, face[1] === 0 ? [0, 1, 0] : [0, 0, 1]);
    const { pixels } = draw(body, camera);
    for (const [x, y] of cellsOf(pixels)) {
      const [a, b] = [(x + 0.5 - N / 2) / camera.focal, (N / 2 - y - 0.5) / camera.focal];
      const l = Math.hypot(a, b, 1);
      const d = ['x', 'y', 'z'].map((k) => (camera[`f${k}`] + a * camera[`r${k}`] + b * camera[`u${k}`]) / l);
      const up = Math.abs(Math.asin(d[1])) * (180 / Math.PI);
      if (up < 12) low += 1;
      if (up > 30) high += 1;
      const c = d[0] * to[0] + d[1] * to[1] + d[2] * to[2];
      if (c > Math.cos(Math.PI / 6)) toward += 1;
      if (c < -Math.cos(Math.PI / 6)) away += 1;
    }
  }
  assert.ok(low >= 8 * high, `cells lit along the disc against well off it: ${low} to ${high}`);
  assert.ok(toward >= 4 * away, `cells lit toward the heart against away from it: ${toward} to ${away}`);
  // The lane: nothing in it, and (seen from over it) a run of empty cells along each arm.
  const arms = L.armsOf('spiral', 4711);
  const g = spiral.portrait.radius / L.RADIUS.spiral;
  let inside = 0;
  for (let n = 0; n < body.n; n += 1) {
    if (Math.hypot(body.x[n], body.z[n]) < G.LANE.out * spiral.portrait.radius) continue;
    const off = G.insideArm(arms, body.x[n], body.z[n], g);
    if (off > G.LANE.from + 1e-3 && off < G.LANE.to - 1e-3) inside += 1;
  }
  assert.equal(inside, 0, 'no grain in the dark lanes');
  const over = cameraAt(0, 3200, 0, [0, -1, 0], [0, 0, 1], N * 1.1);
  const flat = { ...body, y: new Float32Array(body.n) };
  const { pixels } = draw(flat, over);
  let longest = 0;
  for (let arm = 0; arm < arms.arms; arm += 1) {
    let run = 0;
    for (let r = 0.3 * 2200 * g; r < 0.6 * 2200 * g; r += 4) {
      const turn = L.armAngle(arms, arm, r, g) + (G.LANE.from + G.LANE.to) / 2;
      const [dx, dy, dz] = [r * Math.cos(turn), -3200, r * Math.sin(turn)];
      const x = Math.floor(N / 2 + ((dx * over.rx + dz * over.rz) / 3200) * over.focal);
      const y = Math.floor(N / 2 - ((dx * over.ux + dz * over.uz) / 3200) * over.focal);
      assert.ok(dy < 0);
      run = pixels[y * N + x] === 0 ? run + 1 : 0;
      longest = Math.max(longest, run);
    }
  }
  assert.ok(longest >= 12, `an unbroken dark lane along an arm (${longest} steps)`);
  const digest = (o) => crypto.createHash('sha1').update(Buffer.from(o.x.buffer)).update(Buffer.from(o.z.buffer)).update(o.heat).digest('hex');
  assert.equal(digest(G.makeGrains('spiral', 4711, spiral.portrait.radius, lay.heart.r)), digest(body), 'the same galaxy every time');
  // No grain in the heart's dark, nor in the inner edge of the hot matter round it (as big as its mass makes them, `hole-far.ts`; and the stars go right up to there: a gulf would show).
  let nearest = Infinity;
  for (let n = 0; n < body.n; n += 1) nearest = Math.min(nearest, Math.hypot(body.x[n], body.y[n], body.z[n]));
  const dark = darkOf('spiral', 4711, lay);
  assert.ok(nearest > dark * 1.1, `nothing inside the heart's dark (${(nearest / dark).toFixed(2)} of its radii)`);
  assert.ok(nearest < lay.gulf / 100, `and the crowd goes on in toward it, no gulf round it (${nearest.toFixed(3)} of ${lay.gulf})`);
}

/* ---- 2. none near */
{
  const camera = cameraAt(0, 0, 0, [0, 0, 1]);
  const at = (z, more) => draw(some([[0, 0, z]]), camera, more).drawn;
  assert.equal(at(249), 0, 'no grain at 249');
  assert.equal(at(251), 1, 'one at 251');
  const bright = (z) => sumOf(draw(some([[0.5, 0.5, z]]), camera).pixels[180 * N + 180]);
  assert.ok(bright(300) < bright(450) && bright(450) < bright(600), `it comes in from there (${bright(300)}, ${bright(450)}, ${bright(600)})`);
  const sun = { x: 0, y: 0, z: 2000 };
  assert.equal(at(790, { sun }), 0, 'none a little of the way to the sun followed');
  assert.equal(at(810, { sun }), 1, 'but past four tenths of it');
  assert.equal(at(-900), 0, 'none behind');
}

/* ---- 3. depth */
{
  // (Toward the heart: the one way there are sure to be some near and some far.)
  const camera = cameraAt(home.x, home.y, home.z, [-home.x, 0, -home.z]);
  const moved = { ...camera, x: camera.x + 200 * camera.rx, z: camera.z + 200 * camera.rz };
  const shifts = { near: [], far: [] };
  for (let n = 0; n < body.n; n += 1) {
    const [dx, dy, dz] = [body.x[n] - camera.x, body.y[n] - camera.y, body.z[n] - camera.z];
    const d = Math.hypot(dx, dy, dz);
    const which = d > 420 && d < 800 ? 'near' : d > 2400 ? 'far' : null;
    if (which === null || shifts[which].length >= 60) continue;
    const one = some([[body.x[n], body.y[n], body.z[n]]]);
    const [a, b] = [cellsOf(draw(one, camera).pixels), cellsOf(draw(one, moved).pixels)];
    if (a.length === 1 && b.length === 1) shifts[which].push(Math.abs(a[0][0] - b[0][0]));
  }
  const mean = (list) => list.reduce((t, v) => t + v, 0) / list.length;
  assert.ok(shifts.near.length > 12 && shifts.far.length > 12, `grains near and far (${shifts.near.length}, ${shifts.far.length})`);
  assert.ok(mean(shifts.near) >= 3 * mean(shifts.far), `moved aside, the near ones go by ${mean(shifts.near).toFixed(1)} cells, the far ones ${mean(shifts.far).toFixed(1)}`);
}

/* ---- 4. piling up, the first few, dust */
{
  const camera = cameraAt(0, 0, 0, [0, 0, 1]);
  const pile = (many) => sumOf(draw(some(Array.from({ length: many }, () => [0.5, 0.5, 2000])), camera).pixels[180 * N + 180]);
  assert.ok(pile(2) > pile(1) && pile(4) > pile(2) && pile(8) > pile(4) && pile(3) === pile(2), `brighter at 2, 4 and 8 grains to a cell (${[1, 2, 3, 4, 8].map(pile).join(', ')})`);
  const lights = [0, 1, 2, 3].map((light) => sumOf(draw(some([[0.5, 0.5, 2000]], { light: Uint8Array.of(light) }), camera).pixels[180 * N + 180]) / 765);
  lights.forEach((v, n) => assert.ok(Math.abs(v - [0.22, 0.36, 0.55, 0.85][n]) < 0.01, `a grain's light ${n}: ${v.toFixed(2)}`));
  const near = sumOf(draw(some([[0.5, 0.5, 700]]), camera).pixels[180 * N + 180]);
  assert.ok(near > pile(1) * 1.2, `a near one is brighter than a far one (${near}, ${pile(1)})`);
  const share = (list, light) => list.reduce((t, v) => t + (v === light ? 1 : 0), 0) / list.length;
  for (let light = 0; light < 4; light += 1) {
    const [tenth, all] = [share([...body.light.slice(0, body.n / 10)], light), share([...body.light], light)];
    assert.ok(Math.abs(tenth - all) < 0.02 && Math.abs(all - [0.7, 0.22, 0.07, 0.01][light]) < 0.01, `light ${light}: ${all.toFixed(3)} of them, ${tenth.toFixed(3)} of the first tenth`);
  }
  const wall = some(Array.from({ length: 400 }, (_, n) => [(n % 20) * 4 - 40, Math.floor(n / 20) * 4 - 40, 3000]));
  const dust = { n: 8, x: new Float32Array(8), y: new Float32Array(8), z: new Float32Array(8).fill(1500), size: new Float32Array(8).fill(200) };
  const [open, hid, front] = [draw(wall, camera).drawn, draw({ ...wall, dust }, camera).drawn, draw({ ...wall, dust: { ...dust, z: new Float32Array(8).fill(3500) } }, camera).drawn];
  assert.equal(open, 400, 'with no dust all of them');
  assert.ok(hid < 60, `behind dust nearly none (${hid})`);
  assert.equal(front, 400, 'in front of it all of them');
}

/* ---- 5. the haze */
{
  const camera = cameraAt(home.x, home.y, home.z, [-home.x, -home.y, -home.z]);
  const blank = new Uint32Array(N * N);
  // Something there already, all down one side.
  for (let y = 0; y < N; y += 1) for (let x = 0; x < N / 4; x += 1) blank[y * N + x] = 0xff123456 >>> 0;
  const bare = draw(body, camera, {}, blank.slice()).pixels;
  const inks = Uint32Array.from({ length: 256 }, (_, n) => E.wheel(B.grainHue(n / 256)));
  const bareInk = draw(body, camera, { inks }, blank.slice()).pixels;
  const { pixels } = draw(body, camera, { inks, haze: 1 }, blank.slice());
  const colours = [];
  B.bodyColours(colours);
  const known = new Set(colours);
  assert.ok(colours.length > 0 && colours.length < 512, `the haze's colours (${colours.length})`);
  let hazy = 0;
  for (let i = 0; i < pixels.length; i += 1) {
    if (pixels[i] === bareInk[i]) continue;
    hazy += 1;
    const [x, y] = [i % N, Math.floor(i / N)];
    assert.equal(bareInk[i], 0, 'the haze is never on a lit cell');
    assert.ok(y % 2 === 0 && x % 2 === ((y >> 1) & 1), `the haze is on the band's cells (${x}, ${y})`);
    assert.ok(known.has(pixels[i]), "the haze's colours are all known");
  }
  assert.ok(hazy > 2500, `there is a haze toward the heart (${hazy} cells)`);
  assert.ok(bare.length === pixels.length);
  // Its colour: the mean of its grains', here red.
  const crowd = some(Array.from({ length: 900 }, (_, n) => [(n % 30) * 24 - 360, Math.floor(n / 30) * 24 - 360, 3000]));
  const red = draw(crowd, cameraAt(0, 0, 0, [0, 0, 1]), { inks: new Uint32Array(256).fill(E.pixel(255, 0, 0)), haze: 1 }).pixels;
  B.bodyColours((colours.length = 0, colours));
  assert.ok(cellsOf(red).length > 900 && colours.every((c) => ch(c)[0] > 0 && ch(c)[1] === 0 && ch(c)[2] === 0), 'the haze of red grains is red');
}

/* ---- 6. round the giant hole */
{
  const camera = cameraAt(0, 0, -1200, [0, 0, 1]);
  const hole = HOLE.grandRadius(10);
  HOLE.setGrand(camera, 0, 0, 0, hole, N, N);
  assert.ok(HOLE.grand.on, 'a hole that bends the sky');
  const at = (x, z, more) => cellsOf(draw(some([[x, 0, z]], { light: Uint8Array.of(0) }), camera, more).pixels);
  const off = (cells) => Math.min(...cells.map(([x]) => Math.abs(x - 180)));
  // Straight behind it, a little aside: seen out at the ring (where `bendPoint` puts it); in front of it, where it is.
  const true_ = (30 / 4200) * camera.focal;
  const bent = at(30, 3000);
  assert.ok(HOLE.bendPoint(camera, 30, 0, 3000, N, N), 'the hole bends that place');
  const wholly = HOLE.spot.x;
  assert.ok(bent.some(([x]) => x > 180 + 0.5 * (wholly - 180) && x <= Math.floor(wholly) + 1), `a grain behind the hole is seen out where the hole bends it to, or a little short (${bent.map((c) => c[0]).join(' ')}, not ${Math.floor(wholly)})`);
  // A crowd straight behind it makes no thin circle round it (a bubble with an edge): a soft band, and nothing past the ring.
  const many = 1500;
  const behind = some(Array.from({ length: many }, (_, n) => [Math.cos(n * 2.4) * 22 * Math.sqrt(n / many), Math.sin(n * 2.4) * 22 * Math.sqrt(n / many), 3000]), { light: new Uint8Array(many).fill(1) });
  const rings = new Array(80).fill(0);
  for (const [x, y] of cellsOf(draw(behind, camera).pixels)) rings[Math.min(79, Math.round(Math.hypot(x + 0.5 - 180, y + 0.5 - 180)))] += 1;
  const all = rings.reduce((t, v) => t + v, 0);
  const full = rings.map((v, r) => v / Math.max(1, r * Math.PI * 2));
  const peak = full.indexOf(Math.max(...full));
  assert.ok(Math.max(...rings) < 0.2 * all, `no more than a fifth of them on one circle (${Math.max(...rings)} of ${all})`);
  const last = full.findLastIndex((v) => v > 0.01);
  assert.ok(last - peak >= 3, `and it thins out to nothing past its thickest, not all at once (thickest at ${peak}, gone by ${last}: ${full.slice(peak, last + 1).map((v) => v.toFixed(2))})`);
  assert.ok(off(bent) > true_ + 5, `well out from where it is (${off(bent)})`);
  assert.ok(off(at(30, -300)) <= 12, 'a grain in front of it is where it is');
  assert.ok(off(at(30, 3000, { bend: 0 })) <= true_ + 1, 'with no bend it is where it is');
  // Close behind it, hardly.
  assert.ok(Math.abs(off(at(300, 40)) - Math.abs((300 / 1240) * camera.focal)) < 3, 'one hardly behind it hardly moves');
  // The haze goes with them.
  const crowd = some(Array.from({ length: 900 }, (_, n) => [(n % 30) * 3 - 45, Math.floor(n / 30) * 3 - 45, 3000]));
  const hazed = draw(crowd, camera, { haze: 1 }).pixels;
  const plain = draw(crowd, camera, { haze: 1, bend: 0 }).pixels;
  const round = (px) => cellsOf(px).filter(([x, y]) => { const d = Math.hypot(x - 180, y - 180); return d > 44 && d < 60; }).length;
  assert.ok(round(hazed) > 1.4 * round(plain), `the haze behind the hole goes out round it (${round(hazed)} cells there, ${round(plain)} unbent)`);
  HOLE.grand.on = false;
}

/* ---- 7. the suns go quiet */
{
  const camera = { x: home.x, y: home.y, z: home.z };
  const off = new Float32Array(spiral.systems.length * 3);
  const me = spiral.systems.indexOf(home);
  const far = spiral.systems.map((s) => Math.hypot(s.x - home.x, s.y - home.y, s.z - home.z));
  const quiet = B.quietSuns(spiral.systems, off, spiral.systems.length, camera, me);
  const dozen = [...far].sort((a, b) => a - b)[11];
  const hottest = spiral.systems.map((s) => s.heat).sort((a, b) => b - a)[Math.round(spiral.systems.length / 8) - 1];
  let hushed = 0;
  spiral.systems.forEach((s, k) => {
    if (k === me || far[k] <= dozen || s.heat >= hottest || far[k] <= B.QUIET_FROM) assert.equal(quiet[k], 0, `sun ${k} is as it was`);
    else if (far[k] >= B.QUIET) {
      assert.equal(quiet[k], 1, `sun ${k}, ${far[k].toFixed(0)} off, is quiet`);
      hushed += 1;
    } else assert.ok(quiet[k] >= 0 && quiet[k] <= 1, `sun ${k} is going quiet`);
  });
  assert.ok(hushed > spiral.systems.length / 3, `a good many are quiet (${hushed})`);
  // From well out past the edge, where none is near: still the nearest dozen.
  const out = { x: 4000, y: 0, z: 0 };
  const there = spiral.systems.map((s) => Math.hypot(s.x - out.x, s.y - out.y, s.z - out.z));
  const least = B.quietSuns(spiral.systems, off, spiral.systems.length, out, -1);
  const twelfth = [...there].sort((a, b) => a - b)[11];
  there.forEach((d, k) => d <= twelfth && assert.equal(least[k], 0, `sun ${k}, one of the nearest dozen, is as it was`));
  assert.equal(B.closeShare(Infinity), 1, 'all the grains from out here');
  assert.equal(B.closeShare(5), B.BODY_CLOSE, 'fewer close to a planet');
  for (let r = 10; r < 45; r += 0.5) assert.ok(B.closeShare(r + 0.5) >= B.closeShare(r) && B.closeShare(r + 0.5) - B.closeShare(r) < 0.05, 'by no jump');
}

/* ---- 8. grains by a sun */
{
  const systems = [{ x: 0, y: 0, z: 0 }, { x: 900, y: 0, z: 0 }];
  const places = [[60, 0, 0], [220, 0, 0], [450, 0, 430], [860, 0, 0], [-500, 0, 0]];
  const lit = G.lightGrains(some(places), systems);
  assert.deepEqual([...lit.sun], [0, 0, G.NO_SUN, 1, G.NO_SUN], 'each knows the sun nearest it, if one is near');
  assert.deepEqual([...lit.glow], [4, 1, 0, 4, 0], 'and how near');
  // The same as asked of every sun in turn.
  const all = G.lightGrains(body, spiral.systems);
  for (let n = 0; n < body.n; n += 97) {
    let [best, by] = [G.NO_SUN, G.LIT_REACH];
    spiral.systems.forEach((s, k) => {
      const d = Math.hypot(body.x[n] - s.x, body.y[n] - s.y, body.z[n] - s.z);
      if (d < by - 1e-3) [best, by] = [k, d];
    });
    assert.equal(all.sun[n], best, `grain ${n}: its nearest sun`);
    assert.equal(all.glow[n], best === G.NO_SUN ? 0 : Math.min(4, Math.ceil(5 * (1 - by / G.LIT_REACH) ** 2)), `grain ${n}: how near`);
  }
  const [own, red] = [E.pixel(0, 0, 255), E.pixel(255, 0, 0)];
  const camera = cameraAt(0, 0, -2000, [0, 0, 1], [0, 1, 0], 180);
  const colour = (grains, suns) => {
    const [cell] = cellsOf(draw(grains, camera, { inks: new Uint32Array(256).fill(own), suns }).pixels);
    return ch(cell[2]);
  };
  const one = (p) => G.lightGrains(some([p]), systems);
  const beside = colour(one([60, 0, 0]), [red, 0]);
  assert.ok(beside[0] > beside[2], `beside a red sun a blue grain is more red than blue (${beside})`);
  const part = colour(one([220, 0, 0]), [red, 0]);
  assert.ok(part[0] > 0 && part[0] < part[2], `farther off it is a little red (${part})`);
  assert.equal(colour(one([-500, 0, 0]), [red, 0])[0], 0, 'past its reach it is its own');
  const alone = colour(some([[60, 0, 0]]), [red, red]);
  assert.deepEqual(colour(one([60, 0, 0]), [0, red]), alone, 'by a sun put out it is its own');
  assert.deepEqual(colour(one([60, 0, 0]), undefined), alone, 'with no suns told it is its own');
}

/* ---- 9. the crowd round the heart */
{
  for (const [what, grains, r, dark] of [['spiral', body, lay.heart.r, darkOf('spiral', 4711, lay)], ['giant', giant.world.portrait.grains, giant.lay.heart.r, darkOf('giant', 815, giant.lay)]]) {
    // Those seen only from within. (THE HOLE IS FAR: the hole's own stars go close round it, at its true size, so the crowd fills where they were, thicker and thicker
    // right up to it; of those left where they were dealt there are few there still, so never as many as past them: under half, before.)
    const many = (from, to) => {
      let in_ = 0;
      for (let n = 0; n < grains.n; n += 1) {
        const d = Math.hypot(grains.x[n], grains.y[n], grains.z[n]) / r;
        if (grains.far[n] === 0 && d >= from && d < to) in_ += 1;
      }
      return in_;
    };
    const [under, past] = [many(11, 37), many(47, 70)];
    assert.ok(under > 300 && under < past, `${what}: fewer of them close in than farther out (${under}, ${past})`);
    const thick = (from, to) => many(from, to) / (to ** 3 - from ** 3);
    assert.ok(thick(47, 56) > 3 * thick(75, 100), `${what}: and thickest right there (${thick(47, 56).toFixed(4)}, ${thick(75, 100).toFixed(4)})`);
    const bands = [[1, 3], [3, 7], [7, 11], [11, 37], [47, 56], [75, 100]].map(([a, b]) => thick(a, b));
    for (let n = 1; n < bands.length; n += 1) assert.ok(bands[n - 1] > 1.2 * bands[n], `${what}: thicker at every step nearer (${bands.map((v) => v.toPrecision(2))})`);
    const round = new Array(24).fill(0);
    const dealt = new Array(24).fill(0);
    let least = Infinity;
    for (let n = 0; n < grains.n; n += 1) {
      const d = Math.hypot(grains.x[n], grains.z[n]) / r;
      least = Math.min(least, Math.hypot(grains.x[n], grains.y[n], grains.z[n]) / r);
      if (d < 18) round[Math.floor(((Math.atan2(grains.z[n], grains.x[n]) / Math.PI + 1) / 2) * 24) % 24] += 1;
      if (d >= 8 && d < 30) dealt[Math.floor(((Math.atan2(grains.z[n], grains.x[n]) / Math.PI + 1) / 2) * 24) % 24] += 1;
    }
    // (And out where those left as they were dealt are most of them: nearer in, those moved up to the hole would cover for them.)
    assert.ok(Math.min(...dealt) > 0.65 * (dealt.reduce((t, v) => t + v) / 24), `${what}: nor a little farther out (${dealt})`);
    assert.ok(Math.min(...round) > 0.6 * (round.reduce((t, v) => t + v) / 24), `${what}: no gap anywhere round it (${round})`);
    assert.ok(least * r > dark * 1.1, `${what}: none in its dark (the nearest ${((least * r) / dark).toFixed(2)} of its radii off)`);
  }
  // (Three giants whose dice put a grain of the crowd inside the hole, till it was kept clear as it always had been.)
  for (const seed of [1, 95, 122]) {
    const heart = kit.PL.heartOf('giant', seed);
    const dark = darkOf('giant', seed, { heart, gulf: L.gulfOf(heart.r) });
    const all = G.makeGrains('giant', seed, L.RADIUS.giant, heart.r);
    let near = Infinity;
    for (let n = 0; n < all.n; n += 1) near = Math.min(near, Math.hypot(all.x[n], all.y[n], all.z[n]));
    assert.ok(near > dark * 1.1, `giant ${seed}: none in its dark (the nearest ${(near / dark).toFixed(2)} of its radii off)`);
  }
  // Seen from straight over it: how far round a grain has gone.
  const over = cameraAt(0, 3000, 0, [0, -1, 0], [0, 0, 1], 600);
  const gone = (r, clock, heart = 20) => {
    const at = (c) => {
      const [cell] = cellsOf(draw(some([[r * 0.8, 0, r * 0.6]], { rank: Uint8Array.of(Math.round((r / 2200) * 255)) }), over, { heart, clock: c }).pixels);
      return Math.atan2(N / 2 - cell[1] - 0.5, cell[0] + 0.5 - N / 2);
    };
    return at(clock) - at(0);
  };
  const [near, mid] = [gone(300, 6), gone(600, 6)];
  assert.ok(near > 0.2 && near < 1 && mid > 0.05, `they wheel, the way its matter does, and slowly (${near.toFixed(2)}, ${mid.toFixed(2)})`);
  assert.ok(near > 2 * mid, 'the nearer the faster');
  assert.equal(gone(600, 60, 5), 0, 'well out from a small one they stand');
  assert.equal(gone(300, 6, 0), 0, 'round no heart they stand');
}

/* ---- 10. from outside */
{
  const camera = cameraAt(0, 2600, -3600, [0, -0.6, 0.8]);
  const inside = draw(body, camera, { haze: 1, small: 0 });
  const out = draw(body, camera, { haze: 1, small: 0, outside: 1 });
  const alone = draw(body, camera, { haze: 0, small: 0, outside: 1 });
  assert.ok(cellsOf(out.pixels).length < 0.8 * cellsOf(inside.pixels).length, 'no haze from outside');
  assert.deepEqual(cellsOf(out.pixels), cellsOf(alone.pixels), 'only the grains themselves');
  const bright = (outside) => sumOf(cellsOf(draw(some([[0, 0, 2000]]), cameraAt(0, 0, 0, [0, 0, 1]), { outside }).pixels)[0][2]) - sumOf(GROUND);
  assert.ok(bright(1) > 1.2 * bright(0), `and each of them brighter (${bright(0)}, ${bright(1)})`);
  // The galaxy as it was first drawn (Luke, 2026-12-11: "i do also like the left galaxy a lot"): its own few thousand stars, even
  // along the arms, dark between; no sun's colour on them; the rest come as the view comes in.
  const few = body.far.reduce((t, f) => t + (f > 0 ? 1 : 0), 0);
  assert.ok(few > 8000 && few < 12500, `so many of them seen from outside (${few})`);
  assert.ok(out.drawn <= few && out.drawn > 0.5 * few, `those and no others (${out.drawn})`);
  const half = draw(body, camera, { outside: 0.5 }).drawn;
  assert.ok(half > out.drawn * 1.3 && half < inside.drawn * 0.85, `the others go one by one (${inside.drawn}, ${half}, ${out.drawn})`);
  const bands = [0, 0];
  for (let n = 0; n < body.n; n += 1) if (body.far[n] > 1) bands[body.far[n] - 2] += 1;
  assert.ok(bands[1] > 5 * bands[0], `the arms against what is between them (${bands[1]} to ${bands[0]})`);
  const systems = [{ x: 0, y: 0, z: 2000 }];
  const tinted = (outside) => ch(cellsOf(draw(G.lightGrains({ ...some([[30, 0, 2000]]), far: Uint8Array.of(1) }, systems), cameraAt(0, 0, 0, [0, 0, 1]), { suns: [0xff0000ff], inks: new Uint32Array(256).fill(0xffff0000), outside }).pixels)[0][2])[0];
  assert.ok(tinted(0) > 60, `within, a sun lights the stars by it (${tinted(0)})`);
  assert.equal(tinted(1), 0, 'from outside none');
  assert.ok(tinted(0.7) < 0.2 * tinted(0), 'and not until the view is well inside');
  assert.equal(B.bodyCount({ grains: body }, 900, 1, 0), 900, 'from within, as many as asked');
  assert.ok(Math.abs((B.bodyCount({ grains: body }, 900, 1, 1) * few) / body.n - 900) < 5, 'from outside, enough of them that as many show');
}
console.log("ok: a galaxy's body from within");
