/*
 * BLACK HOLES near by (cyclical/one-hole-deep.ts, one-hole-pair.ts, one-hole-light.ts): what each claim is held to, and a fault planted for each that must turn it red.
 *   ONE LIGHT: what stands any way behind a hole is bent by the same rays as the sheet far behind;
 *   OWN DEPTH: a galaxy right behind is a ring and one a little off two arcs; one before the hole, and one of the hole's own catch, are as they are, cell for cell; and it comes on from nothing with the depth;
 *   ROUND BOTH: matter keeps to a line of equal pull: near its hole round that alone, farther out round both, never into either; nothing jumps in the light; alone, or once they are one, it is the plain ring;
 *   EATS: a ring is as bright as its hole eats, and nearly dark where that is nothing;
 *   KERNEL: the compiled way gives the very same picture, near by, with two at each other, and as they become one.
 *   node Temp/check-omega-black-holes.cjs            (each plant in a process of its own)
 */
'use strict';
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const os = require('node:os');

const PLANTS = {
  'one depth for all': ['one-hole-light.ts', 'const y = Math.min(LIGHT.DEEPS - 1e-9, (depth / (depth + LIGHT.HALF)) * LIGHT.DEEPS);', 'const y = Math.min(LIGHT.DEEPS - 1e-9, 0.2 * LIGHT.DEEPS);', /ONE LIGHT/],
  'its own catch is bent': ['one-hole-deep.ts', 'catches[i] === glass.catches && glass.catches >= 0 ? 0 :', 'catches[i] === -7 ? 0 :', /OWN DEPTH/],
  'what stands before is bent': ['one-hole-deep.ts', 'const depth = Math.max(0, ((off - glass.off) * cells) / glass.r);', 'const depth = Math.abs(((off - glass.off) * cells) / glass.r);', /OWN DEPTH/],
  'the other side is not seen': ['one-hole-deep.ts', 'for (let side = both ? 1 : -1; side >= -1; side -= 2) {', 'for (let side = 1; side >= 1; side -= 2) {', /OWN DEPTH/],
  'each goes by its own hole alone': ['one-hole-pair.ts', 'const between = ((1 + root) * (1 + root)) / far;', 'const between = 0;', /ROUND BOTH/],
  'they change over in the light': ['one-hole-pair.ts', 'ROUND.light = odd ? soft(Math.abs(pull / between - 1) / LAPS.same) : 1;', 'ROUND.light = 1;', /ROUND BOTH/],
  'it never settles': ['one-hole-pair.ts', 'const to = seen + off * settles;', 'const to = seen;', /ROUND BOTH/],
  'as bright whatever it eats': ['one-hole.ts', 'LIT.least + (1 - LIT.least) * Math.min(1, feast / LIT.full)', '1', /EATS/],
  'the kernel has another pull': ['one-hole-pair.ts', 'const pull = 1 / rho + weight / Math.sqrt(far * far + rho * rho);', 'const pull = 1.02 / rho + weight / Math.sqrt(far * far + rho * rho);', /KERNEL/],
  'the kernel has another light': ['one-hole.ts', 'light * (away + (0.5 - 0.5 * from)', 'light * (0.8 * away + (0.5 - 0.5 * from)', /KERNEL/],
  'the kernel bends by another law': ['one-hole.ts', 'const k = F(1 - F(F(q * bends) * fades));', 'const k = F(1 - F(F(q * bends) * F(fades * 1.0001)));', /KERNEL/],
  'a wisp from the next row': ['one-hole.ts', 'const [c, r] = [Math.floor(x / 6), Math.floor(y / 6)];', 'const [c, r] = [Math.floor(x / 6), Math.floor(y / 6) + 1];', /KERNEL/],
};
const plant = PLANTS[process.env.BLACK_PLANT ?? ''];
const edit = (file, source) => {
  if (plant === undefined || !file.replace(/\\/g, '/').endsWith(`cyclical/${plant[0]}`)) return source;
  assert.equal(source.split(plant[1]).length, 2, 'the plant finds its place');
  return source.replace(plant[1], () => plant[2]);
};
let failed = 0;
const claim = (name, run) => {
  if (plant !== undefined && !plant[3].test(name)) return;
  try {
    console.log(`ok   ${name}: ${run()}`);
  } catch (e) {
    failed += 1;
    console.log(`FAIL ${name}: ${String(e.message).split('\n')[0]}`);
  }
};

const L = require('./THE-VIEW/load.cjs');
const own = L.engine(edit);
const [O, D, P, I] = ['one-hole', 'one-hole-deep', 'one-hole-pair', 'one-hole-light'].map((f) => own.lib(`cyclical/${f}.ts`));

claim('ONE LIGHT: any way behind, by the same rays', () => {
  let worst = 0;
  for (let b = 1.35; b < 7; b += 0.05) worst = Math.max(worst, Math.abs(I.fromOf(b, 4.711) - b * I.behindOf((2.2 / b) ** 2)));
  assert.ok(worst < 0.06, `at the sheet's own depth the two are ${worst.toFixed(3)} discs apart`);
  // (Where its ring of light is, for what stands right behind: the farther behind, the wider.)
  const rings = [1.5, 4, 12, 40].map((depth) => { let b = 1.12; while (!(I.fromOf(b, depth) > 0)) b += 0.005; return b; });
  // (Seen a second time it must be the ring of the stars' own law, `bendOf`.)
  rings.forEach((b, n) => { const d = [1.5, 4, 12, 40][n]; assert.ok(Math.abs(b - Math.sqrt(I.bendOf(1, d))) < 0.05 * b, `${d} discs behind its ring is ${b.toFixed(2)} out, by the stars' law ${Math.sqrt(I.bendOf(1, d)).toFixed(2)}`); });
  return `the sheet's ${worst.toFixed(3)} discs off at the most; rings ${rings.map((b) => b.toFixed(2)).join(', ')} out`;
});

claim('OWN DEPTH: behind it is bent, before it and its own catch are not', () => {
  const [w, h, r] = [400, 400, 30];
  const INK = 0xff5060ff;
  const draw = (to, tw, th, x, y) => { for (let b = -4; b <= 4; b += 1) for (let a = -4; a <= 4; a += 1) { const [px, py] = [Math.floor(x) + a, Math.floor(y) + b]; if (px >= 0 && py >= 0 && px < tw && py < th) to[py * tw + px] = INK; } };
  const seen = (depth, off, catches = 9) => {
    const px = new Uint32Array(w * h);
    const held = { w, h, glasses: [{ x: 200.5, y: 200.5, r, off: 1, catches: 5 }], cells: 100, own: 1, catches: Int32Array.of(catches) };
    const moved = D.layHeld(px, held, 0, 200.5 + off * r, 200.5, 1 + (depth * r) / 100, 6, draw);
    return { px, moved };
  };
  const plain = (off) => { const px = new Uint32Array(w * h); draw(px, w, h, 200.5 + off * r, 200.5); return px; };
  const same = (a, b) => a.every((v, i) => v === b[i]);
  const ways = (px) => { const round = new Set(); let inside = 0; px.forEach((v, i) => { if (v === 0) return; const [x, y] = [(i % w) - 200, Math.floor(i / w) - 200]; if (Math.hypot(x, y) < r) inside += 1; round.add(Math.floor((Math.atan2(y, x) / (2 * Math.PI) + 1) * 36) % 36); }); return { round, inside }; };
  const ring = ways(seen(6, 0).px);
  assert.ok(ring.round.size === 36 && ring.inside === 0, `right behind: ${ring.round.size} of 36 ways round, ${ring.inside} cells before the disc`);
  const arcs = ways(seen(6, 0.6).px);
  assert.ok(arcs.round.size > 6 && arcs.round.size < 30 && arcs.round.has(0) && (arcs.round.has(18) || arcs.round.has(17)), `a little off: ${[...arcs.round].sort((a, b) => a - b)}`);
  for (const off of [0, 0.6, 1.5, 3]) {
    assert.ok(same(seen(-5, off).px, plain(off)), `before the hole, ${off} discs off, it is not as it is`);
    assert.ok(same(seen(6, off, 5).px, plain(off)), `the hole's own catch, ${off} discs off, is not as it is`);
  }
  // (From nothing, the more the farther behind.)
  const moves = [0, 0.05, 0.3, 1, 3, 9].map((depth) => seen(depth, 1.5).moved);
  assert.ok(moves[0] < 0.5 && moves[1] < 1, `it begins with ${moves[1].toFixed(1)} cells`);
  for (let k = 1; k < moves.length; k += 1) assert.ok(moves[k] >= moves[k - 1], `${moves}`);
  // (And nothing is left on the tile for the next one.)
  assert.ok(D.TILE.cells.every((v) => v === 0), 'the tile is not empty');
  return `a ring all round, two arcs over ${arcs.round.size} of 36 ways; moved ${moves.map((v) => v.toFixed(0)).join(', ')} cells by depth`;
});

claim('ROUND BOTH: by the pull of both', () => {
  const at = (rho, turns, apart, weight = 1, pulls = 1, settles = 0) => {
    const [c, s] = [O.cosTurn(turns), O.sinTurn(turns)];
    P.roundBoth(rho, c, s, turns, apart, 0, 0, weight, pulls, settles);
    return { x: P.ROUND.a + (P.ROUND.other ? apart : 0), y: P.ROUND.b, other: P.ROUND.other, light: P.ROUND.light };
  };
  const said = [];
  for (const weight of [1, 0.6, 1.7]) {
    const apart = 1.9 * (1 + weight);
    // (Far in: round its own hole.)
    for (let t = 0; t < 2; t += 0.01) { const p = at(1.22, t, 2 * apart, weight); assert.ok(!p.other && Math.hypot(p.x, p.y) < 1.6, 'near its hole it is round that'); }
    // (Farther out: both sides, and into neither.)
    for (const rho of [2.2, 2.8, 3.3]) {
      let [left, right, least, off, far, jump] = [0, 0, Infinity, 0, 0, 0];
      const pull = 1 / rho + weight / Math.hypot(apart, rho);
      let was = null;
      for (let t = 0; t < 2; t += 0.005) {
        const p = at(rho, t + 1e-4, apart, weight);
        if (p.x < 0) left += 1;
        if (p.x > apart) right += 1;
        const [a, b] = [Math.hypot(p.x, p.y), Math.hypot(p.x - apart, p.y)];
        least = Math.min(least, a, b / weight);
        off = Math.max(off, Math.abs(1 / a + weight / b - pull) / pull);
        far = Math.max(far, a);
        if (was !== null) jump = Math.max(jump, Math.hypot(p.x - was.x, p.y - was.y));
        was = p;
      }
      assert.ok(left > 40 && right > 40, `${rho} out, the other ${weight} as heavy: ${left} and ${right} of 400 beyond the one and the other`);
      assert.ok(least > 0.9, `${rho} out it comes ${least.toFixed(2)} near a hole`);
      assert.ok(off < 0.03, `${rho} out it leaves its line by ${(off * 100).toFixed(1)} of 100`);
      assert.ok(jump < 0.35, `${rho} out it jumps by ${jump.toFixed(2)}`);
      if (weight === 1) said.push(`${rho} out: ${least.toFixed(2)} from a hole at the least`);
    }
  }
  // (As the two come nearer a dot goes over from its own ring to the one round both: where it must change place, it is dark.)
  let [worst, over] = [0, 0];
  for (let n = 0; n < 40; n += 1) {
    let was = null;
    for (let apart = 12; apart > 2.2; apart -= 0.004) {
      const p = at(1.5 + n * 0.045, 3 + n * 0.37, apart);
      if (was !== null && Math.hypot(p.x - was.x, p.y - was.y) > 0.3) { over += 1; worst = Math.max(worst, p.light, was.light); }
      was = p;
    }
  }
  assert.ok(over > 5 && worst < 0.1, `${over} change over, as bright as ${worst.toFixed(2)}`);
  // (Alone, and once they are one: the plain ring.)
  let most = 0;
  for (const [apart, pulls, settles] of [[9, 0.001, 0], [0.01, 1, 1]]) for (let t = 0; t < 2; t += 0.013) { const p = at(2.4, t, apart, 1, pulls, settles); most = Math.max(most, Math.hypot(p.x - 2.4 * O.cosTurn(t), p.y - 2.4 * O.sinTurn(t))); }
  assert.ok(most < 0.02, `alone or as one it is ${most.toFixed(3)} off the plain ring`);
  return `${said.join('; ')}; ${over} change over, unseen (${worst.toFixed(2)})`;
});

claim('EATS: as bright as it eats', () => {
  const light = (feast) => {
    O.DOTS.n = 0;
    const r = 24;
    for (let k = 0; k < 40; k += 1) O.starsOf({ x: 0, y: 0, r, plane: O.planeOf(11), feast }, { id: 1000 + k * 7, at: -12 - k * 1.2, fall: 7, dx: 150 * O.cosTurn(O.luck(k, 3)), dy: 150 * O.sinTurn(O.luck(k, 3)), size: 4, flat: 0.5, inks: [0xffffffff, 0xffffffff, 0xffffffff], stars: 40, stay: 39, beam: 0 }, 0, 600);
    let all = 0;
    for (let n = 0; n < O.DOTS.n; n += 1) { const p = O.DOTS.ink[n]; all += O.DOTS.light[n] * (0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255)); }
    return all;
  };
  const row = [0, 0.15, 0.35, 0.6, 0.9].map(light);
  for (let k = 1; k < row.length; k += 1) assert.ok(row[k] > row[k - 1], `${row.map(Math.round)}`);
  assert.ok(row[0] < 0.12 * row[4], `where nothing is eaten it has ${(row[0] / row[4]).toFixed(2)} of the light of a full one`);
  return `against a full one ${row.map((v) => (v / row[4]).toFixed(2)).join(', ')}`;
});

claim('KERNEL: the same picture', () => {
  const [w, h, N, AT] = [600, 323, 3933, 38.7];
  const fold = (v, span) => v - Math.floor(v / span) * span;
  const pages = [true, false].map((fast) => {
    const it = L.engine(edit);
    it.lib('cyclical/one-hole.ts').ONE_HOLE.on = true;
    const { FAST } = it.lib('cyclical/one-hole-fast.ts');
    FAST.on = fast;
    it.lib('cyclical/one-hole-bend.ts').FAST_BEND.on = fast;
    const map = it.lib('cyclical/one-hole-map.ts');
    const env = { w, h, pointer: null, solids: [], random: L.random(7), ground: it.lib('theme.ts').themeGround('signal', true) };
    const values = it.values({ minutes: 10 });
    it.clock.now = it.moment(N, (AT - 2) / 60, 10);
    return { it, env, values, map, FAST, px: new Uint32Array(w * h), state: it.V.surveyEngine.init(env, values) };
  });
  const { cycle } = pages[0].state.cosmos;
  const u = pages[0].map.bodiesOf(cycle).unions.reduce((a, b) => (Math.abs(a.at - AT / 60) < Math.abs(b.at - AT / 60) ? a : b));
  let bad = 0;
  for (const s of plant === undefined ? [-20, 1, 5.4, 7.4] : [1]) {
    const f = u.at + s / 600;
    const { x, y } = pages[0].map.bodyAt(cycle, u.a, f, false, null, true);
    for (const p of pages) {
      const { root } = p.state.cosmos;
      root.cam = { x: fold(x, 1), y: fold(y, 0.5), z: 5.5, lift: 0 };
      root.camTo = { ...root.cam };
      root.roamed = true;
      p.it.clock.now = p.it.moment(N, f, 10);
      p.it.V.surveyEngine.step(p.state, p.values, p.env);
      p.px.fill(0);
      p.it.V.surveyEngine.render(p.state, p.values, p.px, p.it.palette, p.env);
    }
    pages[0].px.forEach((v, i) => { if (v !== pages[1].px[i]) bad += 1; });
  }
  assert.ok(pages[0].FAST.last > 3000 && pages[1].FAST.last === 0, `by the kernel ${pages[0].FAST.last} dots, by the other ${pages[1].FAST.last}`);
  assert.equal(bad, 0, `${bad} cells are another`);
  return `${pages[0].FAST.last} dots by the kernel, every cell the same`;
});

if (plant !== undefined) process.exit(failed > 0 ? 1 : 0);
(async () => {
  const names = Object.keys(PLANTS);
  const one = (name) => new Promise((done) => {
    const child = spawn(process.execPath, [__filename], { env: { ...process.env, BLACK_PLANT: name } });
    let out = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { out += d; });
    child.on('exit', (code) => {
      const red = code === 1 && /^FAIL/m.test(out);
      if (!red) failed += 1;
      console.log(`  ${red ? 'red ' : 'MISS'} plant ${name}: ${(out.match(/^FAIL.*$/m)?.[0] ?? out.trim().slice(-200)).slice(0, 170)}`);
      done();
    });
  });
  const hands = Math.max(1, Math.min(4, os.cpus().length));
  await Promise.all(Array.from({ length: hands }, async () => { while (names.length > 0) await one(names.shift()); }));
  console.log(failed === 0 ? 'BLACK HOLES: all green, every plant red' : `BLACK HOLES: ${failed} wrong`);
  process.exit(failed === 0 ? 0 : 1);
})();
