/**
 * A CLOUD STAYS WHERE IT IS (Luke, 2026-12-23: "they are really buggy and zip around as you zoom and dont look cohesive at all").
 * Slow rolls in to three stars by a great cloud, past other stars on the way, and out again, as OMEGA itself draws them; each cloud
 * near the way is drawn by itself on an empty sky and its light is measured:
 *   1. its light lies where the camera says its gas is, and spreads as wide as that gas is from there (this check's own reckoning of
 *      the lines of sight through its lobes, not the drawing's);
 *   2. no picture of it jumps: from one notch of the wheel to the next under 40% of its light is anywhere new;
 *   3. rolled out again, it is where it was, as bright;
 *   4. the star followed cuts no hole in it, near or far;
 *   5. night dims all of it alike where it stands: never brighter, never moved, never another shape, and still there at the end;
 *   6. at a star with a cloud behind it the gas is well under its light by day, so worlds and orbits read against it.
 * Run: node Temp/check-omega-cloud-stays.cjs   (CLOUD_STAYS_ROOT: a folder holding another tree's app/lib)   `--plants`: bugs put into a copy, each of
 * which must turn it red.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const X = require('./SPLIT-OMEGA/same-sky.cjs');

const HERE = path.join(__dirname, '..');
const FILE = path.join('app', 'lib', 'backdrops', 'starfieldplus', 'nebulae.ts');
const KEEPS = 'return { ...c, strength: (c.strength ?? 1) * left };';
const PLANTS = [
  ['clouds drawn off and shrunk near any star, as they were', KEEPS, 'const by = Math.max(1, 20 * (off / 240) ** 2) ** (0.42 * farNow.along); return { ...c, strength: (c.strength ?? 1) * left, x: x + (c.x - x) * by, y: y + (c.y - y) * by, z: z + (c.z - z) * by };'],
  ['a cloud made smaller where it stands', KEEPS, 'return { ...c, strength: (c.strength ?? 1) * left, r: c.r * (1 - 0.5 * along), reach: c.reach * (1 - 0.5 * along), lobes: c.lobes.map((v) => v * (1 - 0.5 * along)) };'],
  ['night all at once', 'const along = smooth(NIGHT_FROM, 1, farNow.along);', 'const along = farNow.along > 0.6 ? 1 : 0;'],
  ['no night at all: the gas as bright behind the worlds', 'const NIGHT_KEEPS = 0.4;', 'const NIGHT_KEEPS = 1;'],
  ['a hole round the star followed', '      const lift = there * (1 + 0.5 * k);', '      const lift = there * (1 + 0.5 * k); if (off2 < 90) { red[at] = green[at] = blue[at] = 0; continue; }'],
];
if (process.argv.includes('--plants')) {
  Promise.all(PLANTS.map(([name, from, to]) => new Promise((done) => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cloud-stays-'));
    fs.cpSync(path.join(HERE, 'app', 'lib'), path.join(tmp, 'app', 'lib'), { recursive: true });
    const text = fs.readFileSync(path.join(tmp, FILE), 'utf8').replace(/\r\n/g, '\n');
    assert.equal(text.split(from).length, 2, `the plant "${name}" finds its line once`);
    fs.writeFileSync(path.join(tmp, FILE), text.replace(from, () => to));
    let err = '';
    const run = spawn(process.execPath, [__filename], { env: { ...process.env, CLOUD_STAYS_ROOT: tmp } });
    run.stderr.on('data', (d) => (err += d));
    run.on('close', (code) => {
      fs.rmSync(tmp, { recursive: true, force: true });
      const said = /AssertionError[^\n]*?: ([^\n]*)/.exec(err)?.[1];
      console.log(`${code !== 0 && said ? 'caught' : 'MISSED'} ${name}: ${(said ?? err).slice(0, 170)}`);
      done(code !== 0 && said !== undefined);
    });
  }))).then((caught) => process.exit(caught.every(Boolean) ? 0 : 1));
} else {
  const L = X.loader(process.env.CLOUD_STAYS_ROOT ?? HERE);
  const N = L.of('starfieldplus/nebulae.ts');
  const A = L.of('starfieldplus/faraway.ts');
  const E = L.of('engine.ts');
  const O = L.of('cyclical/dive.ts').omegaEngine;
  const SKY = X.SIM(L);
  const DEBUG = process.env.DEBUG !== undefined;
  const [W, H, B] = [256, 144, 8];
  const [BW, BH] = [W / B, H / B];
  const p = X.omega(L, {});
  p.env.still = true; // (Motion off: the gas does not stir, so all that changes is the view.)
  const g = p.sky();
  const PALETTE = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 60) % 200 + 55, (n * 57 + 140) % 200 + 55, (n * 151 + 60) % 200 + 55)]));

  const real = N.drawClouds;
  let asked = null;
  N.drawClouds = (pixels, w, h, camera, clouds, look) => { asked = { camera: { ...camera }, clouds, look }; real(pixels, w, h, camera, clouds, look); };
  const gas = new Uint32Array(W * H);
  /** One cloud's light from the last picture's camera, on an empty sky, block by block. (Its newborn stars left out: they are not its gas.) */
  const none = new Float32Array(0);
  const alone = (cloud, more = {}) => {
    gas.fill(0);
    real(gas, W, H, asked.camera, [{ ...cloud, stars: none }], { ...asked.look, keep: false, fade: false, novas: null, flow: null, sky: null, owner: undefined, ...more });
    const b = new Float64Array(BW * BH);
    for (let i = 0; i < gas.length; i += 1) if (gas[i] !== 0) b[Math.floor(i / W / B) * BW + Math.floor((i % W) / B)] += Math.max(gas[i] & 255, (gas[i] >> 8) & 255, (gas[i] >> 16) & 255);
    return b;
  };
  /** The same, by this check's own reckoning: how much gas each block's line of sight goes through, ball by ball. */
  const reckoned = ({ x, y, z, lobes }) => {
    const c = asked.camera;
    const b = new Float64Array(BW * BH);
    for (let j = 0; j < BH; j += 1) for (let i = 0; i < BW; i += 1) {
      const [u, v] = [((i + 0.5) * B - W / 2) / c.focal, (H / 2 - (j + 0.5) * B) / c.focal];
      const d = [c.fx + u * c.rx + v * c.ux, c.fy + u * c.ry + v * c.uy, c.fz + u * c.rz + v * c.uz];
      const dd = d[0] ** 2 + d[1] ** 2 + d[2] ** 2;
      let through = 0;
      for (let n = 0; n < lobes.length; n += 4) {
        const m = [x + lobes[n] - c.x, y + lobes[n + 1] - c.y, z + lobes[n + 2] - c.z];
        const along = (m[0] * d[0] + m[1] * d[1] + m[2] * d[2]) / dd;
        const left = lobes[n + 3] ** 2 - (m[0] ** 2 + m[1] ** 2 + m[2] ** 2 - along * along * dd);
        if (left > 0 && along > 0) through += left / lobes[n + 3] ** 2;
      }
      b[j * BW + i] = Math.min(1, through);
    }
    return b;
  };
  const shape = (b) => {
    let [t, x, y, s] = [0, 0, 0, 0];
    for (let n = 0; n < b.length; n += 1) { t += b[n]; x += b[n] * (n % BW); y += b[n] * Math.floor(n / BW); }
    [x, y] = [x / t, y / t];
    for (let n = 0; n < b.length; n += 1) s += b[n] * ((n % BW - x) ** 2 + (Math.floor(n / BW) - y) ** 2);
    return { light: t, x: x * B, y: y * B, wide: Math.sqrt(s / t) * B };
  };
  /** How much of a cloud's light is somewhere new from one picture to another, 0 to 1. */
  const changed = (a, b) => { let [d, t] = [0, 0]; for (let n = 0; n < a.length; n += 1) { d += Math.abs(a[n] - b[n]); t += Math.max(a[n], b[n]); } return d / Math.max(1, t); };
  const spread = (a, b) => { const [s, t] = [shape(a).light, shape(b).light]; return changed(a.map((v) => (v / s) * 1e5), b.map((v) => (v / t) * 1e5)); };
  A.AWAY.pace = 1; // (The law at once where the view has it, not some pictures after: its pace is check-omega-nightsky's.)
  /** The view so many rolls out, the sky's own time and the way it is looked at held (worlds go round and the view leans after them: not asked here). */
  const held = ['t', 'heldT', 'clock', 'simT'].map((key) => [key, g[key]]);
  const way = { yaw: 0, pitch: 0.3 };
  const roll = (n) => {
    const zoom = 1.25 ** n;
    Object.assign(g.visit, { zoom, shown: zoom, swing: 0, ...way });
    p.skip(1);
    for (const [key, at] of held) g[key] = at;
    O.render(p.state, p.v, p.pixels, PALETTE, p.env);
  };
  /** Every claim is asked to the end: the first and the worst are not hidden behind one another. */
  const broken = new Map();
  const must = (ok, claim, how) => { if (!ok) broken.set(claim, [...(broken.get(claim) ?? []), how]); };
  const awayOf = (c) => Math.hypot(c.x - asked.camera.x, c.y - asked.camera.y, c.z - asked.camera.z) / c.r;

  const face = (cloud, k) => {
    SKY.goTo(g, k, p.gv());
    p.skip(1);
    g.visit.arrive = 1;
    p.skip(2);
    const s = g.systems[k];
    way.yaw = Math.atan2(cloud.x - s.x, cloud.z - s.z);
  };
  const [IN, OUT] = [34, 2];
  /** Its light with no night on it, from where the last picture was seen. */
  const byDay = (cloud) => { const law = A.farNow.along; A.farNow.along = 0; const b = alone(cloud); A.farNow.along = law; return b; };
  // Three stars just outside a great lit cloud, each by another one, the view turned to it: a cloud well in the picture (by day) from the star itself and from far out.
  const ways = [];
  for (const cloud of g.portrait.clouds) {
    if (cloud.kind === 'dark' || ways.length === 3) continue;
    const near = g.systems.flatMap((s, k) => { const off = Math.hypot(s.x - cloud.x, s.y - cloud.y, s.z - cloud.z) / cloud.r; return off > 1.5 && off < 2.4 && s.planets.length > 1 ? [k] : []; }).slice(0, 4);
    const k = near.find((one) => { face(cloud, one); return [IN, OUT].every((n) => { roll(n); return shape(byDay(cloud)).light > 1e5; }); });
    if (k !== undefined) ways.push([cloud, k]);
  }
  assert.equal(ways.length, 3, 'three stars by a cloud were found');
  let [pictures, worst, off, wider, passed, least] = [0, 0, 0, 0, 0, 9];
  for (const [cloud, k] of ways) {
    face(cloud, k);
    const s = g.systems[k];
    const seen = new Map();
    let was = null;
    let whole = null;
    for (let n = IN; n >= OUT; n -= 1) {
      roll(n);
      const near = A.farNow.along;
      if (near > 0 && near < 1) passed += 1;
      const now = alone(cloud);
      const [is, ought] = [shape(now), shape(reckoned(cloud))];
      pictures += 1;
      seen.set(n, now);
      if (DEBUG) console.log(k, n, near.toFixed(2), 'away', awayOf(cloud).toFixed(2), 'light', is.light.toFixed(0), 'at', is.x.toFixed(0), is.y.toFixed(0), 'ought', ought.x.toFixed(0), ought.y.toFixed(0), 'wide', is.wide.toFixed(1), ought.wide.toFixed(1), 'new', was === null ? '-' : changed(was, now).toFixed(2));
      if (was !== null) {
        const jump = changed(was, now);
        worst = Math.max(worst, jump);
        must(jump < 0.4, 'no picture of a cloud jumps', `${(jump * 100).toFixed(0)}% of its light is new at one notch, ${n} rolls from star ${k}`);
      }
      must(is.light > 0, 'the cloud is there', `${n} rolls from star ${k}`);
      if (is.light === 0) { [was, whole] = [now, now]; continue; }
      const drift = Math.hypot(is.x - ought.x, is.y - ought.y) / ought.wide;
      off = Math.max(off, drift);
      wider = Math.max(wider, Math.abs(Math.log(is.wide / ought.wide)));
      must(drift < 0.6, 'its light lies where the camera says its gas is', `${drift.toFixed(2)} of its width off, ${n} rolls from star ${k}`);
      must(is.wide > ought.wide * 0.75 && is.wide < ought.wide * 1.25, 'and is as wide as its gas is from there', `${is.wide.toFixed(0)} cells for ${ought.wide.toFixed(0)}, ${n} rolls from star ${k}`);
      // The star followed cuts no hole: the blocks round it as bright with it followed as with none.
      const free = alone(cloud, { sun: null });
      const { camera: c } = asked;
      const d = [s.x - c.x, s.y - c.y, s.z - c.z];
      const depth = d[0] * c.fx + d[1] * c.fy + d[2] * c.fz;
      const [sx, sy] = [W / 2 + ((d[0] * c.rx + d[1] * c.ry + d[2] * c.rz) / depth) * c.focal, H / 2 - ((d[0] * c.ux + d[1] * c.uy + d[2] * c.uz) / depth) * c.focal];
      let [with_, without] = [0, 0];
      for (let b = 0; b < now.length; b += 1) if (Math.hypot(((b % BW) + 0.5) * B - sx, (Math.floor(b / BW) + 0.5) * B - sy) < 30) [with_, without] = [with_ + now[b], without + free[b]];
      // (The gas there takes the star's own colour, so its brightest ink may lose up to a third: a hole takes all of it.)
      if (without > 4000) least = Math.min(least, with_ / without);
      if (without > 4000) must(with_ > without * 0.65, 'the star followed cuts no hole in it', `${((with_ / without) * 100).toFixed(0)}% of its light round star ${k}, ${n} rolls out`);
      [was, whole] = [now, n === OUT ? now : whole];
    }
    // At the star: night by itself, the camera standing.
    const law = A.farNow.along;
    assert.equal(law, 1, 'close to a star the law is whole');
    A.farNow.along = 0;
    const day = alone(cloud);
    let before = shape(day).light;
    for (let a = 0.05; a <= 1.0001; a += 0.05) {
      A.farNow.along = Math.min(1, a);
      const now = alone(cloud);
      const { light } = shape(now);
      must(light <= before * 1.001, 'night never brightens it', `${before.toFixed(0)} to ${light.toFixed(0)}, ${a.toFixed(2)} along`);
      must(light > before * 0.75, 'nor puts it out at a line', `${before.toFixed(0)} to ${light.toFixed(0)}, ${a.toFixed(2)} along`);
      must(spread(day, now) < 0.3, 'night leaves its place and its shape', `${(spread(day, now) * 100).toFixed(0)}% of it is elsewhere, ${a.toFixed(2)} along`);
      before = light;
    }
    A.farNow.along = law;
    const kept = shape(whole).light / shape(day).light;
    if (DEBUG) console.log('star', k, 'night keeps', kept.toFixed(2), 'shape', spread(day, whole).toFixed(2));
    must(kept < 0.6, 'its worlds read against it', `the gas behind them keeps ${(kept * 100).toFixed(0)}% of its light`);
    must(kept > 0.15, 'and it is still there', `${(kept * 100).toFixed(0)}%`);
    for (const n of [8, 14, 20, 27, IN]) {
      roll(n);
      const back = changed(seen.get(n), alone(cloud));
      must(back < 0.02, 'rolled out again it is where it was', `${(back * 100).toFixed(0)}% elsewhere, ${n} rolls from star ${k}`);
    }
  }
  assert.ok(passed > 40, `the ways went through the law's whole wind (${passed} pictures)`);
  assert.ok(broken.size === 0, [...broken].map(([claim, how]) => `NOT SO: ${claim} (${how.length} times; ${how[0]})`).join(' | '));
  console.log(`check-omega-cloud-stays: ${pictures} pictures of 3 clouds; the most of one new at a notch ${(worst * 100).toFixed(0)}%, the farthest its light is from its gas ${off.toFixed(2)} of its width, its width out by ${(wider * 100).toFixed(0)}% at the most; round the star followed at least ${(least * 100).toFixed(0)}% of its light`);
}
