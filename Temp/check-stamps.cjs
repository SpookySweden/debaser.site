/**
 * UV1a GALAXIES IN THEIR OWN GRAINS, the stamp (cyclical/stamps.ts: a galaxy's shape at one size worked out once into a small tone map and
 * stamped each frame through the live ink). Pure, transpiled in memory (STAMPS_SRC names a planted copy: Temp/OMEGA-ISLANDS/mutate-stamps.cjs).
 * Run: node Temp/check-stamps.cjs. Held:
 *   1. ITS OWN ARMS: a spiral's stamp has the dealt arm count (2 or 3), peaks on the dealt arm line (`armAngle`) at three radii, so it winds
 *      the dealt way (a mirrored stamp misses), and the same at a small and a large stamp (LOW and HIGH detail);
 *   2. ITS BAR: a barred spiral's stamp is longer along its bar than across at the middle; an unbarred one is not;
 *   3. THE OVAL'S OWN SIZE, FLATNESS AND TILT: the lit cells lie inside the oval (nothing past it), reach most of the way out along it, the
 *      long axis of the stamp is the tilt and its short over long is the flatness;
 *   4. AGE INSIDE: a spiral's core is two steps older than its rim; an elliptical is one old colour all through, steep to the core, round
 *      (no arms); a dwarf is faint with no core;
 *   5. COLOUR IS NOT BAKED: the same stamp drawn through two inks lights the same cells and every colour is the ink's; young arm grains
 *      show only as `young` rises;
 *   6. PLAIN OVALS STAY for an edge-on disc, a stamp too small to read, a gliding view, and past the frame's budget of shaped cells;
 *   7. STEADY: the same galaxy gives the same stamp byte for byte; the cache keeps at most `STAMPS.cache` and hands back the same stamp for the same key;
 *   8. COST: a stamp is made in under 1 ms at the largest size (target 0.1; the common 6 to 12 cells are four to ten times cheaper) and a 20-cell one is stamped in under 0.4 ms.
 */
const assert = require('node:assert/strict');
const { inTime } = require('./speed.cjs');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const DIR = path.join(__dirname, '..', 'app', 'lib', 'backdrops', 'cyclical');
const made = new Map();
function load(file) {
  if (made.has(file)) return made.get(file).exports;
  const from = path.basename(file) === 'stamps.ts' && process.env.STAMPS_SRC ? process.env.STAMPS_SRC : file;
  const js = ts.transpileModule(fs.readFileSync(from, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  const mod = { exports: {} };
  made.set(file, mod);
  new Function('module', 'exports', 'require', js)(mod, mod.exports, (spec) => load(path.resolve(path.dirname(file), `${spec}.ts`)));
  return mod.exports;
}
const ST = load(path.join(DIR, 'stamps.ts'));
const L = load(path.join(DIR, 'layout.ts'));
const must = (ok, message) => assert.ok(ok, message);
const facts = [];

// Seeds by what their arms are.
const seedsBy = { two: [], three: [], bar: [] };
for (let seed = 1; seed < 400 && (seedsBy.two.length < 4 || seedsBy.three.length < 4 || seedsBy.bar.length < 4); seed += 1) {
  const a = L.armsOf('spiral', seed);
  if (a.bar > 0) seedsBy.bar.push(seed);
  else if (a.arms === 3) seedsBy.three.push(seed);
  else seedsBy.two.push(seed);
}
must(seedsBy.two.length >= 4 && seedsBy.three.length >= 4 && seedsBy.bar.length >= 4, 'setup: no seeds of every arm shape');

/** The stamp's density at the galaxy's own disc coordinates (u along the long half, v along the short, as a share of each), bilinear. */
function densAt(stamp, u, v) {
  const a = stamp.half;
  const b = stamp.half * stamp.flat;
  const c = Math.cos(stamp.tilt);
  const s = Math.sin(stamp.tilt);
  const x = a + u * a * c - v * b * s;
  const y = a + u * a * s + v * b * c;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const at = (i, j) => (i < 0 || j < 0 || i >= stamp.n || j >= stamp.n ? 0 : stamp.dens[j * stamp.n + i]);
  return at(x0, y0) * (1 - fx) * (1 - fy) + at(x0 + 1, y0) * fx * (1 - fy) + at(x0, y0 + 1) * (1 - fx) * fy + at(x0 + 1, y0 + 1) * fx * fy;
}
function ring(stamp, rho, n = 360) {
  const out = [];
  for (let i = 0; i < n; i += 1) {
    const phi = (i / n) * Math.PI * 2;
    out.push(densAt(stamp, rho * Math.cos(phi), rho * Math.sin(phi)));
  }
  return out;
}
const smooth = (xs, k) => xs.map((_, i) => {
  let t = 0;
  for (let d = -k; d <= k; d += 1) t += xs[(i + d + xs.length) % xs.length];
  return t / (2 * k + 1);
});
function peaks(xs) {
  const m = smooth(xs, 8);
  const mean = m.reduce((p, q) => p + q, 0) / m.length;
  const found = [];
  for (let i = 0; i < m.length; i += 1) {
    let top = true;
    for (let d = -45; d <= 45 && top; d += 1) if (d !== 0 && m[(i + d + m.length) % m.length] > m[i]) top = false;
    if (top && m[i] > mean * 1.12) found.push(i);
  }
  return found;
}
const wrap = (x) => ((x % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2) - Math.PI;

const FLAT = 0.5;
const TILT = (7 * Math.PI) / 32;

// 1. ITS OWN ARMS, at a small and a large stamp, and the dealt line at three radii.
for (const [name, list, count] of [['two', seedsBy.two, 2], ['three', seedsBy.three, 3]]) {
  for (const seed of list) {
    for (const cells of [10, 20]) {
      // The small stamp (LOW detail) is read face on: a 10-cell oval has too few cells across its short half to count arms round a flat ring.
      const stamp = ST.makeStamp('spiral', 'spiral', seed, cells, cells < 15 ? 1 : FLAT, cells < 15 ? 0 : TILT);
      const found = peaks(ring(stamp, 0.55));
      must(found.length === count, `1: seed ${seed} (${name} arms) at ${cells} cells has ${found.length} arms in its stamp`);
      must(stamp.arms === count, `1: the stamp says ${stamp.arms} arms for ${count}`);
      const arms = L.armsOf('spiral', seed);
      for (const rho of [0.4, 0.55, 0.75]) {
        const around = ring(stamp, rho);
        const mean = around.reduce((p, q) => p + q, 0) / around.length;
        for (let k = 0; k < arms.arms; k += 1) {
          if (rho > arms.each[k].reach * 0.8) continue; // a shorter arm has ended
          const at = L.armAngle(arms, k, rho * L.RADIUS.spiral, 1);
          // The brightest cell within a quarter turn's tenth of the dealt line.
          let best = 0;
          for (let d = -0.2; d <= 0.2; d += 0.02) best = Math.max(best, densAt(stamp, rho * Math.cos(at + d), rho * Math.sin(at + d)));
          must(best > mean * 1.18, `1: seed ${seed} at ${cells} cells: arm ${k} at ${rho} of the radius is ${best.toFixed(0)} against a ring mean of ${mean.toFixed(0)} (not on the dealt line)`);
        }
      }
    }
  }
}
facts.push('1: 2 and 3 arms, 8 seeds, small and large stamp: the dealt count, on the dealt line at 0.4, 0.55 and 0.75');

// 2. ITS BAR.
function barRatio(seed, radii) {
  const stamp = ST.makeStamp('spiral', 'spiral', seed, 20, 1, 0);
  const arms = L.armsOf('spiral', seed);
  let along = 0;
  let across = 0;
  for (const rho of radii) {
    for (const sign of [1, -1]) {
      const t = arms.turn + (sign > 0 ? 0 : Math.PI);
      along += densAt(stamp, rho * Math.cos(t), rho * Math.sin(t));
      across += densAt(stamp, rho * Math.cos(t + Math.PI / 2), rho * Math.sin(t + Math.PI / 2));
    }
  }
  return along / across;
}
// Barred: out along the bar where no arm has begun yet (they spring from its ends, 0.3 out); unbarred: inside where any arm begins (0.16).
const barred = seedsBy.bar.map((s) => barRatio(s, [0.18, 0.22, 0.26]));
const plain = [...seedsBy.two, ...seedsBy.three].map((s) => barRatio(s, [0.08, 0.11, 0.14]));
must(Math.min(...barred) > 1.3, `2: a barred spiral's stamp is only ${Math.min(...barred).toFixed(2)} times longer along its bar`);
must(Math.max(...plain) < 1.15, `2: an unbarred spiral's stamp is ${Math.max(...plain).toFixed(2)} times longer along one way`);
for (const seed of seedsBy.bar) must(ST.makeStamp('spiral', 'spiral', seed, 12, FLAT, TILT).bar === true, '2: the stamp does not say it has a bar');
for (const seed of seedsBy.two) must(ST.makeStamp('spiral', 'spiral', seed, 12, FLAT, TILT).bar === false, '2: the stamp says an unbarred spiral has a bar');
facts.push(`2: bar ratio ${Math.min(...barred).toFixed(2)} to ${Math.max(...barred).toFixed(2)} (barred) against at most ${Math.max(...plain).toFixed(2)} (not)`);

// 3. THE OVAL'S OWN SIZE, FLATNESS AND TILT.
for (const [kind, look, flat] of [['spiral', 'spiral', 0.5], ['spiral', 'spiral', 0.38], ['giant', 'elliptical', 1], ['dwarf', 'dwarf', 1]]) {
  for (const tilt of [0, (5 * Math.PI) / 32, (21 * Math.PI) / 32]) {
    const stamp = ST.makeStamp(look, kind, 17, 14, flat, tilt);
    let mxx = 0, myy = 0, mxy = 0, sum = 0, far = 0, outside = 0;
    for (let j = 0; j < stamp.n; j += 1) {
      for (let i = 0; i < stamp.n; i += 1) {
        const d = stamp.dens[j * stamp.n + i];
        if (d === 0) continue;
        const dx = i - stamp.half;
        const dy = j - stamp.half;
        const u = (dx * Math.cos(tilt) + dy * Math.sin(tilt)) / stamp.half;
        const v = (dy * Math.cos(tilt) - dx * Math.sin(tilt)) / (stamp.half * flat);
        const q = Math.sqrt(u * u + v * v);
        if (q > 1 + 1.2 / (stamp.half * flat)) outside += 1;
        far = Math.max(far, q);
        mxx += d * dx * dx; myy += d * dy * dy; mxy += d * dx * dy; sum += d;
      }
    }
    must(outside === 0, `3: ${look} flat ${flat} tilt ${tilt.toFixed(2)}: ${outside} lit cells past the oval`);
    must(far > 0.8, `3: ${look}: the farthest lit cell is only ${far.toFixed(2)} of the way out`);
    if (look === 'spiral') {
      mxx /= sum; myy /= sum; mxy /= sum;
      const root = Math.sqrt(((mxx - myy) / 2) ** 2 + mxy * mxy);
      const big = (mxx + myy) / 2 + root;
      const small = (mxx + myy) / 2 - root;
      const axis = 0.5 * Math.atan2(2 * mxy, mxx - myy);
      must(Math.abs(wrap((axis - tilt) * 2)) / 2 < 0.12, `3: spiral flat ${flat}: its long axis is ${axis.toFixed(2)}, the tilt is ${tilt.toFixed(2)}`);
      must(Math.abs(Math.sqrt(small / big) - flat) < 0.12, `3: spiral tilt ${tilt.toFixed(2)}: short over long is ${Math.sqrt(small / big).toFixed(2)}, not ${flat}`);
    }
  }
}
facts.push('3: inside the oval, out to its edge, long axis = tilt, short/long = flatness (spirals at 0.5 and 0.38; giant; dwarf)');

// 4. AGE INSIDE.
{
  const stamp = ST.makeStamp('spiral', 'spiral', seedsBy.two[0], 20, 1, 0);
  const at = (rho, phi = 0) => {
    const x = Math.round(stamp.half + rho * stamp.half * Math.cos(phi));
    const y = Math.round(stamp.half + rho * stamp.half * Math.sin(phi));
    return { d: stamp.dens[y * stamp.n + x], s: stamp.shift[y * stamp.n + x] };
  };
  const core = [0, 1, 2, 3, 4].map((i) => at(0.04, i * 1.3));
  must(core.every((c) => c.d > 0 && c.s === 2), `4: the core is not two steps older: ${JSON.stringify(core)}`);
  const rim = [];
  for (let i = 0; i < 60; i += 1) {
    const c = at(0.8 + (i % 3) * 0.05, i * 0.7);
    if (c.d > 0) rim.push(c.s);
  }
  must(rim.length > 5 && rim.every((s) => s <= 0), `4: the rim is not older than the core (shifts ${[...new Set(rim)]})`);
  const giant = ST.makeStamp('elliptical', 'giant', 5, 20, 1, 0);
  const shifts = new Set();
  for (let i = 0; i < giant.dens.length; i += 1) if (giant.dens[i] > 0) shifts.add(giant.shift[i]);
  must(shifts.size === 1 && shifts.has(1), `4: an elliptical is one warm colour: shifts ${[...shifts]}`);
  const centre = densAt(giant, 0.1, 0);
  const outer = densAt(giant, 0.5, 0);
  must(centre > 3 * outer, `4: an elliptical is not steep to the core (${centre.toFixed(0)} at 0.1, ${outer.toFixed(0)} at 0.5)`);
  const around = ring(giant, 0.5);
  const mean = around.reduce((p, q) => p + q, 0) / around.length;
  must(Math.max(...around) < mean * 1.1 && Math.min(...around) > mean * 0.9, '4: an elliptical has arms (its ring is not even)');
  const dwarf = ST.makeStamp('dwarf', 'dwarf', 9, 12, 1, 0);
  let top = 0;
  const dshift = new Set();
  for (let i = 0; i < dwarf.dens.length; i += 1) { top = Math.max(top, dwarf.dens[i]); if (dwarf.dens[i] > 0) dshift.add(dwarf.shift[i]); }
  must(top > 0 && top < 140 && dshift.size === 1 && dshift.has(0), `4: a dwarf is faint with no core (top ${top}, shifts ${[...dshift]})`);
  facts.push(`4: spiral core +2 over the rim; elliptical one warm colour, ${(centre / outer).toFixed(1)}x steeper at the core than 0.5 out, ring even; dwarf top ${top}/255, no core`);
}

// 5. COLOUR IS NOT BAKED.
{
  const stamp = ST.makeStamp('spiral', 'spiral', seedsBy.three[1], 18, FLAT, TILT);
  const W = 64;
  const draw = (ink, young) => {
    const px = new Uint32Array(W * W);
    const n = ST.stampAt(px, W, W, 31.5, 31.5, stamp, 18, ink, young);
    return { px, n };
  };
  const inkA = (tone, shift) => 0xff000000 + 0x10000 * (40 + tone * 20) + 0x100 * (60 + (shift + 2) * 30) + 7;
  const inkB = (tone, shift) => 0xff000000 + 0x10000 * 3 + 0x100 * (90 + tone * 40) + 100 + (shift + 2) * 9;
  const a = draw(inkA, 1);
  const b = draw(inkB, 1);
  must(a.n > 0, '5: nothing drawn');
  let lit = 0;
  const colours = { a: new Set(), b: new Set() };
  for (let i = 0; i < W * W; i += 1) {
    must((a.px[i] !== 0) === (b.px[i] !== 0), '5: the two inks light different cells');
    if (a.px[i] !== 0) { lit += 1; colours.a.add(a.px[i]); colours.b.add(b.px[i]); }
  }
  must(lit > 60, `5: only ${lit} lit cells`);
  for (const c of colours.a) must(!colours.b.has(c), `5: a colour of ink A (${c.toString(16)}) is also in ink B (baked in)`);
  const seen = new Map();
  for (const tone of [1, 2, 3]) for (const shift of [-1, 0, 1, 2]) seen.set(inkA(tone, shift) >>> 0, 1);
  for (const c of colours.a) must(seen.has(c >>> 0), `5: colour ${c.toString(16)} is not one the ink gives`);
  // Young arm grains show only as `young` rises.
  const none = (() => { const s = new Set(); const px = new Uint32Array(W * W); const ink = (t, sh) => { s.add(sh); return 0xff808080; }; ST.stampAt(px, W, W, 31.5, 31.5, stamp, 18, ink, 0); return s; })();
  const all = (() => { const s = new Set(); const px = new Uint32Array(W * W); const ink = (t, sh) => { s.add(sh); return 0xff808080; }; ST.stampAt(px, W, W, 31.5, 31.5, stamp, 18, ink, 1); return s; })();
  must(!none.has(-1) && all.has(-1), `5: young arm grains: young 0 gives shifts ${[...none]}, young 1 gives ${[...all]}`);
  facts.push(`5: two inks light the same ${lit} cells; every colour is the ink's; young grains only as young rises`);
}

// 6. PLAIN OVALS STAY.
{
  must(ST.stampable('spiral', 12, 0.5) === true, '6: a plain spiral at 12 cells is not stamped');
  must(ST.stampable('elliptical', 12, 1) === true, '6: a giant is not stamped');
  must(ST.stampable('spiral', 12, 0.2) === false, '6: an edge-on disc is stamped');
  must(ST.stampable('spiral', 2, 0.5) === false, '6: a stamp too small to read is stamped');
  ST.STAMPS.on = false;
  must(ST.stampable('spiral', 12, 0.5) === false, '6: stamped with the switch off');
  ST.STAMPS.on = true;
  must(ST.stampable.length === 3, '6: it is asked of the galaxy alone: not how many others there are, nor how fast the view goes');
  facts.push(`6: plain for edge-on (<0.3), and under ${ST.STAMPS.least} cells, and for nothing else`);
}

// 7. STEADY, and the cache.
{
  const a = ST.makeStamp('spiral', 'spiral', 41, 15, FLAT, TILT);
  const b = ST.makeStamp('spiral', 'spiral', 41, 15, FLAT, TILT);
  must(Buffer.compare(Buffer.from(a.dens), Buffer.from(b.dens)) === 0 && Buffer.compare(Buffer.from(a.shift), Buffer.from(b.shift)) === 0, '7: the same galaxy gives another stamp');
  const c = ST.makeStamp('spiral', 'spiral', 42, 15, FLAT, TILT);
  must(Buffer.compare(Buffer.from(a.dens), Buffer.from(c.dens)) !== 0, '7: two galaxies have one stamp');
  const cache = ST.makeCache();
  const one = cache.get('spiral', 'spiral', 41, 15, FLAT, TILT);
  must(cache.get('spiral', 'spiral', 41, 15.2, FLAT, TILT) === one, '7: the same key (a cell rounder) is a new stamp');
  for (let seed = 0; seed < ST.STAMPS.cache * 2 + 50; seed += 1) cache.get('dwarf', 'dwarf', seed, 6, 1, 0);
  must(cache.size() <= ST.STAMPS.cache, `7: the cache holds ${cache.size()}, more than ${ST.STAMPS.cache}`);
  // SPREAD: 300 galaxies grow at once. No picture makes more than it may, all have a stamp of their own each time, and at rest every one comes to the very one it would have had.
  {
    const spread = ST.makeCache();
    const costs = (s) => Math.PI * s.half * s.half * FLAT;
    const seen = new Set();
    let most = 0;
    let wrong = 0;
    let sizes = [];
    const picture = (cells, whole = false) => {
      spread.begin(whole ? Infinity : ST.STAMPS.made);
      let made = 0;
      sizes = [];
      for (let seed = 0; seed < 300; seed += 1) {
        const s = spread.get('spiral', 'spiral', seed, cells, FLAT, TILT);
        if (!seen.has(s)) made += costs(s);
        seen.add(s);
        if (s.seed !== seed) wrong += 1;
        sizes.push(s.half);
      }
      return made;
    };
    const first = picture(12);
    for (let n = 0; n < 40; n += 1) most = Math.max(most, picture(12 + n * 0.2));
    let rest = 0;
    while (sizes.some((s) => s !== 20) && rest < 200) { most = Math.max(most, picture(20)); rest += 1; }
    must(first <= ST.STAMPS.made + ST.STAMPS.more + 300 * Math.PI * 16 * FLAT, `7: the first picture of 300 makes ${Math.round(first)} cells`);
    must(most <= ST.STAMPS.made + ST.STAMPS.more, `7: one picture made ${Math.round(most)} cells of stamps, more than ${ST.STAMPS.made + ST.STAMPS.more}`);
    must(wrong === 0, `7: ${wrong} galaxies were given another's stamp`);
    must(rest > 0 && rest < 90, `7: at rest all 300 have their own size after ${rest} pictures`);
    must(Buffer.compare(Buffer.from(spread.get('spiral', 'spiral', 7, 20, FLAT, TILT).dens), Buffer.from(ST.makeStamp('spiral', 'spiral', 7, 20, FLAT, TILT).dens)) === 0, '7: and it is the one it would have had');
    // The same picture asked again before the next step: the very same stamps, however many still wait.
    const twice = ST.makeCache();
    twice.begin(ST.STAMPS.made);
    const ask = (cells) => Array.from({ length: 300 }, (_, seed) => twice.get('spiral', 'spiral', seed, cells + (seed % 5), FLAT, TILT));
    let other = 0;
    for (const cells of [9, 14, 15]) {
      twice.begin(ST.STAMPS.made);
      const [a, b] = [ask(cells), ask(cells)];
      other += a.filter((s, n) => s !== b[n]).length;
    }
    must(other === 0, `7: a picture drawn twice gives ${other} galaxies another stamp the second time`);
    const all = ST.makeCache();
    all.begin(0);
    must(all.get('spiral', 'spiral', 5, 17, FLAT, TILT, true).half === 17, '7: whole is made now, whatever it takes');
    facts.push(`7: 300 at once: the first picture ${Math.round(first)} cells of stamps, the most after ${Math.round(most)}, at rest all their own after ${rest} pictures`);
  }
  facts.push(`7: byte for byte the same; the cache holds at most ${ST.STAMPS.cache}`);
}

// 8. COST.
{
  // The median of five batches (a busy machine spoils a batch, not the median); a stamp at the largest size, the dearest.
  const batches = [];
  for (let b = 0; b < 5; b += 1) {
    const t0 = process.hrtime.bigint();
    for (let i = 0; i < 40; i += 1) ST.makeStamp('spiral', 'spiral', 100 + b * 40 + i, 20, FLAT, TILT);
    batches.push(Number(process.hrtime.bigint() - t0) / 1e6 / 40);
  }
  const make = batches.sort((x, y) => x - y)[2];
  const stamp = ST.makeStamp('spiral', 'spiral', 101, 20, FLAT, TILT);
  const px = new Uint32Array(480 * 270);
  const ink = (t) => 0xff000000 + t * 0x303030;
  const t1 = process.hrtime.bigint();
  const M = 400;
  for (let i = 0; i < M; i += 1) ST.stampAt(px, 480, 270, 100 + (i % 200), 100, stamp, 20, ink, 0.5);
  const put = Number(process.hrtime.bigint() - t1) / 1e6 / M;
  must(inTime(make < 1), `8: a stamp takes ${make.toFixed(3)} ms to make (target 0.1 at the largest size, fails at 1)`);
  must(inTime(put < 0.4), `8: a 20-cell stamp takes ${put.toFixed(3)} ms to put down (fails at 0.4)`);
  facts.push(`8: make ${make.toFixed(3)} ms, put down (20 cells) ${put.toFixed(3)} ms`);
}

console.log(facts.map((f) => '  ' + f).join('\n'));
console.log('STAMPS CHECK PASSED');
