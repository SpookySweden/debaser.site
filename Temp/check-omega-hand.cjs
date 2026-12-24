/*
 * A HAND ON A WORLD (app/lib/backdrops/starfieldplus/terrain/hand/, docs/lanes/hand-on-a-world/BRIEF.md), held. Its claims, each in a process of its own, side by side:
 *   totals   water, sand and rock exact over 900 steps with all eight hands, what went to the sleeping side counted, and no amount under nothing
 *   sleep    a land whose tiles sleep, and one kept awake by force, end alike to the last number (and tiles did sleep)
 *   river    a river nobody touched, beside awake tiles that may not wake it, is as deep after 3,000 steps; the untouched land under every law is still
 *   dam      a dam of rock across a river gathers a lake behind it
 *   edge     over a cube's edge, and round its corner, a poured lake lies level
 *   laws     sand rests at its slope, lava ends as rock, frost locks water and lets it go, a fire ends
 *   order    the same land whatever slot its tiles lie in
 *   border   silt goes over a tile's border grain for grain, whatever it is divided by
 *   crowd    a wide hand drawn a long way never fills the pool: past 256 tiles no new one wakes, and it goes on working
 *   away     the helper, its picture gone in the middle of a pour: what it tells when that is back is how the land was left; and with all still it has no timer
 *   none     no stroke: no cell differs with the hand's look laid on, on six kinds of world at three heights
 *   seen     a lake 60 places wide is seen from 1.05 radii where it was poured
 *   heights  a lake and a dam of his, from 1.16 radii down to the ground: there at every height below the first they are seen from, in their place, and first as a tint
 *   still    poured, then left: no more cells go to and fro in the still view than on the untouched ground; the work of a picture falls to nothing
 * --plants: every claim's planted fault, each of which must turn its claim red.
 * Run: node Temp/check-omega-hand.cjs        one: node Temp/check-omega-hand.cjs --one river [--plant dry-side]
 */
const { spawn } = require('node:child_process');
const os = require('node:os');
const { load, madeUp, worldOf, middle } = require('./hand/lib.cjs');
const args = process.argv.slice(2);
const value = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args[i + 1]; };

/** Faults: the claim each must break, and what is put in. */
const PLANTS = {
  'lost-grain': ['totals', ['hand/slides.ts', '    sand[b] += m;', '    sand[b] += m - 1;']],
  'lost-drop': ['totals', ['hand/water.ts', '          L.gone.water += f >> 6;', '']],
  'not-woken': ['sleep', ['hand/water.ts', 'if (stirs !== 0 && canMove(L, b)) {', 'if (stirs !== 0 && canMove(L, b) && (L.key[b] & 1) === 0) {']],
  'dry-side': ['river', ['hand/water.ts', '    WATER[to] = w;\n    FACE[to] = rimFace[from];', '    WATER[to] = state[mate[slot * 4 + (k >> 4)]] === AWAKE ? w : 0;\n    FACE[to] = rimFace[from] - (state[mate[slot * 4 + (k >> 4)]] === AWAKE ? 0 : w);'], ['hand/water.ts', '  const { ground, lava, ice, water, crest, face, rimIn, rimFace, rimWater, rimCrest } = L;', '  const { ground, lava, ice, water, crest, face, rimIn, rimFace, rimWater, rimCrest, state, mate } = L;']],
  'no-current': ['dam', ['hand/water.ts', 's < crest[j] + PRESSES) more = BRINGS;', 's < crest[j] + PRESSES) more = 0;']],
  'edge-wall': ['edge', ['hand/water.ts', '    WATER[to] = w;\n    FACE[to] = rimFace[from];', '    WATER[to] = colour[slot * 4 + (k >> 4)] > 1 ? 0 : w;\n    FACE[to] = colour[slot * 4 + (k >> 4)] > 1 ? 1e6 : rimFace[from];'], ['hand/water.ts', '  const { ground, lava, ice, water, crest, face, rimIn, rimFace, rimWater, rimCrest } = L;', '  const { ground, lava, ice, water, crest, face, rimIn, rimFace, rimWater, rimCrest, colour } = L;']],
  'other-sum': ['border', ['hand/water.ts', 'const s = Math.floor((ss * go) / w);', 'const s = Math.floor(ss * go * (1 / w));']],
  'no-limit': ['crowd', ['hand/hands.ts', '!L.slotOf.has(tile.key) && !hasRoom(L)', 'false']],
  'only-when-seen': ['away', ['hand/helper.ts', 'if (at === null || (!last && now() - seenAt < TELL_MS)) return;', 'if (at === null || !told || (!last && now() - seenAt < TELL_MS)) return;']],
  'one-unit': ['none'],
  'no-tree': ['seen'],
  'no-tint': ['heights', ['hand/tint.ts', 'export const TINT = 0.1249;', 'export const TINT = 9;']],
  'restless': ['still', ['hand/look.ts', '      rises[n] = r;', '      rises[n] = r + ((L.t >> 3) & 1 ? 90 : 0);']],
  'slack': ['laws', ['hand/slides.ts', 'export const SAND_DRY = 110;', 'export const SAND_DRY = 900;']],
  'first-comer': ['order', ['hand/slides.ts', 'turned || L.key[a] < L.key[b] ? aslant : -aslant', 'turned ? aslant : aslant']],
  'asks-its-neighbour': ['sleep', ['hand/slides.ts', 'if (moved[s] < L.t - 60) continue;', 'if (Math.max(moved[s], moved[L.mate[s * 4]], moved[L.mate[s * 4 + 1]]) < L.t - 60) continue;']],
  'no-corners': ['laws', ['hand/slides.ts', 'if ((turn & 1) === 1) slideCorners(', 'if (turn < 0) slideCorners(']],
  'open-ditch': ['laws', ['hand/slides.ts', '  settleDents(L);', '']],
  'by-slot': ['order', ['hand/hands.ts', 'chance(id, L.t, 51 + L.salt)', 'chance(slot, L.t, 51 + L.salt)']],
};

let bad = 0;
const is = (ok, words) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${words}`); if (!ok) bad += 1; };
const plant = value('--plant', '');
const H = args.includes('--one') ? load({ plants: plant === '' ? [] : PLANTS[plant].slice(1) }) : null;

/** A made-up country: hills, a river down the middle of it (toward -y), a sea at its foot, forest and sand. */
const country = () => madeUp(H, (X, Y) => {
  const x = X - 16384, y = Y - 16384;
  const hill = Math.round(900 + 700 * Math.sin(x / 37) * Math.cos(y / 41) + y * 5 + 120 * Math.sin(x / 7 + y / 9));
  const bed = Math.round(500 + y * 5);
  const off = Math.abs(x - Math.round(10 * Math.sin(y / 25)));
  if (y < -90) return { top: 0, water: 600, soil: 0, sand: 400, sea: 1, kind: 1, run: 0 };
  if (off < 4) return { top: Math.max(20, bed), water: 96, soil: 200, sand: 200, sea: 2, kind: 2, run: Math.max(20, bed) * 16 };
  const top = Math.max(30, Math.min(hill, bed + 20 + off * 45));
  return x > 60 ? { top, sand: 900, soil: 0, kind: 7, cold: 460 } : { top, green: 820, soil: 1500, kind: 9, run: top * 16 };
});
const flat = (at = 4096, more = {}) => madeUp(H, () => ({ top: at, green: 0, soil: 600, ...more }));
const make = (g) => H.land.makeLand(g, 77);
const run = (L, n) => { for (let k = 0; k < n; k += 1) H.step.step(L); };
/** All eight hands about the middle of a land, one after another. */
const mess = (L, steps, key = middle(H)) => { const spots = H.places.around(key, 5); for (let k = 0; k < steps; k += 1) { if (k % 40 < 25) { const c = (k / 40) | 0; H.hands.act(L, H.hands.HANDS[c % 8], spots[(c * 7) % spots.length].key, (c * 5) & 15, (c * 11) & 15, 6 + ((c * 5) % 14), c % 11 === 10); } H.step.step(L); } };
const each = (L, f) => { for (let s = 0; s < L.state.length; s += 1) if (L.state[s] !== 0) for (let y = 0; y < 16; y += 1) for (let x = 0; x < 16; x += 1) f(H.land.at(s, x, y), s, x, y); };
/** Every place within a square of tiles, X and Y from the middle one's first. */
const whole = (L, name, key, x, y) => { const s = L.slotOf.get(key); if (s !== undefined) return L[name][H.land.at(s, x, y)]; const back = H.land.slotFor(L, key); return L[name][H.land.at(back, x, y)]; };

const CLAIMS = {
  totals() {
    const L = make(country());
    mess(L, 900);
    const b = H.land.balance(L);
    is(b.water === 0 && b.sand === 0 && b.earth === 0, `nothing lost or made in 900 steps with all eight hands: water ${b.water}, sand ${b.sand}, rock ${b.earth} (${L.awake.length} tiles awake)`);
    let least = 0; each(L, (i) => { for (const n of ['soil', 'sand', 'glass', 'ice', 'lava', 'water', 'damp', 'siltS', 'siltE', 'green', 'fire']) if (L[n][i] < least) least = L[n][i]; });
    is(least === 0, `no amount under nothing (least ${least})`);
    const N = make(country()); N.near = { has: (k) => H.places.around(middle(H), 1).some((t) => t.key === k), add() {} };
    for (let k = 0; k < 500; k += 1) { if (k < 200) H.hands.act(N, 'rain', middle(H), 8, 8, 12, false); H.step.step(N); }
    const c = H.land.balance(N);
    is(c.water === 0 && c.sand === 0 && c.earth === 0 && N.gone.water !== 0, `nor with only five tiles that may wake: ${N.gone.water} of water went over to the sleeping side, ${c.water} missing`);
  },
  sleep() {
    const all = H.places.around(middle(H), 8).map((t) => t.key), may = { has: (k) => all.includes(k), add() {} };
    const [a, b] = [make(country()), make(country())];
    for (const L of [a, b]) L.near = may;
    b.sleepless = true; for (const key of all) H.land.wake(b, H.land.slotFor(b, key));
    for (const L of [a, b]) { mess(L, 280); run(L, 6000); }
    is(H.land.fingerprint(a) === H.land.fingerprint(b) && a.left.size > 0 && b.awake.length === all.length, `asleep till woken, and asleep again, or all kept awake by force, the same land after 6,280 steps: ${H.land.fingerprint(a)} and ${H.land.fingerprint(b)} (${a.awake.length} tiles awake at the end and ${a.left.size} left to sleep, against ${b.awake.length} awake)`);
    // A bank raised along the border of a tile that sleeps.
    const bank = [170, 180, 205].map((high) => [false, true].map((force) => {
      const L = make(flat(4096, { soil: 1500 })), key = middle(H), next = H.places.keyOf(0, 1025, 1024); for (const t of H.places.around(key, 2)) L.near.add(t.key); if (force) L.sleepless = true; H.land.wake(L, H.land.slotFor(L, key)); if (force) H.land.wake(L, H.land.slotFor(L, next));
      const s = L.slotOf.get(key); for (let y = 0; y < 16; y += 1) { const i = H.land.at(s, 15, y); L.ground[i] += high; L.soil[i] += high; } L.moved[s] = 0; L.dug[s] = 0; run(L, 1500); return H.land.fingerprint(L);
    })); is(bank.every(([x, y]) => x === y), `and a bank beside a sleeping tile is the same bank beside one awake: ${bank.map((v) => v.join(' and ')).join(', ')}`);
  },
  river() {
    const L = make(country());
    const key = middle(H);
    L.near = { has: (k) => k === key, add() {} };
    H.land.wake(L, H.land.slotFor(L, key));
    L.sleepless = true;
    const s = L.slotOf.get(key);
    // (Stirred by a hand that gives nothing, or no law would look at it.)
    const was = []; each(L, (i, slot) => { if (slot === s) was.push(L.water[i]); });
    for (let k = 0; k < 3000; k += 1) { L.moved[s] = L.t; L.dug[s] = L.t; H.step.step(L); }
    let most = 0, wet = 0, n = 0; each(L, (i, slot) => { if (slot === s) { most = Math.max(most, Math.abs(L.water[i] - was[n])); wet += was[n] > 0 ? 1 : 0; n += 1; } });
    let over = 0; for (let k = 0; k < 64; k += 1) over = Math.max(over, Math.abs(L.rimOut[s * 64 + k]) >> 6);
    is(wet > 50 && most === 0 && over === 0, `a river nobody touched, beside tiles that sleep, is as deep after 3,000 steps: ${wet} places, the most any changed ${most}, and ${over} runs over to them that did not before`);
    const A = make(country()); for (const t of H.places.around(key, 5)) { A.near.add(t.key); H.land.wake(A, H.land.slotFor(A, t.key)); }
    const print = H.land.fingerprint(A); A.sleepless = true;
    for (let k = 0; k < 400; k += 1) { for (const slot of A.awake) { A.moved[slot] = A.t; A.dug[slot] = A.t; } H.step.step(A); }
    is(print === H.land.fingerprint(A) && A.left.size === 0, `the whole country, 61 tiles awake and nothing poured, is the same land after 400 steps: ${print}`);
  },
  dam() {
    const L = make(country()); const key = middle(H);
    for (let k = 0; k < 150; k += 1) { for (const x of [0, 6, 12]) H.hands.act(L, 'raise', key, x, 2, 6, false); H.hands.act(L, 'raise', H.places.keyOf(0, 1023, 1024), 10, 2, 6, false); H.step.step(L); }
    const deep = () => { let n = 0, most = 0; each(L, (i, s, x, y) => { if (L.water0[i] === 0 && L.water[i] > 40) n += 1; if (L.sea0[i] !== 1) most = Math.max(most, L.water[i]); }); return [n, most]; };
    const [n0] = deep(); run(L, 1800); const [n1, most] = deep();
    is(n1 > n0 + 250 && most > 300, `a dam across a river gathers a lake behind it: ${n1} places under new water, ${most} at the deepest (${n0} as it was built)`);
    const b = H.land.balance(L); is(b.water === 0, `and the book knows where its water came from (${b.water})`);
  },
  edge() {
    for (const [name, key, cx, cy] of [['over a cube edge', H.places.keyOf(0, 2047, 900), 14, 8], ['over the opposite one', H.places.keyOf(3, 700, 0), 8, 1], ['round a cube corner', H.places.keyOf(4, 2047, 2047), 13, 13]]) {
      // A bowl of rock: the ground rises with how far a place is from the middle, whichever face it is on.
      const mid = new Float64Array(3), P = new Float64Array(3); const T = H.of(require('node:path').join(__dirname, '..', 'app/lib/backdrops/starfieldplus/terrain/tiles.ts'));
      const at = (k, x, y, out) => T.facePoint(H.places.faceIn(k), -1 + ((H.places.iIn(k) * 16 + x + 0.5) * 2) / 32768, -1 + ((H.places.jIn(k) * 16 + y + 0.5) * 2) / 32768, out);
      at(key, cx, cy, mid);
      const g = madeUp(H, (X, Y, k) => { at(k, X & 15, Y & 15, P); const d = Math.hypot(P[0] - mid[0], P[1] - mid[1], P[2] - mid[2]) * 16384; return { top: 3000 + Math.round(Math.min(40, d) ** 2 * 1.2), soil: 0, cold: 288 }; });
      const L = make(g); L.sleepless = true;
      for (let k = 0; k < 300; k += 1) { H.hands.act(L, 'rain', key, cx, cy, 14, false); H.step.step(L); }
      run(L, 9000);
      const faces = new Set(); let low = Infinity, high = -Infinity, n = 0;
      each(L, (i, s) => { if (L.water[i] > 30) { const f = L.ground[i] + L.water[i]; low = Math.min(low, f); high = Math.max(high, f); n += 1; faces.add(H.places.faceIn(L.key[s])); } });
      is(high - low <= 20 && n > 200 && faces.size > 1, `${name} a poured lake lies level: ${n} places on ${faces.size} faces, ${high - low} between its highest and lowest`);
      const b = H.land.balance(L); if (b.water !== 0) is(false, `water lost there: ${b.water}`);
    }
  },
  laws() {
    const key = middle(H);
    { const L = make(flat()); for (let k = 0; k < 250; k += 1) { H.hands.act(L, 'sand', key, 8, 8, 8, false); H.step.step(L); } run(L, 3000); let most = 0; each(L, (i, s, x) => { if (x < 15) most = Math.max(most, Math.abs(L.ground[i] - L.ground[i + 1])); }); is(most <= 118 && most > 80, `a sand heap rests at its own slope: the steepest step ${most} (110 allowed)`); const far = (dx, dy) => { let n = 0; for (; n < 60; n += 1) { const X = 1024 * 16 + 8 + dx * n, Y = 1024 * 16 + 8 + dy * n, s = L.slotOf.get(H.places.keyOf(0, X >> 4, Y >> 4)); if (s === undefined || L.sand[H.land.at(s, X & 15, Y & 15)] < 20) break; } return n * Math.hypot(dx, dy); }; const [row, slant] = [(far(1, 0) + far(-1, 0) + far(0, 1) + far(0, -1)) / 4, (far(1, 1) + far(-1, 1) + far(1, -1) + far(-1, -1)) / 4]; is(slant / row > 0.86 && slant / row < 1.16, `and is round: it reaches ${(slant / row).toFixed(2)} as far across the corners as along a row (${row.toFixed(0)} places)`); }
    { const dig = (w) => { const L = make(flat(4096, { soil: 1500 })); for (const t of H.places.around(key, 3)) { L.near.add(t.key); H.land.wake(L, H.land.slotFor(L, t.key)); } each(L, (i, s, x, y) => { const X = H.places.iIn(L.key[s]) * 16 + x - 16384, Y = H.places.jIn(L.key[s]) * 16 + y - 16384; if (Y >= -16 && Y < 24 && X >= 8 && X < 8 + w) { L.ground[i] -= 150; L.soil[i] -= 150; L.born.earth -= 150; } L.dug[s] = 0; L.moved[s] = 0; }); run(L, 4000); const at = L.slotOf.get(key) ?? H.land.slotFor(L, key); return [4096 - L.ground[H.land.at(at, w === 1 ? 8 : 15, 4)], H.land.balance(L).earth]; }; const [ditch, a] = dig(1), [hollow, b] = dig(15); is(ditch < 100 && hollow > 140 && a === 0 && b === 0, `a dry ditch 150 deep and one wide closes to ${ditch}, a hollow fifteen wide stays ${hollow}`); }
    { const L = make(flat()); for (let k = 0; k < 120; k += 1) { H.hands.act(L, 'lava', key, 8, 8, 8, false); H.step.step(L); } run(L, 5000); let hot = 0, rose = 0; each(L, (i) => { hot += L.lava[i]; rose = Math.max(rose, L.ground[i] - 4096); }); is(hot === 0 && rose > 200, `lava ends as rock: ${hot} still runs, ${rose} high`); }
    { const L = make(flat(4096, { soil: 0 })); const ice = () => { let n = 0; each(L, (i) => { n += L.ice[i]; }); return n >> 10; }; for (let k = 0; k < 120; k += 1) { H.hands.act(L, 'rain', key, 8, 8, 12, false); H.step.step(L); } for (let k = 0; k < 200; k += 1) { H.hands.act(L, 'frost', key, 8, 8, 30, false); H.step.step(L); } const cold = ice(); run(L, 5000); is(cold > 50 && ice() < cold / 4, `frost locks water (${cold}) and lets it go (${ice()})`); }
    { const L = make(flat(4096, { green: 820, soil: 1500 })); for (let k = 0; k < 40; k += 1) { H.hands.act(L, 'fire', key, 8, 8, 5, false); H.step.step(L); } run(L, 2600); let ash = 0, fire = 0, grown = 0; each(L, (i) => { ash += L.green[i] < 700 ? 1 : 0; fire += L.fire[i]; }); const burnt = ash; run(L, 9000); each(L, (i) => { grown += L.green[i] < 700 ? 1 : 0; }); is(burnt > 800 && burnt < 20000 && fire === 0 && grown === 0 && L.awake.length === 0, `a fire burns ${burnt} places, ends by itself, and the forest is back; all of it sleeps (${L.awake.length} awake)`); }
  },
  order() {
    const a = make(country()), b = make(country());
    // (The second one's slots taken from the other end, and another tile looked at first.)
    for (const t of [...H.places.around(middle(H), 3)].reverse()) { b.near.add(t.key); H.land.wake(b, H.land.slotFor(b, t.key)); }
    mess(a, 700); mess(b, 700);
    is(H.land.fingerprint(a) === H.land.fingerprint(b), `the same land whichever tiles woke first and wherever they lie: ${H.land.fingerprint(a)} and ${H.land.fingerprint(b)} on ${process.platform}`);
    // A heap at a border, its two tiles woken either way round.
    const heap = [0, 1, 2].map((n) => [false, true].map((turn) => {
      const L = make(flat(4096, { soil: 0 })), key = [middle(H), H.places.keyOf(0, 1023, 1024), H.places.keyOf(0, 2047, 900)][n]; H.places.beside(key, 0); const pair = [key, H.places.BESIDE[0]]; for (const t of H.places.around(key, 3)) L.near.add(t.key); L.sleepless = true; for (const k of turn ? [...pair].reverse() : pair) H.land.wake(L, H.land.slotFor(L, k));
      const s = L.slotOf.get(key), i = H.land.at(s, 15, 8); L.ground[i] += 900; L.sand[i] += 900; L.moved[s] = 0; L.dug[s] = 0; run(L, 900); return H.land.fingerprint(L);
    })); is(heap.every(([x, y]) => x === y), `and a heap on a border, whichever side woke first: ${heap.map((v) => v.join(' and ')).join(', ')}`);
  },
  border() {
    const key = middle(H), beside = H.places.keyOf(0, 1025, 1024); let worst = 0, over = 0;
    for (let w = 22; w < 130; w += 1) for (const silt of [5, 7]) {
      const L = make(flat(4096, { soil: 0 })); for (const k of [key, beside]) { L.near.add(k); H.land.wake(L, H.land.slotFor(L, k)); }
      const s = L.slotOf.get(key); for (let y = 0; y < 16; y += 1) { const i = H.land.at(s, 15, y); L.water[i] = w; L.siltS[i] = silt; L.siltE[i] = silt + 1; L.fx[i] = (y + 1) << 6; } L.wet[s] = 1; L.silty[s] = 1; L.moved[s] = 0;
      const a = H.land.balance(L); L.t = 2; H.step.step(L); const b = H.land.balance(L); for (const n of ['water', 'sand', 'earth']) worst = Math.max(worst, Math.abs(b[n] - a[n]));
      const t = L.slotOf.get(beside); for (let y = 0; y < 16; y += 1) for (let x = 0; x < 16; x += 1) over += L.sand[H.land.at(t, x, y)] + L.siltS[H.land.at(t, x, y)];
    }
    is(worst === 0 && over > 0, `silt over a border, 216 cases: ${over} grains went over, ${worst} lost or made in the worst`);
  },
  crowd() {
    const L = make(flat()); const X = 1024 * 16, Y = 1024 * 16; let least = 640, most = 0, said = '';
    try { for (let k = 0; k < 900; k += 1) { const x = X + k * 3; H.hands.act(L, 'raise', H.places.keyOf(0, x >> 4, Y >> 4), x & 15, Y & 15, 40, false); H.step.step(L); least = Math.min(least, L.free); most = Math.max(most, L.awake.length); } } catch (e) { said = e.message; }
    const b = H.land.balance(L);
    is(said === '' && most === 256 && L.refused > 0 && b.earth === 0, `a wide hand drawn 2,700 places: ${most} tiles awake at the most, ${least} of 640 places in the pool left at the least, ${L.refused} turned away, ${b.earth} rock missing${said === '' ? '' : ` (${said})`}`);
  },
  away() {
    const M = H.of(require('node:path').join(__dirname, '..', 'app/lib/backdrops/starfieldplus/terrain/hand/helper.ts')); const P = H.of(require('node:path').join(__dirname, '..', 'app/lib/backdrops/starfieldplus/terrain/rivers.ts'));
    const w = worldOf(H, 'desert', 0), net = { ...P.makeRivers(w) }; P.bakeRiversSome(net, Infinity); delete net.world; delete net.noise;
    const play = (there) => {
      let clock = 0, due = []; const got = new Map(); let answers = 0; const tell = M.makeHand((m) => { m.keys.forEach((k, n) => got.set(k, [...m.rise.slice(n * 256, n * 256 + 256), ...m.kind.slice(n * 256, n * 256 + 256)])); answers += 1; if (there(clock)) due.push({ at: clock + 5, f: () => tell({ type: 'seen' }) }); }, () => clock, (f, ms) => due.push({ at: clock + ms, f }));
      const until = (t) => { while (due.length > 0) { due.sort((a, b) => a.at - b.at); if (due[0].at > t) break; const d = due.shift(); clock = Math.max(clock, d.at); d.f(); } clock = t; };
      tell({ type: 'world', world: w, net }); until(50); const key = H.places.keyOf(2, 900, 900);
      tell({ type: 'hold', hand: { what: 'rain', key, x: 8, y: 8, width: 12, take: false } }); until(2500); tell({ type: 'hold', hand: null }); until(120000); tell({ type: 'seen' }); until(121000); return { got, timers: due.length, answers };
    };
    const a = play(() => true), b = play((t) => t < 1200); let wrong = 0; for (const [k, v] of a.got) if (JSON.stringify(b.got.get(k)) !== JSON.stringify(v)) wrong += 1;
    is(wrong === 0 && a.got.size > 5 && b.answers < a.answers, `the picture gone from 1.2 s on, and back when all had settled: ${wrong} of ${a.got.size} tiles are told another way than to a picture that never went`);
    is(a.timers === 0 && b.timers === 0, `and with all still the helper has no timer (${a.timers} and ${b.timers})`);
  },
  none() { CLAIMS.untouched([['temperate', 10], ['ocean', 0], ['desert', 0]]); },
  noneMore() { CLAIMS.untouched([['ice', 0], ['volcanic', 0], ['airless', 0]]); },
  untouched(worlds) {
    // The ground as `main` draws it (no hand's files loaded at all) beside the same with a helper awake over it and nothing poured: every tile looked at and laid.
    const { open, bench } = require('./hand/scene.cjs');
    const plants = plant === 'one-unit' ? [['hand/look.ts', '+ deep - top0[i];', '+ deep - top0[i] + 1;']] : [];
    let differ = 0, tiles = 0, pictures = 0; const seen = [];
    for (const [kind, nth] of worlds) {
      const pair = [open({ kind, nth, W: 192, H: 108, plants }), open({ kind, nth, W: 192, H: 108, plants })];
      const { g, t } = bench.placeOf(pair[0].L, pair[0].w);
      const shots = pair.map((S, n) => {
        S.sun = g; const out = [];
        S.look(g, t, 1.01); S.whole(); if (n === 1) { S.H.places.placeAt(...g); const key = S.H.places.AT[0]; for (const near of S.H.places.around(key, 3)) { S.land.near.add(near.key); S.H.land.wake(S.land, S.H.land.slotFor(S.land, near.key)); } S.run(12, () => { for (const s of S.land.awake) { S.land.moved[s] = S.land.t; S.land.dug[s] = S.land.t; } }); }
        for (const away of [1.0045, 1.05, 1.6]) { S.clock = 2000; S.look(g, t, away); S.whole(); out.push(S.px.slice()); }
        return out;
      });
      shots[0].forEach((px, a) => { pictures += 1; px.forEach((c, i) => { if (c !== shots[1][a][i]) differ += 1; }); });
      tiles += pair[1].land.awake.length; seen.push(kind);
    }
    is(differ === 0 && tiles > 50, `no stroke: ${differ} cells differ in ${pictures} pictures of ${seen.join(', ')}, at three heights, over ${tiles} tiles awake`);
  },
  seen() {
    const { open, overCell } = require('./hand/scene.cjs');
    const S = open({ nth: 10, W: 384, H: 216, plants: plant === 'no-tree' ? [['hand/shown.ts', 'if (level === 0) break;', 'if (level <= 11) break;']] : [] });
    S.air = 1000; overCell(S, 5212, 1.05); S.whole(); const before = S.px.slice(); const q = S.under(210, 125);
    // (What moves by itself, the sun on the sea, is no lake.)
    S.clock += 1; S.whole(); const own = S.px.map((c, i) => (c !== before[i] ? 1 : 0));
    // (A lake sixty places wide: poured into a bowl dug for it.)
    S.run(70, () => S.hand('lower', q, 34)); S.run(240, () => S.hand('rain', q, 28)); S.run(900);
    let wide = 0; const own3 = [0, 0, 0], P3 = new Float64Array(3); for (const [key, l] of S.eye.last) l.kind.forEach((k, i) => { if (k !== 3) return; wide += 1; S.L.TL.facePoint(S.H.places.faceIn(key), -1 + ((S.H.places.iIn(key) * 16 + (i & 15) + 0.5) * 2) / 32768, -1 + ((S.H.places.jIn(key) * 16 + (i >> 4) + 0.5) * 2) / 32768, P3); own3.forEach((v, c) => { own3[c] = v + P3[c]; }); }); const lake = own3.map((v) => v / Math.hypot(...own3));
    S.clock += 1; S.whole(); const xs = [], ys = []; S.px.forEach((c, i) => { if (c !== before[i] && own[i] === 0) { xs.push(i % 384); ys.push(Math.floor(i / 384)); } }); const cells = xs.length, mid = (v) => v.sort((a, b) => a - b)[v.length >> 1];
    const at = cells === 0 ? null : S.under(mid(xs), mid(ys)); const off = at === null ? 99 : Math.hypot(...at.at.map((v, i) => v - lake[i])) / 6.1e-5;
    let far = 0; for (const n of S.shown.levels[8].values()) n.kind.forEach((k, i) => { if (k === 3 && n.share[i] >= 0.5) far += 1; });
    is(wide > 2000 && cells >= 8 && off < 40 && far > 20, `a lake of ${wide} places is seen from 1.05 radii: ${cells} cells differ there, ${off.toFixed(0)} places from the lake's own middle (a cell is 4); ${far} of the far picture's own places are water`);
  },
  heights() {
    const { heights, lake, dam } = require('./hand/heights.cjs');
    for (const [name, make, large] of [['a lake', lake, 3.9], ['a dam', dam, 2.9]]) {
      const rows = heights({ make, plants: plant === 'no-tint' ? [PLANTS['no-tint'][1]] : [] }), first = rows.findIndex((r) => r.cells > 5), seen = rows.slice(Math.max(0, first)), low = rows[rows.length - 1];
      const gone = seen.filter((r) => r.cells <= 5).length, off = Math.max(...seen.map((r) => r.off / (30 + 8 * r.cell)));
      // It comes in faint, and from where a cell is `large` places. (A dam is seen by its shading too, which comes in whole tones: not asked of it.)
      const faint = seen[0].sum / low.sum;
      is(first >= 0 && gone === 0 && off < 1 && (make === dam || faint < 0.62) && seen[0].cell > large, `${name} of his, at 14 heights from 1.16 radii: first seen at ${seen[0].away.toFixed(3)} (a cell is ${seen[0].cell.toFixed(1)} places)${make === dam ? '' : ` as a tint, ${faint.toFixed(2)} of its full strength`}; from there down gone at ${gone} heights, never more than ${(Math.max(...seen.map((r) => r.off / r.cell))).toFixed(0)} cells from its place`);
    }
  },
  still() {
    const { open, overCell } = require('./hand/scene.cjs');
    const run = (pour) => {
      const S = open({ nth: 10, W: 240, H: 135, plants: plant === 'restless' ? [PLANTS.restless[1]] : [] }); S.air = 1000; overCell(S, 5212, 1.0045); S.whole();
      if (pour) { const a = S.under(75, 85), b = S.under(40, 110); S.run(200, () => S.hand('rain', a, 14)); S.run(90, () => S.hand('lava', b, 6)); S.run(900); }
      S.whole(); let was = S.px.slice(), before = null, fro = 0, work = 0;
      for (let k = 0; k < 100; k += 1) { if (pour) S.run(9); S.clock += 1 / 10; const done = S.shown.dirty.size; S.draw(); work += done; const now = S.px.slice(); if (before !== null) for (let i = 0; i < now.length; i += 1) if (now[i] === before[i] && now[i] !== was[i]) fro += 1; before = was; was = now; }
      // Then till all of it sleeps: the work of a picture is counted, and is nothing.
      let rest = 0; if (pour) { for (let k = 0; k < 25 && S.land.awake.length > 0; k += 1) S.run(900); S.tell(); S.draw(); S.draw(); const told = S.shown.told; for (let k = 0; k < 30; k += 1) { S.run(3); S.draw(); rest += S.shown.dirty.size; } rest += S.shown.told - told; }
      return { fro: (fro / 100 / (240 * 135)) * 100, work, rest, awake: S.land.awake.length };
    };
    const [a, b] = [run(false), run(true)];
    is(b.fro <= a.fro + 0.02, `poured and left alone, ${b.fro.toFixed(3)} cells in a hundred go to and fro a picture, and ${a.fro.toFixed(3)} on the untouched ground`);
    is(b.rest === 0 && b.awake === 0, `the work of a picture falls to nothing when all sleeps: ${b.rest} tiles made or told in 30 pictures, ${b.awake} awake`);
  },
};
module.exports = { CLAIMS, PLANTS };
/** The longest are begun first. */
const LONG = ['seen', 'away', 'still', 'heights', 'noneMore', 'none'];

if (args.includes('--one')) {
  CLAIMS[value('--one')]();
  process.exitCode = bad ? 1 : 0;
} else {
  const jobs = args.includes('--plants') ? Object.entries(PLANTS).map(([p, [c]]) => [c, p]) : Object.keys(CLAIMS).filter((c) => c !== 'untouched').sort((a, b) => (LONG.indexOf(b) - LONG.indexOf(a))).map((c) => [c, '']);
  let red = 0;
  const go = ([c, p]) => new Promise((done) => {
    const from = Date.now(); let out = '';
    const child = spawn(process.execPath, [__filename, '--one', c, ...(p ? ['--plant', p] : [])]);
    child.stdout.on('data', (d) => (out += d)); child.stderr.on('data', (d) => (out += d));
    child.on('close', (code) => {
      const right = p ? code !== 0 && /FAIL/.test(out) : code === 0;
      if (!right) red += 1;
      console.log(`${right ? 'OK ' : 'RED'} ${c}${p ? ` with "${p}" planted: ${code === 0 ? 'NOT CAUGHT' : 'caught'}` : ''} (${((Date.now() - from) / 1000).toFixed(0)} s)\n${(p ? out.split('\n').filter((l) => /FAIL|Error/.test(l)).slice(0, 2).join('\n') : out.trimEnd()).replace(/^/gm, '    ')}`);
      done();
    });
  });
  const left = [...jobs];
  Promise.all(Array.from({ length: Math.min(4, os.cpus().length) }, async () => { while (left.length > 0) await go(left.shift()); })).then(() => { console.log(red === 0 ? 'A HAND ON A WORLD: all as claimed' : `${red} not as claimed`); process.exitCode = red === 0 ? 0 : 1; });
}
