/**
 * A GALAXY FALLS WITH ITS WHOLE BODY (`cyclical/whole-fall.ts`, called in `ringOf`), by the site's own code.
 * By the law alone, one hole and one galaxy:
 *   LAW     how much of it falls as a body goes by how unlike the ways of its two sides are, its size times how far off it began: nothing for a small one or one from near by, all for a large one from far off, never a step between, and nothing when it is switched off
 *   SMALL   a hole under 3.2 cells has none, and it comes in little by little above that
 *   TWICE   a moment asked for alone, after another or backwards is the same to the last bit; and no built-in sine, power or chance places it
 *   LATER   with the inks left open (a helper lays the ring) the dots are the same, and the inks put in afterwards are the same inks
 *   STEPS   at 30 pictures a second no star jumps, none is there or gone at once, from before the fall to the last of it
 *   CLEAR   nothing of it is nearer to the hole than the ring's own inner edge once it is in the ring
 *   WIDTH   the larger the galaxy, the wider its ring, by itself
 *   FADES   its light dies away to nothing, and no step of it is more than a small part of it
 *   SEAM    while the web's own drawing of it gives way the body comes star by star: none at first, all at the end, none that leaves again
 * On the live map, universe 456 (its second heaviest hole takes much from far off):
 *   OFF     switched off the picture is as without it, cell for cell
 *   ADDS    with it on every dot of the thread is still there, and there are more near a large hole
 *   REAL    a galaxy's size is its real one: with every galaxy seen twice as near the eye, and twice as large for it, as many fall with a body, and as wide
 *   FAR     on the whole map not a dot is another
 * Run: node Temp/check-omega-whole-fall.cjs [--plants]
 */
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), { execFile } = require('node:child_process');
const L = require('./THE-VIEW/load.cjs'), FILE = 'whole-fall.ts';
/** name: [what is there, what is put there, the claim that must catch it]. */
const PLANTS = {
  'all alike': ['soft((s - WHOLE_FALL.from) / (WHOLE_FALL.full - WHOLE_FALL.from))', '1', 'LAW'],
  'far or near is one': ['(size * off) / (RING.ring * RING.ring)', '(size * 9) / (RING.ring * RING.ring)', 'LAW'],
  'by the size it is seen at': ['', '', 'REAL'],
  'on when it is off': ['WHOLE_FALL.on && s >', 's >', 'LAW'],
  'tiny holes too': ['share * wholeAt(r));', 'share);', 'SMALL'],
  'by chance': ['const lift = RING.thick', 'const lift = (1 + Math.random() * 0.01) * RING.thick', 'TWICE'],
  'it remembers': ['const lean = luck(meal.id, 77);', 'const lean = luck(meal.id, (SPOT.x * 1000) | 0);', 'TWICE'],
  'mixes an open ink': ['hot > 0 ? heated(ink, hot * glowOf(feast), hot) : ink', 'hot > 0 ? (ink >>> 1) : ink', 'LATER'],
  'a jump into the ring': ['turns = came + round * (1 - 0.35 * flung);', 'turns = came + 0.1 + round * (1 - 0.35 * flung);', 'STEPS'],
  'gone at once': ['light = soft((life - age) / (0.35 * life))', 'light = 1', 'STEPS'],
  'into the hole': ['Math.max(inner + 0.25, RING.ring + WHOLE_FALL.wide * S', 'Math.max(0.5, RING.ring - 2 + WHOLE_FALL.wide * S', 'CLEAR'],
  'as wide for all': ['RING.ring + WHOLE_FALL.wide * S * (0.75', 'RING.ring + WHOLE_FALL.wide * 0.16 * (0.75', 'WIDTH'],
  'it stops short': ['WHOLE_FALL.longer) * cycle;\n  if', 'WHOLE_FALL.longer * 0.05) * cycle;\n  if', 'FADES'],
  'beside the web\'s own': ['of[at + 5] >= meal.comes', 'false', 'SEAM'],
  'always on the map': ['WHOLE_FALL.on && s >', 's >', 'OFF'],
  'the thread is taken out': ['', '', 'ADDS'],
  'the whole map has them': ['least: [3.2, 7] as', 'least: [0.1, 0.2] as', 'FAR'],
};
const MAPS = ['OFF', 'ADDS', 'REAL', 'FAR'], [, , mode, name, only] = process.argv;
if (mode !== '--child') {
  const run = (plant, claim) => new Promise((done) => execFile(process.execPath, [__filename, '--child', plant, claim], { encoding: 'utf8', maxBuffer: 1 << 26 }, (e, out, err) => done({ plant, claim, bad: e !== null, out: `${out}${err}` })));
  (async () => {
    const jobs = [['', 'LAWS'], ...MAPS.map((m) => ['', m]), ...(mode === '--plants' || mode === undefined ? Object.entries(PLANTS).map(([p, v]) => [p, v[2]]) : [])];
    let red = 0;
    await Promise.all(Array.from({ length: 4 }, async () => {
      while (jobs.length > 0) {
        const { plant, claim, bad, out } = await run(...jobs.shift());
        if (plant === '') { console.log(out.trim()); if (bad) red += 1; continue; }
        const caught = bad && out.includes(`RED ${claim}`);
        console.log(`${caught ? 'ok  ' : 'RED '} plant "${plant}" ${caught ? 'is caught by' : 'is NOT caught by'} ${claim}${caught ? `: ${(/RED \S+: (.*)/.exec(out) ?? [])[1]?.slice(0, 150)}` : `\n${out.slice(-600)}`}`);
        if (!caught) red += 1;
      }
    }));
    console.log(red === 0 ? 'A GALAXY FALLS WITH ITS WHOLE BODY: every claim holds' : `${red} RED`);
    process.exit(red === 0 ? 0 : 1);
  })();
  return;
}
const plant = PLANTS[name] ?? null, wants = (claim) => (only === 'LAWS' ? !MAPS.includes(claim) : only === claim);
let red = 0;
const claim = (word, text, f) => { if (!wants(word)) return; try { const more = f(); console.log(`ok   ${word}: ${text}${more ? ` (${more})` : ''}`); } catch (e) { red += 1; console.log(`RED ${word}: ${String(e.message).split('\n')[0]}`); } };
/** The planted fault, and for the law alone each star's own number in place of its galaxy's, so that one can be followed. */
const edits = (bench) => (file, text) => {
  const at = path.basename(file);
  if (at !== FILE) return text;
  if (plant !== null && plant[2] !== 'ADDS' && plant[2] !== 'REAL') { assert.equal(text.split(plant[0]).length, 2, `the plant finds its place ${text.split(plant[0]).length - 1} times`); text = text.replace(plant[0], () => plant[1]); }
  if (bench) { const was = 'Math.min(1, light), meal.id);'; assert.equal(text.split(was).length, 2, 'the last line has moved'); text = text.replace(was, 'Math.min(1, light), FIRST + n);'); }
  return text;
};

if (!MAPS.includes(only)) {
  const { lib } = L.light(edits(true)), O = lib('cyclical/one-hole.ts'), F = lib('cyclical/whole-fall.ts'), { DOTS } = O;
  const CYCLE = 600, INKS = [0xffc0e0ff, 0xffe0a060, 0xff6090d0], plane = O.planeOf(5);
  const hole = (r, more = {}) => ({ x: 300, y: 160, r, plane, feast: 0.7, ...more });
  const meal = (size, more = {}) => ({ id: 41, at: 100, fall: 9, dx: 62, dy: -33, size, flat: 0.45, inks: INKS, stars: 30, beam: 0, ...more });
  const lay = (h, m, now, share = 1) => { DOTS.n = 0; F.layWhole(h, m, now, share, CYCLE, m.size / h.r); const n = DOTS.n; return { n, x: DOTS.x.slice(0, n), y: DOTS.y.slice(0, n), z: DOTS.z.slice(0, n), light: DOTS.light.slice(0, n), ink: DOTS.ink.slice(0, n), who: DOTS.who.slice(0, n) }; };
  const same = (a, b, but = '') => a.n === b.n && Object.keys(a).every((k) => k === 'n' || k === but || a[k].every((v, i) => Object.is(v, b[k][i])));
  const MOMENTS = [91.2, 93, 95.5, 98, 99.6, 101, 104, 109, 115];
  claim('LAW', 'small: a thread; large and near: all of it; never a step', () => {
    const at = F.fallsWhole;
    assert.equal(at(0.05, 6), 0, 'a small one falls as a body');
    assert.equal(at(0.2, 2), 0, 'one from near by falls as a body');
    assert.ok(at(0.15, 14) > 0.99, `a large one from far off is only ${at(0.15, 14)} whole`);
    for (let s = 0; s < 0.5; s += 0.002) for (const d of [2, 6, 12, 20]) { const [a, b] = [at(s, d), at(s + 0.002, d)]; assert.ok(b >= a && b - a < 0.08 && a >= 0 && b <= 1, `a step at size ${s.toFixed(3)}: ${a} to ${b}`); }
    F.WHOLE_FALL.on = false; const off = at(0.15, 14); F.WHOLE_FALL.on = true;
    assert.equal(off, 0, 'switched off it goes on');
  });
  claim('SMALL', 'none in a hole under 3.2 cells, and little by little above', () => {
    for (const r of [0.5, 1.5, 3, 3.2]) for (const now of MOMENTS) assert.equal(lay(hole(r), meal(r * 0.7), now).n, 0, `a hole of ${r} cells has ${lay(hole(r), meal(r * 0.7), now).n} dots`);
    let was = 0;
    for (let r = 3.2; r < 9; r += 0.05) { const { n } = lay(hole(r), meal(r * 0.7), 99); assert.ok(Math.abs(n - was) <= 8, `${was} dots, then ${n} at ${r.toFixed(2)} cells`); was = n; }
    assert.ok(was > 40, `a hole of 9 cells has only ${was}`);
    return `${was} stars at 9 cells`;
  });
  claim('TWICE', 'the moment alone', () => {
    const one = MOMENTS.map((now) => lay(hole(20), meal(11), now));
    [...MOMENTS.keys()].reverse().forEach((k) => { lay(hole(9), meal(5, { id: 7 }), 97); assert.ok(same(one[k], lay(hole(20), meal(11), MOMENTS[k])), `at ${MOMENTS[k]} it is another the second time`); });
    const text = fs.readFileSync(path.join(L.REPO, 'app/lib/backdrops/cyclical', FILE), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    const not = text.match(/Math\.(?!sqrt|min|max|floor|abs)\w+|\*\*|Date|performance/g);
    assert.equal(not, null, `it uses ${not}`);
    return `${one.reduce((a, v) => a + v.n, 0)} dots`;
  });
  claim('LATER', 'inks left open give the same dots and the same inks', () => {
    const { LATER } = O, codes = [41 * 4, 41 * 4 + 1, 41 * 4 + 2];
    let open = 0;
    for (const now of MOMENTS) {
      const plain = lay(hole(20), meal(11), now);
      Object.assign(LATER, { on: true, code: [], heat: [], share: [] });
      const late = lay(hole(20), meal(11, { inks: codes }), now);
      LATER.on = false;
      assert.ok(same(plain, late, 'ink'), `at ${now} other dots`);
      for (let n = 0; n < late.n; n += 1) {
        let ink = late.ink[n];
        if (ink < LATER.done) { const k = ink - LATER.from; if (k >= 0) { open += 1; const c = codes.indexOf(LATER.code[k]); assert.ok(c >= 0, 'an open ink that is no ink of its galaxy'); ink = O.heatedLater(INKS[c], LATER, k); } else { assert.ok(codes.includes(ink), `ink ${ink} is none of its galaxy's`); ink = INKS[codes.indexOf(ink)]; } }
        assert.equal(ink >>> 0, plain.ink[n], `at ${now} dot ${n} has another ink`);
      }
    }
    assert.ok(open > 20, `only ${open} were open: nothing asked`);
    return `${open} open ones`;
  });
  claim('STEPS', 'no star jumps, comes or goes at once', () => {
    let [far, jolt, flash, n] = [0, 0, 0, 0];
    for (const [r, size, id] of [[20, 11, 41], [8, 3, 12], [30, 24, 77]]) {
      let was = null, last = new Map();
      for (let now = 90.9; now < 136; now += 1 / 30) {
        const d = lay(hole(r), meal(size, { id, dx: 3.1 * r, dy: -1.6 * r }), now), by = new Map(Array.from({ length: d.n }, (_, k) => [d.who[k], k])), went = new Map();
        if (was !== null && was.d.n > 0) {
          for (const [q, k] of by) { n += 1; const j = was.by.get(q), lit = j === undefined ? 0 : was.d.light[j]; flash = Math.max(flash, Math.abs(d.light[k] - lit)); if (j === undefined) continue; const step = [(d.x[k] - was.d.x[j]) / r, (d.y[k] - was.d.y[j]) / r], before = last.get(q); went.set(q, step); far = Math.max(far, Math.hypot(...step)); if (before !== undefined) jolt = Math.max(jolt, Math.hypot(step[0] - before[0], step[1] - before[1])); }
          for (const [q, j] of was.by) if (!by.has(q)) flash = Math.max(flash, was.d.light[j]);
        }
        was = { d, by };
        last = went;
      }
    }
    // (Behind the hole its bent light makes it quick, but evenly: a jump is a step unlike the one before it.)
    assert.ok(jolt < 0.15, `a star's step is another by ${jolt.toFixed(2)} discs from one picture to the next`);
    assert.ok(far < 0.6, `a star goes ${far.toFixed(2)} discs in a thirtieth of a second`);
    assert.ok(flash < 0.2, `a star's light goes by ${flash.toFixed(2)} at once`);
    return `${n} steps of stars, the longest ${far.toFixed(3)} of a disc, unlike the one before by ${jolt.toFixed(3)} at most, its light by ${flash.toFixed(3)} at most`;
  });
  claim('CLEAR', 'the ring of it keeps off the hole', () => {
    let least = 9;
    for (const [r, size] of [[20, 11], [20, 22], [9, 4]]) for (let now = 103; now < 130; now += 0.25) { const d = lay(hole(r), meal(size), now); for (let k = 0; k < d.n; k += 1) least = Math.min(least, Math.hypot((d.x[k] - 300) / r, (d.y[k] - 160) / r, d.z[k])); }
    assert.ok(least > 1.1, `a star is ${least.toFixed(2)} discs from the middle`);
    return `the nearest ${least.toFixed(2)} discs`;
  });
  claim('WIDTH', 'the larger it is, the wider its ring', () => {
    const wide = [0.06, 0.12, 0.22, 0.4].map((s) => { const at = []; for (let now = 106; now < 112; now += 0.5) { const d = lay(hole(40), meal(40 * s, { dx: 220, dy: -118 }), now); for (let k = 0; k < d.n; k += 1) at.push(Math.hypot((d.x[k] - 300) / 40, (d.y[k] - 160) / 40, d.z[k])); } const mid = at.reduce((a, v) => a + v, 0) / at.length; return Math.sqrt(at.reduce((a, v) => a + (v - mid) ** 2, 0) / at.length); });
    assert.ok(wide[1] > wide[0] && wide[2] > wide[1] && wide[3] > wide[0] * 1.7, `spread ${wide.map((v) => v.toFixed(2)).join(', ')}`);
    return `spread ${wide.map((v) => v.toFixed(2)).join(', ')} discs`;
  });
  claim('FADES', 'its light dies away', () => {
    const sum = []; for (let now = 100; now < 140; now += 1 / 30) { const d = lay(hole(20), meal(11), now); sum.push(d.light.reduce((a, v) => a + v, 0)); }
    const most = Math.max(...sum); let step = 0; for (let k = 1; k < sum.length; k += 1) step = Math.max(step, Math.abs(sum[k] - sum[k - 1]) / most);
    assert.equal(sum.at(-1), 0, 'some of it stays for good');
    assert.ok(step < 0.03, `${Math.round(step * 100)} in 100 of its light goes at once`);
    return `gone ${(sum.findLastIndex((v) => v > 0) / 30).toFixed(1)} s after it came, ${(step * 100).toFixed(1)} in 100 at a step at most`;
  });
  claim('SEAM', 'it comes as the web\'s own drawing goes', () => {
    const all = lay(hole(20), meal(11), 92).n; let was = new Set();
    for (let c = 0; c <= 1.0001; c += 0.05) { const now = new Set(lay(hole(20), meal(11, { comes: c }), 92).who); for (const q of was) assert.ok(now.has(q), 'one goes away again'); assert.ok(Math.abs(now.size / all - c) < 0.12, `${now.size} of ${all} at ${c.toFixed(2)}`); was = now; }
    return `${all} stars`;
  });
} else {
  const K = require('./whole-fall/kit.cjs');
  /** Every dot a ring has laid, told at its end: what is there without the body must be there with it. */
  const hook = (file, text) => {
    const at = path.basename(file);
    if (at === 'one-hole-map.ts') {
      const end = '  done();\n  asideDone();\n'; assert.equal(text.split(end).length, 2, 'the end of a ring has moved');
      text = text.replace(end, () => `${end}  (globalThis as { RINGS?: (d: typeof DOTS, from: number, r: number) => void }).RINGS?.(DOTS, before, hole.r);\n`);
      if (plant !== null && plant[2] === 'ADDS') text = text.replace(/(layWhole\(own, MEAL[^\n]*\n)/, '$1            continue;\n');
    }
    return edits(false)(file, text);
  };
  const open = (body, M, N = 456, more = null) => K.open(body, N, M, null, more === null ? hook : (file, text) => more(file, hook(file, text)));
  const holeAt = (p, m, nth, z) => { const { rails } = p.state.cosmos, by = [...rails.holeMass.keys()].sort((a, b) => rails.holeMass[b] - rails.holeMass[a]), k = by[nth]; return { x: rails.holeX[k], y: rails.holeY[k], z }; };
  const rings = (body, M, moments, z) => {
    const p = open(body, M - 0.2), out = []; let now = null;
    globalThis.RINGS = (d, from, r) => { if (now !== null) for (let k = from; k < d.n; k += 1) now.push(`${r.toFixed(6)} ${d.who[k]} ${d.x[k]} ${d.y[k]} ${d.z[k]} ${d.light[k]}`); };
    p.go(M - 0.1);
    for (const m of moments) { for (let s = 2; s >= 1; s -= 1) p.go(m - s / 600, z === null ? null : holeAt(p, m, 1, z)); now = []; p.go(m, z === null ? null : holeAt(p, m, 1, z)); out.push(now); now = null; }
    globalThis.RINGS = undefined;
    return out;
  };
  const left = (a, b) => { const has = new Map(); for (const v of b) has.set(v, (has.get(v) ?? 0) + 1); let gone = 0; for (const v of a) { const n = has.get(v) ?? 0; if (n === 0) gone += 1; else has.set(v, n - 1); } return gone; };
  claim('OFF', 'switched off the picture is as it was', () => {
    const a = K.without(456, 29.3), b = open(false, 29.3); let lit = 0;
    for (const m of [29.5, 29.9, 30.3, 30.7]) for (const z of [12, 30]) { const x = a.go(m, holeAt(a, m, 1, z)), y = b.go(m, holeAt(b, m, 1, z)); let n = 0; for (let k = 0; k < x.length; k += 1) { if (x[k] !== y[k]) n += 1; if (x[k] !== 0) lit += 1; } assert.equal(n, 0, `${n} cells are others at minute ${m}, zoom ${z}`); }
    return `8 pictures, ${lit} lit cells`;
  });
  claim('ADDS', 'the thread stays, more comes to it', () => {
    const at = [29.5, 29.9, 30.3], [a, b] = [rings(false, 29.3, at, 14), rings(true, 29.3, at, 14)], more = a.map((v, k) => { assert.ok(v.length > 200, `only ${v.length} dots asked`); const gone = left(v, b[k]); assert.equal(gone, 0, `${gone} of ${v.length} dots of the rings are gone with it on`); return b[k].length - v.length; });
    assert.ok(Math.max(...more) > 60, `it adds only ${more.join(', ')}`);
    return `${a.map((v) => v.length).join(', ')} dots, and ${more.join(', ')} more`;
  });
  claim('REAL', 'by its real size, wherever the eye is', () => {
    // (The eye's own doing, turned up: every galaxy hangs at half the depth, and is twice as large for it.)
    const told = (by) => { const out = []; globalThis.BODY = (i, whole, real) => out.push(`${i} ${whole.toFixed(6)} ${real.toFixed(6)}`); const p = open(true, 29.8, 456, (file, text) => { if (path.basename(file) !== 'one-hole-map.ts') return text; text = text.replace('        if (whole > 0) {', '        if (whole > 0) {\n          (globalThis as { BODY?: (i: number, whole: number, real: number) => void }).BODY?.(i, whole, real);'); text = text.replace('const [wide, deep] = [ask.size(i), ask.deep === undefined ? 1 : ask.deep(i)];', `const [wide, deep] = [ask.size(i) * ${by}, (ask.deep === undefined ? 1 : ask.deep(i)) * ${by}];`); return plant !== null ? text.replace('wide / deep / own.r', 'wide / own.r') : text; }); for (const m of [30, 30.2]) { p.go(m - 1 / 600, holeAt(p, m, 1, 12)); out.length = 0; p.go(m, holeAt(p, m, 1, 12)); } globalThis.BODY = undefined; return out; };
    const [one, two] = [told(1), told(2)];
    assert.ok(one.length > 10, `only ${one.length} fall with a body`);
    assert.deepEqual(two, one, `${two.length} fall with a body seen from nearer, ${one.length} from here`);
    return `${one.length} bodies`;
  });
  claim('FAR', 'on the whole map nothing', () => {
    const at = [31.5, 34], [a, b] = [rings(false, 31.3, at, null), rings(true, 31.3, at, null)];
    a.forEach((v, k) => { assert.ok(v.length > 200, `only ${v.length} dots asked`); assert.equal(b[k].length, v.length, `${b[k].length - v.length} more dots`); assert.equal(left(v, b[k]), 0, 'others'); });
    return `${a.map((v) => v.length).join(', ')} dots`;
  });
}
process.exit(red === 0 ? 0 : 1);
