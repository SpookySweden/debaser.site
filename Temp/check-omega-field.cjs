/**
 * LIVING SKY part 1: the field (`cyclical/field.ts`). Held (the design's proofs, with what each says in numbers):
 *   1. on an arm's line, at its richest point between 0.45R and 0.8R (past the bar's own stars), `gas` is at least 4 times `gas` midway to the next arm, and `stars`
 *      between 1.3 and 2.1 times (the arm shows faintly in the stars: a gentle lift, about a quarter of the gas's); the gas is NARROW (at 0.08R off the line under 0.35
 *      of the line's) and the stars WIDE (over 0.6 of it);
 *   2. `gas` under 0.05 within 0.1R of the middle and past 1.15R (there none at all: cut off whole);
 *   3. at 200 above the plane `gas` is under 0.15 of its plane value and `stars` between 0.4 and 0.6 of theirs;
 *   4. a giant's `gas` never over 0.15;
 *   5. spent: `gas` at most 0.12 of young, `dust` at least 0.5 of young; young gas is none from fading on; swallowed gas none;
 *   6. along an arm at least two stretches of 0.1R (in the arm's own length) under 0.3 and two over 0.7, in nine spirals in ten;
 *      about a third of every arm is poor;
 *   7. same seed, same numbers (and no input written); a different seed, a different field;
 *   8. dust on the arm's INNER side, young gas on the OUTER (the dust peak 0.035R sideways inward (a larger angle at one radius is inward: the arm winds out as the angle grows), the young peak 0.03R outward);
 *   9. smooth: no read differs from its neighbour 0.002R (4 units) away by more than 0.08 (a pop, not a slope: an arm cuts across 3 units sideways for 1 along); every number 0 to 1, never NaN;
 *  10. a dwarf: gas and stars along its smear, its stars at most 0.4; a giant's stars all round (no arm bump);
 *  11. the place words, and `sunsNear`.
 * FIELD_SRC names another source to test (Temp/LIVING-SKY/mutate-field.cjs plants). Run: node Temp/check-omega-field.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const ROOT = path.join(__dirname, '..');
const BD = path.join(ROOT, 'app', 'lib', 'backdrops');
const cache = new Map();
const load = (file) => {
  const key = path.resolve(file);
  if (cache.has(key)) return cache.get(key);
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  cache.set(key, mod.exports);
  const req = (name) => {
    if (name.endsWith('starfieldplus/universe')) return load(path.join(BD, 'starfieldplus', 'universe.ts'));
    if (name === './layout') return load(path.join(BD, 'cyclical', 'layout.ts'));
    return require(name);
  };
  new Function('module', 'exports', 'require', js)(mod, mod.exports, req);
  return mod.exports;
};
const L = load(path.join(BD, 'cyclical', 'layout.ts'));
const F = load(process.env.FIELD_SRC || path.join(BD, 'cyclical', 'field.ts'));

const TAU = Math.PI * 2;
const SEEDS = 40;
const make = (kind, seed, stage = 'young') => F.fieldOf(kind, seed, L.RADIUS[kind], L.armsOf(kind, seed), stage);
const pointOn = (arms, k, r, turn = 0) => {
  const a = L.armAngle(arms, k, r, 1) + turn;
  return [Math.cos(a) * r, Math.sin(a) * r];
};
const read = (f, x, y, z) => f.at(x, y, z, { stars: 0, gas: 0, dust: 0, young: 0, arm: 0 });
const R = L.RADIUS.spiral;

// 7. same seed, same numbers; the input not written
{
  const arms = L.armsOf('spiral', 12);
  const before = JSON.stringify(arms);
  const a = F.fieldOf('spiral', 12, R, arms, 'young');
  const b = F.fieldOf('spiral', 12, R, arms, 'young');
  const c = F.fieldOf('spiral', 13, R, L.armsOf('spiral', 13), 'young');
  let differs = 0;
  for (let i = 0; i < 200; i += 1) {
    const x = Math.sin(i * 1.7) * R, z = Math.cos(i * 2.9) * R, y = Math.sin(i) * 80;
    assert.deepEqual(read(a, x, y, z), read(b, x, y, z), 'same seed, same numbers');
    if (read(a, x, y, z).gas !== read(c, x, y, z).gas) differs += 1;
  }
  assert.ok(differs > 100, `another seed is another field (${differs} of 200 differ)`);
  assert.equal(JSON.stringify(arms), before, 'the arms are not written');
}

// 1, 3, 6, 8, 9: spirals
let sixOk = 0;
let sideTested = 0;
let sideTotal = 0;
let poorShare = 0;
let arms6 = 0;
for (let seed = 1; seed <= SEEDS; seed += 1) {
  const arms = L.armsOf('spiral', seed);
  const f = make('spiral', seed);
  const flat = make('spiral', seed, 'young');
  for (let k = 0; k < arms.arms; k += 1) {
    sideTotal += 1;
    // 1: the arm's richest point between 0.45R and 0.8R (past the bar's own stars) (a third of every arm is poor by design: part 6 counts those)
    let best = null;
    for (let r = 0.45 * R; r <= 0.8 * R; r += 0.01 * R) {
      const [x, z] = pointOn(arms, k, r);
      const g = read(f, x, 0, z).gas;
      if (best === null || g > best.g) best = { r, g };
    }
    const r = best.r;
    const [x, z] = pointOn(arms, k, r);
    const on = read(f, x, 0, z);
    // The gap at this radius: the quietest place round the circle (arms are not 180 degrees apart: each its own pitch, one wanders, a bar's start).
    let mid = null;
    let minStars = Infinity;
    for (let q = 0; q < 720; q += 1) {
      const o = read(f, Math.cos((q / 720) * TAU) * r, 0, Math.sin((q / 720) * TAU) * r);
      if (mid === null || o.gas < mid.gas) mid = { ...o };
      minStars = Math.min(minStars, o.stars);
    }
    assert.ok(on.gas >= 4 * mid.gas, `seed ${seed} arm ${k}: gas on the line ${on.gas.toFixed(3)} at least 4 times the gap ${mid.gas.toFixed(3)}`);
    assert.ok(on.stars <= 2.1 * minStars + 1e-9, `seed ${seed} arm ${k}: stars on the line at most 2.1 times the gap (${on.stars.toFixed(3)} vs ${minStars.toFixed(3)})`);
    assert.ok(on.stars >= 1.3 * minStars, `seed ${seed} arm ${k}: the arm shows in the stars, at least 1.3 times the gap (${on.stars.toFixed(3)} vs ${minStars.toFixed(3)})`);
    // narrow gas, wide stars: 0.08R off the line sideways
    const a = L.armAngle(arms, k, r, 1);
    const sinP = Math.sin((arms.each[k].pitch * Math.PI) / 180);
    const side = (0.08 * R) / (r * sinP);
    // (the side toward a neighbouring arm may be that arm's own shoulder: the gas is narrow on the side that is clear, the lower of the two)
    const sides = [side, -side].map((t) => read(f, Math.cos(a + t) * r, 0, Math.sin(a + t) * r));
    const off = sides[0].gas <= sides[1].gas ? sides[0] : sides[1];
    assert.ok(off.gas < 0.35 * on.gas, `seed ${seed} arm ${k}: the gas is narrow (${off.gas.toFixed(3)} of ${on.gas.toFixed(3)} at 0.08R off)`);
    assert.ok(off.stars > 0.6 * on.stars, `seed ${seed} arm ${k}: the stars are wide (${off.stars.toFixed(3)} of ${on.stars.toFixed(3)} at 0.08R off)`);
    // 3: 200 above the plane
    const up = read(f, x, 200, z);
    assert.ok(up.gas < 0.15 * on.gas, `seed ${seed}: gas at 200 up ${up.gas.toFixed(4)} under 0.15 of ${on.gas.toFixed(4)}`);
    assert.ok(up.stars > 0.4 * on.stars, `seed ${seed}: stars at 200 up ${up.stars.toFixed(4)} over 0.4 of ${on.stars.toFixed(4)}`);
    assert.ok(up.stars < 0.6 * on.stars, `seed ${seed}: stars thin with height too (200 up ${up.stars.toFixed(4)} under 0.6 of ${on.stars.toFixed(4)})`);
    // 8: dust on the inner side, young on the outer: sweep the angle across the arm at this radius
    let gPeak = [-1, 0], dPeak = [-1, 0], yPeak = [-1, 0];
    const win = (0.09 * R) / (r * sinP);
    // (an arm whose neighbour lies within 0.25R sideways has the neighbour's gas in the window: not read)
    const crowded = [-1, 1].some((sgn) => read(f, Math.cos(a + (sgn * 0.2 * R) / (r * sinP)) * r, 0, Math.sin(a + (sgn * 0.2 * R) / (r * sinP)) * r).arm > 0.1);
    if (crowded) continue;
    sideTested += 1;
    for (let t = -win; t <= win; t += win / 400) {
      const o = read(f, Math.cos(a + t) * r, 0, Math.sin(a + t) * r);
      if (o.gas > gPeak[0]) gPeak = [o.gas, t];
      if (o.dust > dPeak[0]) dPeak = [o.dust, t];
      if (o.young > yPeak[0]) yPeak = [o.young, t];
    }
    // sideways, in units: the angle times r times the sine of the pitch (the dust 0.035R inward, the young 0.03R outward)
    const lateral = (t) => t * r * sinP;
    assert.ok(Math.abs(lateral(dPeak[1] - gPeak[1]) - 0.035 * R) < 0.012 * R, `seed ${seed} arm ${k}: the dust peak lies 0.035R inward of the gas's (${(lateral(dPeak[1] - gPeak[1]) / R).toFixed(3)}R)`);
    assert.ok(Math.abs(lateral(yPeak[1] - gPeak[1]) + 0.03 * R) < 0.012 * R, `seed ${seed} arm ${k}: the young peak lies 0.03R outward of the gas's (${(lateral(yPeak[1] - gPeak[1]) / R).toFixed(3)}R)`);
  }
  // 6: the lead arm's lumps from 0.3R to 0.95R
  {
    const lead = arms.each.findIndex((e) => e.bright === 1);
    const sin = Math.sin((arms.each[lead].pitch * Math.PI) / 180);
    const step = 0.01 * R; // in the arm's own length
    const from = (arms.bar > 0 ? arms.bar * L.RADIUS.spiral : 400);
    const arcOf = (r) => (r - from) / sin;
    const lowArc = arcOf(0.3 * R), highArc = arcOf(0.95 * R);
    let poor = 0, rich = 0, runLow = 0, runHigh = 0, below = 0, total = 0;
    for (let s = lowArc; s <= highArc; s += step) {
      const lump = f.lump(lead, from + s * sin);
      total += 1;
      if (lump < 0.5) below += 1;
      if (lump < 0.3) { runLow += 1; if (runLow === 10) poor += 1; } else runLow = 0;
      if (lump > 0.7) { runHigh += 1; if (runHigh === 10) rich += 1; } else runHigh = 0;
    }
    arms6 += 1;
    poorShare += below / total;
    if (poor >= 2 && rich >= 2) sixOk += 1;
  }
  // 9: smooth, in range
  for (let i = 0; i < 1500; i += 1) {
    const x = Math.sin(i * 2.399) * 1.2 * R, z = Math.cos(i * 1.731) * 1.2 * R, y = Math.sin(i * 0.37) * 300;
    const a = read(f, x, y, z);
    const d = 0.002 * R;
    const b = read(f, x + d, y, z);
    for (const key of ['stars', 'gas', 'dust', 'young', 'arm']) {
      assert.ok(Number.isFinite(a[key]) && a[key] >= 0 && a[key] <= 1, `${key} in 0..1 (${a[key]})`);
      assert.ok(Math.abs(a[key] - b[key]) <= 0.08, `seed ${seed}: ${key} smooth: ${a[key].toFixed(3)} to ${b[key].toFixed(3)} in 0.002R at ${Math.round(x)},${Math.round(z)}`);
    }
  }
  void flat;
}
assert.ok(sideTested >= 0.5 * sideTotal, `8: the dust and young sides were read on at least half the arms (${sideTested} of ${sideTotal})`);
assert.ok(sixOk >= Math.ceil(arms6 * 0.9), `6: two poor and two rich stretches on the lead arm in nine spirals in ten (${sixOk} of ${arms6})`);
{
  const share = poorShare / arms6;
  assert.ok(share > 0.2 && share < 0.45, `6: about a third of an arm is poor (${share.toFixed(2)} under 0.5)`);
}

// 2: the middle and past the edge, in every kind that has one
for (let seed = 1; seed <= SEEDS; seed += 1) {
  for (const kind of ['spiral', 'giant']) {
    const f = make(kind, seed);
    const rr = L.RADIUS[kind];
    for (let i = 0; i < 400; i += 1) {
      const t = (i * 2.399) % TAU;
      const rad = 0.1 * rr * Math.sqrt(((i * 0.618) % 1));
      const o = read(f, Math.cos(t) * rad, Math.sin(i) * 20, Math.sin(t) * rad);
      assert.ok(o.gas < 0.05 && o.dust < 0.05 && o.young < 0.05, `${kind} ${seed}: no gas within 0.1R (${o.gas.toFixed(3)})`);
      const far = rr * (1.15 + 0.5 * ((i * 0.37) % 1));
      const p = read(f, Math.cos(t) * far, 0, Math.sin(t) * far);
      assert.ok(p.gas < 0.05 && p.dust < 0.05, `${kind} ${seed}: no gas past 1.15R (${p.gas.toFixed(3)})`);
      assert.ok(p.gas < 1e-6 && p.dust < 1e-6 && p.young < 1e-6, `${kind} ${seed}: the gas is cut off whole at 1.15R, not trailing (${p.gas})`);
    }
  }
}

// 2b: the stars end: none past 1.6R in a spiral or a giant (the sheet's frame is not what cuts them), a dwarf's smear has ends
for (let seed = 1; seed <= SEEDS; seed += 1) {
  for (const kind of ['spiral', 'giant']) {
    const f = make(kind, seed);
    const rr = L.RADIUS[kind];
    for (let i = 0; i < 200; i += 1) {
      const t = (i * 2.399) % TAU;
      const out = read(f, Math.cos(t) * 1.7 * rr, (i % 5) * 20, Math.sin(t) * 1.7 * rr);
      assert.equal(out.stars, 0, `${kind} ${seed}: no stars past 1.6R (${out.stars})`);
      const rim = read(f, Math.cos(t) * 1.05 * rr, 0, Math.sin(t) * 1.05 * rr).stars;
      const mid = read(f, Math.cos(t) * 0.5 * rr, 0, Math.sin(t) * 0.5 * rr).stars;
      assert.ok(rim < mid * 0.5, `${kind} ${seed}: thin at the rim (${rim.toFixed(3)} vs ${mid.toFixed(3)})`);
    }
  }
}

// 4: a giant's gas never over 0.15; a giant's stars all round, no arm bump
for (let seed = 1; seed <= SEEDS; seed += 1) {
  const f = make('giant', seed);
  const rr = L.RADIUS.giant;
  let peak = 0;
  const stars = [];
  for (let i = 0; i < 3000; i += 1) {
    const o = read(f, Math.sin(i * 2.399) * 1.3 * rr, Math.sin(i * 0.37) * 500, Math.cos(i * 1.731) * 1.3 * rr);
    peak = Math.max(peak, o.gas, o.dust, o.young);
    assert.equal(o.arm, 0, 'a giant has no arm bump');
  }
  assert.ok(peak <= 0.15, `4: a giant's gas never over 0.15 (${peak.toFixed(3)})`);
  for (let t = 0; t < 8; t += 1) { const a = (t / 8) * TAU; stars.push(read(f, Math.cos(a) * 0.5 * rr, 0, Math.sin(a) * 0.5 * rr).stars); }
  assert.ok(Math.max(...stars) - Math.min(...stars) < 1e-6, 'a giant is the same all round');
  assert.ok(read(f, 0, 0, 0).stars > 0.95 && read(f, 0, 0, 0).stars > 3 * read(f, 0.9 * rr, 0, 0).stars, 'a giant is thickest at its heart');
}

// 5: the stages
for (let seed = 1; seed <= SEEDS; seed += 1) {
  const arms = L.armsOf('spiral', seed);
  const young = make('spiral', seed, 'young');
  const spent = make('spiral', seed, 'spent');
  const fading = make('spiral', seed, 'fading');
  const swallowed = make('spiral', seed, 'swallowed');
  let maxY = 0, maxS = 0, dustY = 0, dustS = 0, youngYoung = 0;
  for (let i = 0; i < 600; i += 1) {
    const r = (0.3 + 0.6 * ((i * 0.618) % 1)) * R;
    const a = L.armAngle(arms, i % arms.arms, r, 1);
    const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
    const y0 = read(young, x, 0, z), s0 = read(spent, x, 0, z), f0 = read(fading, x, 0, z), w0 = read(swallowed, x, 0, z);
    assert.ok(s0.gas <= 0.12 * y0.gas + 1e-9, `5: spent gas at most 0.12 of young (${s0.gas} vs ${y0.gas})`);
    assert.ok(s0.dust >= 0.5 * y0.dust - 1e-9, `5: spent dust at least 0.5 of young (${s0.dust} vs ${y0.dust})`);
    assert.equal(s0.young, 0, 'no young gas when spent');
    assert.equal(f0.young, 0, 'no young gas from fading on');
    assert.equal(w0.gas, 0, 'a swallowed galaxy has no gas');
    assert.ok(w0.dust >= 0.5 * y0.dust - 1e-9, 'dust outlasts even the swallowing');
    maxY += y0.gas; maxS += s0.gas; dustY += y0.dust; dustS += s0.dust; youngYoung += y0.young;
  }
  assert.ok(maxS <= 0.12 * maxY + 1e-6, 'spent gas, summed, at most 0.12 of young');
  assert.ok(dustS >= 0.5 * dustY - 1e-6 && youngYoung > 0, 'dust kept, young gas present when young');
  // stars do not depend on the stage (the phase layer's own share does that, part 3)
  assert.equal(read(young, 300, 0, 400).stars, read(spent, 300, 0, 400).stars, 'the stage does not move the stars');
}

// 10: a dwarf
for (let seed = 1; seed <= SEEDS; seed += 1) {
  const f = make('dwarf', seed);
  const rr = L.RADIUS.dwarf;
  let peakStars = 0, peakGas = 0, lit = 0, cells = 0;
  for (let j = -20; j <= 20; j += 1) for (let i = -20; i <= 20; i += 1) {
    const o = read(f, (i / 20) * 1.2 * rr, 0, (j / 20) * 1.2 * rr);
    peakStars = Math.max(peakStars, o.stars); peakGas = Math.max(peakGas, o.gas);
    cells += 1; if (o.stars > 0.05) lit += 1;
  }
  assert.ok(peakStars > 0.05 && peakStars <= 0.4, `10: a dwarf's stars are few (${peakStars.toFixed(3)})`);
  // one body: the stars the wider of the two (the area above a tenth of its own peak)
  {
    let starsArea = 0, gasArea = 0, sPeak = 0, gPeak = 0;
    const grid = [];
    for (let j = -60; j <= 60; j += 1) for (let i = -60; i <= 60; i += 1) { const o = read(f, (i / 60) * 1.2 * rr, 0, (j / 60) * 1.2 * rr); grid.push([o.stars, o.gas]); sPeak = Math.max(sPeak, o.stars); gPeak = Math.max(gPeak, o.gas); }
    for (const [sv, gv] of grid) { if (sv > 0.1 * sPeak) starsArea += 1; if (gv > 0.1 * gPeak) gasArea += 1; }
    assert.ok(starsArea >= 1.15 * gasArea, `10: a dwarf's stars are the wider body (${starsArea} cells vs the gas's ${gasArea})`);
  }
  assert.ok(peakGas > 0.2, `10: a dwarf has gas somewhere (${peakGas.toFixed(3)})`);
  assert.ok(lit / cells < 0.45, `10: a dwarf's stars are a smear, not a disc (${(lit / cells).toFixed(2)} of the square)`);
}

// 12: starsAt and fieldFor (CRASH MARKS reads a sun's crowding through them)
{
  const f = make('spiral', 1998);
  for (let i = 0; i < 100; i += 1) {
    const x = Math.sin(i * 1.3) * R, z = Math.cos(i * 2.1) * R, y = Math.sin(i) * 60;
    assert.equal(F.starsAt(f, x, y, z), read(f, x, y, z).stars, 'starsAt is the stars of the field');
  }
  const kept = F.fieldFor('spiral', 1998, R, 'young');
  assert.equal(F.fieldFor('spiral', 1998, R, 'young'), kept, 'a field asked for twice is kept');
  assert.deepEqual(read(kept, 300, 0, 200), read(f, 300, 0, 200), 'fieldFor is fieldOf with the own arms of the galaxy');
  assert.notEqual(F.fieldFor('spiral', 1998, R, 'spent'), kept, 'a stage is its own field');
  assert.ok(F.starsAt(f, 0, 0, 0) > 0.9 && F.starsAt(f, 0.9 * R, 0, 0) < 0.2, 'crowded at the heart, thin at the rim');
}

// 11: the words
{
  const f = make('spiral', 1998);
  const arms = L.armsOf('spiral', 1998);
  const [ax, az] = pointOn(arms, 0, 0.5 * R);
  const words = F.placeWords(f, ax, 0, az, { suns: 9, nearestLy: 400 });
  assert.match(words, /^(IN AN ARM|ON AN ARM'S EDGE) · (GAS|THICK GAS|THIN GAS) · 9 SUNS NEAR$/, words);
  const [gx, gz] = pointOn(arms, 0, 0.5 * R, Math.PI * 0.5);
  assert.match(F.placeWords(f, gx, 0, gz, { suns: 2, nearestLy: 400 }), /^BETWEEN ARMS · (NO|THIN) GAS · 2 SUNS NEAR$/);
  assert.equal(F.placeWords(f, 100, 0, 100, undefined), "THE HEART'S COURT · NO GAS · SKY FULL", 'the full sky is a place word of its own');
  assert.equal(F.placeWords(f, 100, 0, 100, { suns: 3, nearestLy: 5 }), "THE HEART'S COURT · NO GAS · SKY FULL");
  assert.equal(F.placeWords(f, 1.4 * R, 0, 0, { suns: 0, nearestLy: 61 }), 'OUTSKIRTS · NO GAS · ALONE · NEAREST SUN 61 LY');
  assert.equal(F.placeWords(f, 0.6 * R, 0, 0, { suns: 1, nearestLy: 10 }).split(' · ').pop(), '1 SUN NEAR');
  const near = F.sunsNear([{ x: 0, y: 0, z: 0 }, { x: 100, y: 0, z: 0 }, { x: 5000, y: 0, z: 0 }, { x: 0, y: 650, z: 0 }], 0, 0, 0);
  assert.deepEqual([near.suns, Math.round(near.nearestLy)], [2, Math.round(100 * L.LY_PER_UNIT)], 'sunsNear: the sun you stand at is not near you');
  assert.deepEqual(F.sunsNear([], 0, 0, 0), { suns: 0, nearestLy: null });
}

console.log(`check-omega-field: held (${SEEDS} spirals, giants and dwarfs; the lead arm's stretches in ${sixOk} of ${arms6})`);
