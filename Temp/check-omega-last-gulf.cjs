/*
 * THE LAST GULF: does it hold? OMEGA's real code in plain node (`Temp/last-gulf/road.cjs`, `Temp/hole-far/kit.cjs`).
 *   node Temp/check-omega-last-gulf.cjs             every part, four at a time, each a process of its own (about a minute)
 *   node Temp/check-omega-last-gulf.cjs --plants    each part with its faults planted: red is right
 *   node Temp/check-omega-last-gulf.cjs --part rolls [--plant 0]
 */
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { K, begin, roll } = require('./last-gulf/road.cjs');
const B = 'starfieldplus/';
/** Three galaxies: two spirals and a giant whose hole weighs some 200 times as much. */
const THREE = [['spiral', 3], ['spiral', 7], ['giant', 3]];
/** Every sum of the body's grains and the gulf's own dots in a picture. */
function counting(p) { const body = p.L.of(`${B}body`), was = body.drawBody; const n = { body: 0 }; body.drawBody = (...a) => (n.body = was(...a)); return n; }
const own = (p) => (p.seen.on ? p.seen.crowd + p.seen.sheet + p.seen.last + p.seen.trail : 0);

const PARTS = {
  /** On every roll at least three new things, or the hole itself. New: a sun or a star of the body come past, one of the gulf's come past or into sight, a ring or a stream one is come to; all by true place. */
  rolls: { plants: [[`${B}last-gulf.ts`, 'const all = crowdShare(d);', 'const all = 0;'], [`${B}last-gulf-draw.ts`, 'if (!find(c, w, h, off, rs, bends, x, y, z)) return;', 'return;']], run(plant) {
    for (const [kind, nth] of THREE) {
      const p = begin({ kind, nth, plant }), { grand } = p.L.of(`${B}grand`), g = p.sky.portrait.grains, D = p.L.of(`${B}last-gulf`);
      const far = [...p.sky.systems.map((q) => Math.hypot(q.x, q.y, q.z)), ...Array.from({ length: g.n }, (_, i) => Math.hypot(g.x[i], g.y[i], g.z[i]))].map((v) => v * 23);
      const suns = p.heart().truly.dark * 23 / (Math.sqrt(27) / 2) / 3.1215e-13, gulf = D.makeGulf(p.sky.portrait.field.seed >>> 0, Math.round(suns));
      let was = p.ly(), least = Infinity, rolls = 0, crowds = 0;
      for (let r = 1; r <= 87 && !/^AT THE HEART/.test(p.said()); r += 1) {
        roll(p); p.draw(); rolls += 1;
        const d = p.ly(), n = D.newBetween(gulf, was, d), passed = far.filter((v) => v >= d && v < was).length, all = passed + n.cold + n.crowd + n.small + n.stream + n.sheet + n.last;
        if (!grand.drawn) { least = Math.min(least, all); assert.ok(all >= 3, `${kind} ${nth}, roll ${r} (${d.toPrecision(3)} light-years): three new things (${JSON.stringify(n)}, and ${passed} of the body's)`); }
        // (What the sums say is there is drawn, too.)
        if (d < 1500 && d > 0.05 && p.seen.on && p.seen.much.gold > 0.5) { crowds += 1; assert.ok(p.seen.crowd > 60, `${kind} ${nth}, roll ${r}: the crowd is in the picture (${p.seen.crowd})`); }
        was = d;
      }
      assert.ok(rolls > 50 && crowds > 20, 'the road was gone, and the gulf was on it');
      console.log(`${kind} ${nth}: ${rolls} rolls, ${least} new things at the least before the hole shows`);
    }
  } },
  /** Where each thing lies, read out of what is drawn, against the brief's table: to a tenth. */
  places: { plants: [[`${B}last-gulf.ts`, 'small: { R: 6.2,', 'small: { R: 12.4,'], [`${B}last-gulf.ts`, 'last: { many: 42, from: 480 * AU', 'last: { many: 42, from: 1480 * AU'], [`${B}last-gulf.ts`, 'power: 1.2,', 'power: 1.7,']], run(plant) {
    const L = K.open({ on: true, plant }), D = L.of(`${B}last-gulf`), G = L.of(`${B}last-gulf-gas`), near = (v, want, what) => { console.log(`${what}: ${v.toPrecision(3)}, ${want} in the table`); assert.ok(Math.abs(v / want - 1) <= 0.1, `${what} is ${v.toPrecision(3)}, to a tenth of ${want}`); };
    const AU = 1 / 63241, all = [];
    for (const _ of G.gasBySlices(4117, 1, (part) => all.push(...part.surfaces)));
    /** The middle of a ring's gas, from its sheets' own dots (each as much room as it covers). */
    const middle = (of, channel) => { let [s, m] = [0, 0]; for (const q of all.filter((x) => x.of === of && x.kind === 'sheet')) for (let j = 0; j < q.high; j += 1) { const r = Math.exp(q.from + ((j + 0.5) / q.high) * (q.to - q.from)); for (let i = 0; i < G.ROUND; i += 1) { const v = (q.dots[j * G.ROUND + i] >>> channel) & 255; s += v * r; m += v; } } return s / m; };
    near(middle('cold', 16), 330, 'the great ring, light-years off'); near(middle('small', 16), 6.2, 'the small ring');
    const reach = all.filter((x) => x.of === 'stream').map((q) => { const has = (j) => { for (let i = 0; i < G.ROUND; i += 1) if ((q.dots[j * G.ROUND + i] & 255) > 12) return true; return false; }; let j = 0; while (!has(j)) j += 1; return Math.exp(q.from + (j / q.high) * (q.to - q.from)); });
    assert.equal(reach.length, 3, 'three streams'); near(Math.min(...reach), 0.33, 'the streams\' inner end');
    const many = 60, [sheet, last] = [[], []];
    for (let s = 1; s <= many; s += 1) { const g = D.makeGulf(s * 7919, 4e6); assert.equal(g.last.length, 42); assert.equal(g.sheet.length, 90); sheet.push(...g.sheet.map((o) => o.a)); last.push(...g.last.map((o) => o.a)); }
    near(Math.min(...sheet), 0.13, 'the sheet, from'); near(Math.max(...sheet), 1.6, 'the sheet, to'); near(Math.min(...last) / AU, 480, 'the last suns, from (Earth to Sun)'); near(Math.max(...last) / AU, 9000, 'the last suns, to');
    // (The crowd's own law: so many within a distance as its 1.2th power, counted.)
    const slopes = [2000, 60, 2, 0.1].map((d) => { let [a, b] = [0, 0]; for (let s = 1; s <= 12; s += 1) D.eachOfCrowd(D.makeGulf(s * 31, 4e6), d, (x, y, z, _w, _l, light) => { const r = Math.hypot(x, y / 0.8, z); if (light > 0) { if (r < 3 * d) a += 1; if (r < 0.5 * d) b += 1; } }); return Math.log(a / b) / Math.log(6); });
    near(slopes.reduce((s, v) => s + v, 0) / 4, 1.2, 'the crowd, its power');
    // Another hole: the last suns' rounds as the root of its mass, the sheet as it was.
    const heavy = D.makeGulf(7919, 4e8), light = D.makeGulf(7919, 4e6); near(heavy.last[0].a / light.last[0].a, 10, 'a hole a hundred times as heavy, its last suns so many times as far'); near(heavy.sheet[0].a / light.sheet[0].a, 1, '...its sheet');
  } },
  /** In, and out again: every dot is given back. (The view, which turns slowly by itself, and the universe's clock held, as `check-omega-hole-far.cjs` has it.) */
  back: { plants: [[`${B}last-gulf-draw.ts`, 'const day = simTime(state);', 'const day = simTime(state) + performance.now();'], [`${B}last-gulf.ts`, 'const random = seeded((g.seed ^ Math.imul(k + 400, 0x9e3779b1)) >>> 0);', 'const random = Math.random;']], run(plant) {
    const at = [8, 15, 24, 33, 42, 50, 58, 66], p = begin({ kind: 'spiral', nth: 3, plant }); p.env.still = true;
    roll(p, 1); const { yaw } = p.sky.visit, { simT, clock, t } = p.sky; let seen = 0;
    const shot = () => { Object.assign(p.sky, { simT, clock, t }); return p.draw(); };
    const go = (way) => { p.act(`wheel-${way}`); p.sky.visit.yaw = yaw; p.step(1); };
    const kept = new Map();
    for (let r = 2; r <= 70; r += 1) { go('in'); if (at.includes(r)) { kept.set(r, { px: shot().slice(), d: p.ly() }); seen += p.seen.on ? 1 : 0; } }
    assert.equal(seen, at.length, 'the gulf is in every one of the pictures kept');
    for (let r = 69; r >= 2; r -= 1) { go('out'); if (at.includes(r)) { const was = kept.get(r), px = shot(); let n = 0; for (let i = 0; i < px.length; i += 1) if (px[i] !== was.px[i]) n += 1; console.log(`roll ${r}: ${was.d.toPrecision(4)} light-years in, ${p.ly().toPrecision(4)} out; ${n} cells of ${px.length} not the same`); assert.ok(Math.abs(p.ly() / was.d - 1) < 1e-6, `roll ${r}: as far off as on the way in`); assert.equal(n, 0, `roll ${r}: every cell as it was on the way in`); } }
  } },
  /** From every sun: nothing of it. The nearest, cell for cell with the switch off; the others stand farther off than it begins. */
  suns: { plants: [[`${B}last-gulf-draw.ts`, 'const STARTS = 5200;', 'const STARTS = 9200;']], run(plant) {
    for (const [kind, nth] of THREE) {
      const [a, b] = [begin({ kind, nth, plant }), begin({ kind, nth, on: false })], off = K.nearest(a);
      let same = 0;
      for (const { k, d } of off.slice(0, 5)) { for (const p of [a, b]) { K.stand(p, k); p.draw(); } let n = 0; for (let i = 0; i < a.px.length; i += 1) if (a.px[i] !== b.px[i]) n += 1; assert.equal(n, 0, `${kind} ${nth}, from sun ${k}, ${(d * 23).toFixed(0)} light-years off: ${n} cells tell of it`); assert.equal(a.seen.on, false, `${kind} ${nth}: nothing is worked out from sun ${k}`); same += 1; }
      assert.ok(off[0].d * 23 > 5500, 'the nearest sun of all stands where the gulf ends');
      console.log(`${kind} ${nth}: ${same} nearest suns cell for cell, the other ${off.length - same} farther off`);
    }
  } },
  /** Its dots are paid for: no more of them, the body's and its own together, than there are today (three in a hundred over at the most). */
  dots: { plants: [[`${B}last-gulf-draw.ts`, 'most: 0.66 };', 'most: 0 };']], run(plant) {
    for (const [kind, nth] of THREE) {
      const [a, b] = [begin({ kind, nth, plant }), begin({ kind, nth, on: false })], [na, nb] = [counting(a), counting(b)]; let most = [0, 0];
      for (let r = 1; r <= 78; r += 1) { for (const p of [a, b]) roll(p); if (r % 3) continue; a.draw(); b.draw(); const over = (na.body + own(a)) / nb.body; if (over > most[0]) most = [over, r]; assert.ok(over <= 1.03, `${kind} ${nth}, roll ${r}: ${na.body} of the body's and ${own(a)} of its own, ${nb.body} today`); }
      console.log(`${kind} ${nth}: at the most ${(most[0] * 100).toFixed(0)}% of today's dots (roll ${most[1]})`);
    }
  } },
  /** Paused they stand; else the last suns move as fast as the brief has it: half a dot a second at roll 58, two at 62, nine at 67 (on the bench's lens, 307 cells to a tangent of 1). */
  moves: { plants: [[`${B}last-gulf.ts`, '365.25 * Math.sqrt', '3.6525 * Math.sqrt']], run(plant) {
    const L = K.open({ on: true, plant }), D = L.of(`${B}last-gulf`), [a, b] = [{}, {}];
    for (const [r, want] of [[49, 0.1], [58, 0.5], [62, 2], [67, 9]]) {
      const d = 5520 / 1.25 ** r, all = [];
      for (let s = 1; s <= 30; s += 1) for (const o of D.makeGulf(s * 77, 4e6).last) { D.placeOf(o, D.roundAt(o, 100), a); D.placeOf(o, D.roundAt(o, 101), b); const far = Math.hypot(a.x, a.y, a.z); if (far < 2.5 * d) all.push(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) / d * 307 * 0.7); }
      const mean = all.reduce((s, v) => s + v, 0) / Math.max(1, all.length); console.log(`roll ${r}: ${mean.toFixed(2)} dots a second, ${all.length} of them near by`);
      if (r === 49) assert.ok(mean < want, 'far out they stand'); else assert.ok(all.length > 0 && mean > want / 3 && mean < want * 3, `roll ${r}: about ${want} dots a second (${mean.toFixed(2)})`);
    }
  } },
  /** Where the hole takes over, in and out: the grains that went for the gulf's suns come back over more than a second, never a bunch at once. By how many of today's the body draws, a picture (30 a second, a roll every 8). */
  bunch: { plants: [[`${B}last-gulf-draw.ts`, 'from: 0.065, last: 0.125, none', 'from: 0.7, last: 0.7, none']], run(plant) {
    for (const [kind, nth, from] of [['spiral', 3, 50], ['giant', 3, 34]]) {
      const [a, b] = [begin({ kind, nth, plant }), begin({ kind, nth, on: false })], [na, nb] = [counting(a), counting(b)], share = []; let least = 1;
      const ride = (way) => { for (let r = 0; r < 20; r += 1) { for (const p of [a, b]) roll(p, 1, way); for (let k = 0; k < 8; k += 1) { for (const p of [a, b]) { p.step(2); p.draw(); } share.push(na.body / nb.body); least = Math.min(least, share.at(-1)); } } };
      for (let r = 1; r < from; r += 1) for (const p of [a, b]) roll(p);
      ride('in'); ride('out');
      const [one, all] = [1, 30].map((n) => Math.max(...share.slice(n).map((v, i) => Math.abs(v - share[i])))), swing = 1 - least;
      console.log(`${kind} ${nth}: ${(swing * 100).toFixed(0)}% of the body's grains go and come; at the most ${(one * 100).toFixed(1)}% in a picture, ${(all * 100).toFixed(0)}% in a second`);
      assert.ok(swing > 0.3, 'they went and came'); assert.ok(one < 0.06, `${kind} ${nth}: ${(one * 100).toFixed(0)}% of them in one picture`); assert.ok(all < 0.75 * swing, `${kind} ${nth}: ${(all * 100).toFixed(0)}% of them within a second, of ${(swing * 100).toFixed(0)}%`);
    }
  } },
  /** Come to the hole itself, every cell is the one it was: of the gulf nothing is left. */
  close: { plants: [[`${B}last-gulf-draw.ts`, 'none: 0.96 }', 'none: 9.6 }']], run(plant) {
    for (const [kind, nth, from] of [['spiral', 3, 73], ['spiral', 7, 74], ['giant', 3, 53]]) {
      const [a, b] = [begin({ kind, nth, plant }), begin({ kind, nth, on: false })];
      for (let r = 1; r <= 86; r += 1) { for (const p of [a, b]) roll(p); if (r < from || (r - from) % 4) continue; a.draw(); b.draw(); let n = 0; for (let i = 0; i < a.px.length; i += 1) if (a.px[i] !== b.px[i]) n += 1; assert.equal(n, 0, `${kind} ${nth}, roll ${r}: ${n} cells are not today's`); }
      console.log(`${kind} ${nth}: from roll ${from} on cell for cell today's`);
    }
  } },
  /** It ships switched off. */
  off: { plants: [], run() { const L = K.open({ on: true }); assert.equal(L.of(`${B}last-gulf`).LAST_GULF.on, false, 'the switch is off'); const [a, b] = [begin({ on: false }), begin({ on: false })]; for (const p of [a, b]) for (let r = 0; r < 20; r += 1) roll(p); a.draw(); assert.equal(a.seen.on, false, 'and nothing of it is worked out'); console.log('off'); } },
};
module.exports = { PARTS };
if (require.main === module) {
  const opt = (n) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? undefined : process.argv[i + 1]; };
  if (opt('part')) { const part = PARTS[opt('part')], n = opt('plant'); part.run(n === undefined ? null : part.plants[+n]); }
  else {
    const planted = process.argv.includes('--plants'), jobs = Object.entries(PARTS).flatMap(([name, part]) => (planted ? part.plants.map((_, n) => [name, n]) : [[name]])); let bad = 0;
    const go = ([name, n]) => new Promise((done) => { const from = Date.now(), c = spawn(process.execPath, [__filename, '--part', name, ...(n === undefined ? [] : ['--plant', String(n)])]); let out = ''; c.stdout.on('data', (d) => (out += d)); c.stderr.on('data', (d) => (out += d));
      c.on('close', (code) => { const why = /AssertionError[^\n]*: ([^\n]+)/.exec(out)?.[1], ok = n === undefined ? code === 0 : code !== 0 && why !== undefined; if (!ok) bad += 1; console.log(`${ok ? (n === undefined ? 'ok  ' : 'seen') : 'RED '} ${name}${n === undefined ? '' : ` with fault ${n}`} (${((Date.now() - from) / 1000).toFixed(0)} s)${why ? `: ${why.slice(0, 170)}` : ''}\n${ok && n !== undefined ? '' : out.split('\n').slice(0, 24).join('\n')}`); done(); }); });
    const lane = async () => { for (let j = jobs.shift(); j !== undefined; j = jobs.shift()) await go(j); };
    Promise.all(Array.from({ length: 4 }, lane)).then(() => { console.log(bad === 0 ? (planted ? 'EVERY PLANTED FAULT SEEN' : 'THE LAST GULF: ALL HOLDS') : `${bad} RED`); process.exitCode = bad === 0 ? 0 : 1; });
  }
}
