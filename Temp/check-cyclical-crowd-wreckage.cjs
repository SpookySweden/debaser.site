/**
 * CROWD's WRECKAGE (app/lib/backdrops/cyclical/crowd/wreckage.ts, OMEGA-STRUCTURE CROWD.md, C5), run on the real `shed`
 * (debris.ts) over 200 seeded collisions of every mass ratio and angle:
 *   1. total mass in = remnant + lumps + grains, to rounding; the centre of mass and the momentum are the two bodies' (to rounding);
 *   2. a fast crash leaves the remnant, 12 lumps (half each fragment's mass) and 120 grains (the other half, 10 a lump);
 *      a slow one leaves its merged remnant and no lumps and no grains;
 *   3. each lump's grains average back to the fragment (place and velocity) and share its mass equally;
 *   4. the grains lie on the ring (their distance from the remnant near the fragment's) and span bound and flying-away ones;
 *   5. the same crash, the same grains, to the bit; the input is never changed; and no random number is drawn (Math.random is
 *      made to throw while it runs);
 *   6. 120 grains made in under 0.2 ms (median).
 * WRECK_SRC names another source to test (the mutate script's plants). Run: node Temp/check-cyclical-crowd-wreckage.cjs
 */
const assert = require('node:assert/strict');
const { inTime } = require('./speed.cjs');
const path = require('node:path');
const { loadTs } = require('./cyclical/ts-load.cjs');

const DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical');
const REAL = path.join(DIR, 'crowd', 'wreckage.ts');
const Wk = loadTs(process.env.WRECK_SRC || REAL, REAL);
const D = loadTs(path.join(DIR, 'debris.ts'));
const GG = loadTs(path.join(DIR, '..', 'starfieldplus', 'powers.ts')).G;
const U = loadTs(path.join(DIR, '..', 'starfieldplus', 'universe.ts'));
const rand = U.seeded(2026);

/** Two bodies touching, closing at `ratio` x the pair's escape speed along a seeded direction. */
function collision(ratio) {
  const ma = 0.2 + rand() * 3;
  const mb = 0.05 + rand() * 3;
  const ra = 0.3 + rand() * 0.6;
  const rb = 0.2 + rand() * 0.6;
  const th = rand() * 2 * Math.PI;
  const ph = Math.acos(2 * rand() - 1);
  const n = [Math.sin(ph) * Math.cos(th), Math.sin(ph) * Math.sin(th), Math.cos(ph)];
  const a = { kind: 0, m: ma, r: ra, x: 10 * rand(), y: 10 * rand(), z: 10 * rand(), vx: rand() - 0.5, vy: rand() - 0.5, vz: rand() - 0.5, tag: 3 };
  const s = ratio * Math.sqrt((2 * GG * (ma + mb)) / (ra + rb));
  const b = { kind: 0, m: mb, r: rb, x: a.x + n[0] * (ra + rb), y: a.y + n[1] * (ra + rb), z: a.z + n[2] * (ra + rb), vx: a.vx - n[0] * s, vy: a.vy - n[1] * s, vz: a.vz - n[2] * s, tag: 7 };
  return { a, b };
}
const bytes = (g) => Buffer.concat(['x', 'y', 'z', 'vx', 'vy', 'vz', 'mass', 'tone'].map((f) => Buffer.from(g[f].buffer, g[f].byteOffset, g[f].byteLength)));

const outward = new Array(12).fill(0);
const boundIn = new Array(12).fill(0);
const within = new Array(12).fill(0);
let withinSum = 0;
let fast = 0;
let slow = 0;
let boundSeen = 0;
let flyingSeen = 0;
const realRandom = Math.random;
for (let k = 0; k < 200; k += 1) {
  const ratio = k % 5 === 0 ? 0.3 + rand() : 1.6 + rand() * 6;
  const c = collision(ratio);
  const frozen = JSON.stringify(c);
  const sh = D.shed(c);
  const shFrozen = JSON.stringify(sh);
  Math.random = () => {
    throw new Error('Math.random called');
  };
  let w;
  try {
    w = Wk.wreckage(sh);
  } finally {
    Math.random = realRandom;
  }
  assert.equal(JSON.stringify(sh), shFrozen, `crash ${k}: the shed is never changed`);
  assert.equal(JSON.stringify(c), frozen);
  const M = c.a.m + c.b.m;
  const g = w.grains;
  const bodies = [w.remnant, ...w.lumps];
  // 1. mass, centre of mass, momentum
  let m = 0;
  const p = [0, 0, 0];
  const cm = [0, 0, 0];
  const add = (mass, x, y, z, vx, vy, vz) => {
    m += mass;
    p[0] += mass * vx;
    p[1] += mass * vy;
    p[2] += mass * vz;
    cm[0] += mass * x;
    cm[1] += mass * y;
    cm[2] += mass * z;
  };
  for (const b of bodies) add(b.m, b.x, b.y, b.z, b.vx ?? 0, b.vy ?? 0, b.vz ?? 0);
  for (let i = 0; i < g.count; i += 1) add(g.mass[i], g.x[i], g.y[i], g.z[i], g.vx[i], g.vy[i], g.vz[i]);
  assert.ok(Math.abs(m - M) < 1e-12 * M, `crash ${k}: total mass ${m} vs ${M}`);
  const p0 = [c.a.m * c.a.vx + c.b.m * c.b.vx, c.a.m * c.a.vy + c.b.m * c.b.vy, c.a.m * c.a.vz + c.b.m * c.b.vz];
  const cm0 = [c.a.m * c.a.x + c.b.m * c.b.x, c.a.m * c.a.y + c.b.m * c.b.y, c.a.m * c.a.z + c.b.m * c.b.z];
  const pScale = M * (Math.hypot(c.a.vx, c.a.vy, c.a.vz) + Math.hypot(c.b.vx, c.b.vy, c.b.vz)) + 1e-9;
  for (let i = 0; i < 3; i += 1) {
    assert.ok(Math.abs(p[i] - p0[i]) < 1e-11 * pScale, `crash ${k}: momentum ${i} off by ${p[i] - p0[i]}`);
    assert.ok(Math.abs(cm[i] - cm0[i]) < 1e-11 * M * 30, `crash ${k}: centre of mass ${i} off by ${cm[i] - cm0[i]}`);
  }
  if (!sh.fast) {
    slow += 1;
    assert.equal(w.fast, false);
    assert.equal(w.lumps.length, 0, `crash ${k}: a slow crash leaves no lumps`);
    assert.equal(g.count, 0, `crash ${k}: and no grains`);
    assert.equal(w.remnant, sh.remnant, 'the merged remnant is handed back');
    continue;
  }
  fast += 1;
  // 2. counts
  assert.equal(w.fast, true);
  assert.equal(w.lumps.length, 12, `crash ${k}: 12 lumps`);
  assert.equal(g.count, 120, `crash ${k}: 120 grains`);
  const debris = sh.fragments.reduce((t, f) => t + f.m, 0);
  const lumpMass = w.lumps.reduce((t, b) => t + b.m, 0);
  const grainMass = Array.from(g.mass).reduce((t, v) => t + v, 0);
  assert.ok(Math.abs(lumpMass - debris / 2) < 1e-12 * debris, `crash ${k}: lumps hold half the debris`);
  assert.ok(Math.abs(grainMass - debris / 2) < 1e-12 * debris, `crash ${k}: grains hold the other half`);
  assert.ok(Math.abs(w.grainMass - grainMass) < 1e-12 * debris, 'grainMass reported');
  assert.equal(w.remnant, sh.remnant, 'the remnant is the shed remnant');
  // 3 and 4. each lump's grains
  const rem = sh.remnant;
  for (let f = 0; f < 12; f += 1) {
    const fr = sh.fragments[f];
    let sx = 0;
    let sy = 0;
    let sz = 0;
    let svx = 0;
    let svy = 0;
    let svz = 0;
    const rho = Math.hypot(fr.x - rem.x, fr.y - rem.y, fr.z - rem.z);
    assert.equal(w.lumps[f].x, fr.x, 'a lump is where its fragment was');
    assert.equal(w.lumps[f].vx, fr.vx);
    for (let j = 0; j < 10; j += 1) {
      const i = f * 10 + j;
      assert.ok(Math.abs(g.mass[i] - g.mass[f * 10]) < 1e-15, 'equal grains in a lump');
      sx += g.x[i];
      sy += g.y[i];
      sz += g.z[i];
      svx += g.vx[i];
      svy += g.vy[i];
      svz += g.vz[i];
      const dist = Math.hypot(g.x[i] - rem.x, g.y[i] - rem.y, g.z[i] - rem.z);
      assert.ok(Math.abs(dist / rho - 1) < 0.03, `crash ${k}: grain ${i} off the ring (${dist} vs ${rho})`);
      assert.ok([g.x[i], g.y[i], g.z[i], g.vx[i], g.vy[i], g.vz[i]].every(Number.isFinite), 'finite');
      assert.ok(g.tone[i] >= 0 && g.tone[i] <= 1);
      // bound to the remnant or not (energy at the ring, the remnant alone)
      const v2 = (g.vx[i] - rem.vx) ** 2 + (g.vy[i] - rem.vy) ** 2 + (g.vz[i] - rem.vz) ** 2;
      if (v2 / 2 - (GG * rem.m) / dist < 0) boundSeen += 1;
      else flyingSeen += 1;
    }
    // the outward part along the ring: the mean outward speed of a lump's grains (along each grain's own radius)
    let vr = 0;
    let bound = 0;
    let first = 0;
    let lastv = 0;
    for (let j = 0; j < 10; j += 1) {
      const i = f * 10 + j;
      const dx = [g.x[i] - rem.x, g.y[i] - rem.y, g.z[i] - rem.z];
      const dl = Math.hypot(...dx);
      const rad = ((g.vx[i] - rem.vx) * dx[0] + (g.vy[i] - rem.vy) * dx[1] + (g.vz[i] - rem.vz) * dx[2]) / dl;
      vr += rad / 10;
      if (j === 0) first = rad;
      if (j === 9) lastv = rad;
      const v2 = (g.vx[i] - rem.vx) ** 2 + (g.vy[i] - rem.vy) ** 2 + (g.vz[i] - rem.vz) ** 2;
      if (v2 / 2 - (GG * rem.m) / dl < 0) bound += 1;
    }
    outward[f] = vr;
    within[f] = lastv - first;
    boundIn[f] = bound;
    const tol = 1e-10 * (rho + 1);
    assert.ok(Math.abs(sx / 10 - fr.x) < tol && Math.abs(sy / 10 - fr.y) < tol && Math.abs(sz / 10 - fr.z) < tol, `crash ${k}: lump ${f}'s grains average to its place`);
    const vtol = 1e-10 * (Math.hypot(fr.vx, fr.vy, fr.vz) + 1);
    assert.ok(Math.abs(svx / 10 - fr.vx) < vtol && Math.abs(svy / 10 - fr.vy) < vtol && Math.abs(svz / 10 - fr.vz) < vtol, `crash ${k}: lump ${f}'s grains average to its velocity`);
  }
  const vcirc = Math.sqrt((GG * rem.m) / Math.hypot(sh.fragments[0].x - rem.x, sh.fragments[0].y - rem.y, sh.fragments[0].z - rem.z));
  assert.ok((outward[11] - outward[0]) / vcirc > 0.8, `crash ${k}: the outward part grows along the ring (${((outward[11] - outward[0]) / vcirc).toFixed(2)} circular speeds)`);
  for (let f = 1; f < 11; f += 1) withinSum += within[f] / vcirc / 10;
  assert.ok(boundIn[0] >= 8, `crash ${k}: the first lump's grains are bound (${boundIn[0]} of 10)`);
  assert.ok(boundIn[11] <= 2, `crash ${k}: the last lump's grains fly away (${boundIn[11]} of 10 bound)`);
  // 5. the same, twice
  assert.ok(bytes(Wk.wreckage(sh).grains).equals(bytes(g)), `crash ${k}: same crash, same grains to the bit`);
}
const gain = withinSum / fast;
assert.ok(gain > 0.08 && gain < 0.13, `the outward part grows along the ring inside a lump too (${gain.toFixed(3)} circular speeds)`);
assert.ok(fast > 100 && slow > 20, `a mix of fast and slow crashes (${fast} / ${slow})`);
assert.ok(boundSeen > 0 && flyingSeen > 0, `bound and flying grains both occur (${boundSeen} / ${flyingSeen})`);

// 6. cost
{
  const sh = D.shed(collision(4));
  const times = [];
  for (let i = 0; i < 300; i += 1) {
    const t0 = process.hrtime.bigint();
    Wk.wreckage(sh);
    times.push(Number(process.hrtime.bigint() - t0) / 1e6);
  }
  times.sort((x, y) => x - y);
  assert.ok(inTime(times[150] < 0.2), `120 grains made in ${times[150].toFixed(3)} ms (median)`);
  console.log(`wreckage: ${fast} fast and ${slow} slow crashes; grains bound ${boundSeen}, flying ${flyingSeen}; made in ${times[150].toFixed(3)} ms median`);
}
console.log('check-cyclical-crowd-wreckage: ok');
