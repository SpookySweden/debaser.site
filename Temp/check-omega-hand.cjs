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
 *   stroke   a stroke is whole numbers, about a hundred bytes, and nothing else is read as one; its layout is the galaxy's own
 *   same     two windows shaping one place at once, their news 50, 300 and 1,500 ms late, and a third that comes later and has it all from the store in another order: one land
 *   drift    a window whose timers come late (a tab behind others), rain, a rest, a long pause, rain again: the land worked out from the list alone
 *   piece    a first sight that takes long to lay down is never told half done
 *   alone    somebody alone: what he saw while he poured and what is worked out afterwards are the same, but for a few places
 *   arrive   rain, a pause, then a dam: no lake behind it, neither at first sight nor afterwards
 *   again    closed and opened again: the land is there at the first word, lake and all
 *   well     a hand that never rests stops where the well is empty
 *   back     TAKE BACK ALL: the untouched ground, cell for cell, in both windows, and nothing kept
 *   stands   he stands still while land two sheets higher is worked out: nothing leaps, nothing near him moves; and what he walks towards rises slowly
 *   answers  what a fire is told by a cell, and since when; taken back, what stood before stays written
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
  'any-word': ['stroke', ['hand/stroke.ts', 'if (!raw.every((v: unknown) => Number.isSafeInteger(v))) return null;', '']],
  'as-they-come': ['same', ['hand/past.ts', '  while (n > 0 && before(k, T.list[n - 1]) < 0) n -= 1;', '  if (n > 0 && k.at < T.list[n - 1].at) k = { ...k, at: T.list[n - 1].at };']],
  'steps-on': ['drift', ['hand/helper.ts', 'if (hand === null && h.others.length === 0 && still(r)) break;', '']],
  'half-done': ['piece', ['hand/helper.ts', 'at === null || at.first !== null ||', 'at === null ||'], ['hand/helper.ts', 'if (h.first === null) see();', 'see();']],
  'no-waits': ['alone', ['hand/past.ts', '    if (still(r)) {', '    if (r.down.length === 0 && r.next > 0 && r.next < list.length) r.at = list[r.next].at;\n    if (still(r)) {']],
  'amounts': ['arrive', ['hand/helper.ts', "new Set<Hand>(['raise',", "new Set<Hand>(['rain', 'raise',"]],
  'forgets': ['again', ['hand/past.ts', 'if (kept === null || ', 'if (kept !== null || ']],
  'no-floor': ['well', ['hand/helper.ts', 'if (left < 0 || (making === null && left < STEPS_A_SECOND / 3)) return finish();', '']],
  'one-tile-kept': ['back', ['hand/shown.ts', '    else S.news.delete(key);', '    else if (S.news.size !== 1) S.news.delete(key);']],
  'all-at-once': ['stands', ['hand/shown.ts', '      if (inSight(key, where)) {\n        const lag', '      if (key < 0) {\n        const lag']],
  'no-scars': ['answers', ['hand/helper.ts', '    h.answers.since = step();', '']],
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
      let clock = 0, due = []; const got = new Map(); let answers = 0; const tell = M.makeHand((m) => { if (m.type !== 'looks') return; m.keys.forEach((k, n) => got.set(k, [...m.rise.slice(n * 256, n * 256 + 256), ...m.kind.slice(n * 256, n * 256 + 256)])); answers += 1; if (there(clock)) due.push({ at: clock + 5, f: () => tell({ type: 'seen' }) }); }, { now: () => clock, wait: (f, ms) => void due.push({ at: clock + ms, f }), shared: () => 1.8e12 + clock });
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
  stroke() {
    const { packStroke, readStroke, beginStroke, growStroke, endStroke, LAYOUT, LONGEST, POINTS } = H.stroke; const path = require('node:path');
    const m = beginStroke(4294967295, 2147483646, 161829002476, 5, 7, 1, 40, 30000, 30000); for (let k = 0; k < LONGEST; k += 1) growStroke(m, 30000 + k * 5, 30000 - k * 5);
    const raw = packStroke(endStroke(m)), back = readStroke(JSON.parse(JSON.stringify(raw)));
    // (Packed as they need: 4 bytes for whose and which, 6 for when, 2 a place, a byte for each small one, a byte or two a step.)
    const bytes = 1 + 4 + 4 + 6 + 1 + 1 + 1 + 1 + 2 + 2 + 2 + 1 + (POINTS - 1) * 2 * 2;
    is(back !== null && JSON.stringify(packStroke(back)) === JSON.stringify(raw) && raw.length === 12 + (POINTS - 1) * 2 && JSON.stringify(raw).length < 230, `the longest stroke is ${raw.length} whole numbers, ${JSON.stringify(raw).length} characters as text, ${bytes} bytes packed; read back the same`);
    const wrong = [null, 'rain', {}, [], raw.slice(0, 11), [...raw.slice(0, 1), 'HELLO', ...raw.slice(2)], raw.map((v, k) => (k === 12 ? 'A' : v)), raw.map((v, k) => (k === 3 ? 1.5 : v)), raw.map((v, k) => (k === 4 ? 6 : v)), raw.map((v, k) => (k === 7 ? 400 : v)), raw.map((v, k) => (k === 0 ? LAYOUT + 1 : v)), raw.map((v, k) => (k === 9 ? 32767 : v)), [...raw, 1, 1]];
    const through = wrong.filter((v) => { try { return readStroke(v) !== null; } catch { return true; } }).length;
    is(through === 0, `${wrong.length} things that are no stroke (letters in it, halves, a face too many, too wide, another layout, off the face): ${through} read as one`);
    is(LAYOUT === H.of(path.join(__dirname, '..', 'app/lib/backdrops/cyclical/layout.ts')).LAYOUT_VERSION, `and its layout is the galaxy's own (${LAYOUT})`);
  },
  same() { return CLAIMS.oneLand([[50, 50], [1500, 1500]], true); },
  sameMore() { return CLAIMS.oneLand([[300, 300], [50, 1500]], false); },
  async oneLand(lates, list) {
    const { sea } = require('./hand/windows.cjs'); const w = worldOf(H, 'temperate', 10); const P = H.of(require('node:path').join(__dirname, '..', 'app/lib/backdrops/starfieldplus/terrain/rivers.ts')), net = P.makeRivers(w); P.bakeRiversSome(net, Infinity); let spot = null;
    for (const [a, b] of lates) {
      const S = sea(H, { w, net, late: (from) => (from === 0 ? a : b) }), A = S.open(1), B = S.open(2); await S.for(300); const [f, x, y] = spot ??= S.dry(true);
      // (Both at once, over each other: rain against rock, lava into it, a ditch, fire.)
      const his = async () => { await A.pour('rain', f, x, y, 4200, { dx: 30 }); await S.for(400); await A.pour('sand', f, x + 30, y, 2000, { dy: -20 }); await A.pour('lower', f, x - 10, y + 20, 2500, { dx: 40, width: 6 }); };
      const hers = async () => { await S.for(700); await B.pour('raise', f, x + 20, y + 12, 3100, { dy: 40 }); await B.pour('lava', f, x + 10, y + 5, 1500); await S.for(900); await B.pour('fire', f, x - 20, y - 10, 700); };
      // (One clock for both: their hands are told by turns.)
      let done = 0; const both = [his(), hers()].map((p) => p.then(() => { done += 1; })); while (done < 2) await S.for(8); await Promise.all(both);
      const mid = [A.print(), B.print()]; await S.for(26000); const level = await S.level(A, B), now = [A.print(), B.print()], stirs = A.land().awake.length;
      // A third comes later: no land kept, and the list in another order.
      const raw = S.all.kept.get(w.key); raw.sort((p, q) => q[7] - p[7] || q[3] - p[3]); const store = { ...S.all.open(3), landOf: async () => null }; const C = S.open(3, store); await S.for(200000);
      const end = [A.print(), B.print(), C.print()]; const l = H.land.balance(C.land());
      is(level && stirs > 0 && now[0] === now[1] && new Set(end).size === 1 && C.land().awake.length === 0 && raw.length >= 8 && l.water === 0 && l.sand === 0 && l.earth === 0, `news ${a} and ${b} ms late, ${raw.length} strokes: ${now[0]} and ${now[1]} with ${stirs} tiles awake (${mid[0] === mid[1] ? 'the same' : 'not the same'} as they poured), ${end.join(', ')} at rest`);
    }
    if (!list) return;
    // One list on a made-up country, the same on every machine.
    const T = H.past.makeTruth(country(), 77), pack = (n, at, hand, wide, x, y, dx, dy) => H.stroke.readStroke([H.stroke.LAYOUT, 1, n, at, 0, hand, 0, wide, 200, x, y, 0, ...Array.from({ length: 24 }, (_, k) => [dx, dy][k & 1])]);
    [[1, 1000, 0, 12, 16390, 16400, 3, 1], [2, 1100, 2, 7, 16380, 16380, 4, 0], [3, 2500, 4, 9, 16400, 16420, 0, 2], [4, 2600, 1, 10, 16370, 16410, 1, 1], [5, 9000, 7, 8, 16420, 16400, 0, 0]].forEach((v) => H.past.addStroke(T, pack(...v))); H.past.workOut(T, 30000, 1e9, () => 0); const one = H.land.fingerprint(T.run.land);
    is(one === SAME_EVERYWHERE, `and one list on a made-up country is ${one} on ${process.platform}, as it was on the machine it was first worked out on (${SAME_EVERYWHERE})`);
  },
  async drift() {
    const { sea } = require('./hand/windows.cjs'); const S = sea(H, { slow: 170 }), A = S.open(1); await S.for(300); const [f, x, y] = S.dry();
    await A.pour('rain', f, x, y, 3000); await S.for(400000); const rests = A.land().awake.length; await S.for(15 * 60000); await A.pour('rain', f, x + 9, y, 3000); await S.for(400000);
    const B = S.open(2, { ...S.all.open(2), landOf: async () => null }); await S.for(400000);
    is(rests === 0 && A.land().awake.length === 0 && B.land().awake.length === 0 && A.print() === B.print() && A.land().t === B.land().t, `late timers, a rest, fifteen minutes, rain again: ${A.print()} at step ${A.land().t}, and from the list alone ${B.print()} at step ${B.land().t}`);
  },
  async piece() {
    const { sea } = require('./hand/windows.cjs'); const S = sea(H, { look: 3 }), A = S.open(1); await S.for(300); const [f, x, y] = S.dry();
    for (let k = 0; k < 4; k += 1) await A.pour('raise', f, x - 20 + k * 12, y, 2900, { dy: 30, width: 16 }); await S.for(30000);
    const B = S.open(2, { ...S.all.open(2), landOf: async () => null }); let words = 0, sudden = 0; B.hear = (list) => { words += 1; if (B.held().truth.due) sudden += list.filter((l) => !l.eased).length; }; await S.for(400000);
    is(words > 0 && sudden === 0 && B.print() === A.print(), `four walls laid down as a first sight on a slow machine: ${sudden} tiles were told before their time, in ${words} words, and both windows rest on one land (${A.print()} and ${B.print()}), slow as they are`);
  },
  async alone() {
    const { sea } = require('./hand/windows.cjs'); const S = sea(H), A = S.open(1); await S.for(300); const [f, x, y] = S.hill();
    let was = null, worst = 0; const off = []; A.hear = (list, got) => { if (list.some((l) => l.eased) && was === null) { was = new Map(got); A.changed = list.filter((l) => l.eased); } };
    // As a hand does it: curves, waits, one thing after another.
    // (A cloudburst that runs off, and then a wall round the place: without the wait it would stand full.)
    await A.draw('rain', f, (t) => [x + 6 * Math.sin(t * 5), y + 6 * Math.cos(t * 4)], 12000, { width: 14 }); await S.for(9500); await A.draw('raise', f, (t) => [x + 24 * Math.cos(t * 6.4), y + 24 * Math.sin(t * 6.4)], 9000, { width: 8 }); await S.for(1500); await A.draw('rain', f, (t) => [x + 10 * Math.sin(t * 7), y], 7000, { width: 16 }); await A.draw('sand', f, (t) => [x + 30 - 50 * t, y - 20], 4000, { width: 8 }); await S.for(9900); await A.draw('lower', f, (t) => [x + 25 * t, y + 40 * t], 3000, { width: 6 });
    await S.for(16000); const news = new Map((A.changed ?? []).map((l) => [l.key, l]));
    let places = 0, near = 0, sum = 0; for (const [key, l] of was ?? []) { const n = news.get(key) ?? l; for (let k = 0; k < 256; k += 1) { if (l.rise[k] === 0 && n.rise[k] === 0) continue; const d = Math.abs(l.rise[k] - n.rise[k]); places += 1; off.push(d); sum += d; if (d < 256) near += 1; worst = Math.max(worst, d); } }
    off.sort((p, q) => p - q);
    // (A quarter of a sheet at 99 places in 100 is the brief's; so gentle is this country that waits left out would pass that too: so the middle one as well.)
    is(was !== null && places > 3000 && near / places >= 0.99 && off[places >> 1] <= 4, `${(near / places * 100).toFixed(2)} of 100 places that changed (${places}) are within a quarter of a unit sheet of what he saw; the middle one ${off[places >> 1]}, one in a hundred over ${off[Math.floor(places * 0.99)]}, the worst ${worst} of 1024 (a hillside, ${S.steep.toFixed(0)} a place)`);
  },
  async arrive() {
    const { sea, water } = require('./hand/windows.cjs'); const S = sea(H, { kind: 'desert', nth: 0 }), A = S.open(1); await S.for(300); const [f, x, y] = S.dry();
    await A.pour('rain', f, x, y, 5000); await S.for(4000); const rained = water(A.got.values()); await S.for(240000); const run = water(A.got.values());
    await A.pour('raise', f, x - 20, y, 3000, { dx: 40, width: 8 }); await A.pour('raise', f, x, y - 20, 3000, { dy: 40, width: 8 }); await S.for(60000); const lived = water(A.got.values());
    const store = { ...S.all.open(2), landOf: async () => null }, B = S.open(2, store); let first = null, rock = 0; B.hear = (list) => { if (first === null) { first = water(list); rock = list.reduce((n, l) => n + l.rise.filter((r) => r > 100).length, 0); } }; await S.for(60000);
    is(rained > 200 && first === 0 && rock > 500 && lived <= run && Math.abs(water(B.got.values()) - lived) < lived * 0.08 && B.print() === A.print(), `rain (${rained} places wet), four minutes later a dam: at first sight ${first} places of water and ${rock} of rock, worked out ${water(B.got.values())}, and ${lived} for him who lived through it (${run} lay there before the dam)`);
  },
  async again() {
    const { sea, water } = require('./hand/windows.cjs'); const S = sea(H), A = S.open(1); await S.for(300); const [f, x, y] = S.dry();
    await A.pour('lower', f, x, y, 3000, { width: 26 }); await A.pour('rain', f, x, y, 9000, { width: 26 }); await S.for(400000); const his = water(A.got.values());
    const B = S.open(1); await S.for(400); const first = water(B.first ?? []);
    is(his > 400 && first >= his * 0.99 && B.print() === A.print() && B.held().truth.due === false && A.land().awake.length === 0, `a lake of ${his} places; the page closed and opened again: ${first} of them in the first word that comes, and the same land (${B.print()} and ${A.print()})`);
  },
  async well() {
    const { sea } = require('./hand/windows.cjs'); const S = sea(H, { kind: 'desert', nth: 0 }), A = S.open(1); await S.for(300); const [f, x, y] = S.dry();
    await A.pour('rain', f, x, y, 1000); await S.for(200); const one = A.held().truth.list[0], spent = 1 - A.state.well;
    // (A hand of 36 is three times as wide: nine times the draw, 16,200 steps of the first width.)
    await A.pour('seeds', f, x, y, 40000, { width: 36 }); const steps = A.held().truth.list.slice(1).reduce((n, k) => n + k.long, 0), most = (16200 + 0.2 * 90 * 42) / 9;
    await S.for(300); const empty = A.state.well; await A.pour('seeds', f, x, y, 200, { width: 36 }); await S.for(15 * 60000); const full = (await A.store.well()); const later = H.well.wellNow(full, S.step()) / H.well.FULL;
    is(one.long > 80 && Math.abs(spent - one.long / 16200) < 0.011 && steps < most * 1.02 && steps > most * 0.9 && empty < 0.05 && later === 1, `forty seconds of a wide hand without a rest: ${steps} steps of it gave anything, of 3,600 (${Math.floor(most)} is what the well holds), ${empty} left; and it is full after fifteen minutes (${later})`);
  },
  async back() {
    const { open, overCell } = require('./hand/scene.cjs'); const { sea } = require('./hand/windows.cjs');
    const S = open({ nth: 10, W: 240, H: 135, plants: plant === 'one-tile-kept' ? [PLANTS[plant][1]] : [] }); S.air = 1000; overCell(S, 5212, 1.0045); S.whole(); const px0 = S.px.slice(), q = S.under(120, 85);
    const O = sea(S.L.H, { w: S.w, net: S.net }), A = O.open(1), B = O.open(1); await O.for(300); const [f, x, y] = [S.H.places.faceIn(q.key), S.H.places.iIn(q.key) * 16 + q.x, S.H.places.jIn(q.key) * 16 + q.y];
    const shown = [A, B].map((W) => { const M = S.H.shown.makeShown(); W.hear = (list) => { W.news = (W.news ?? []).concat(list); }; W.shown = M; return M; });
    const tiles = [...S.ts.seen.values()][0].tiles, all = () => true, where = { stands: null, pours: null, sees: all }; let hears = 0;
    const picture = (W) => { S.L.TL.handOn.came = (wt, t) => S.H.shown.came(W.shown, t); S.L.TL.handOn.before = (wt, frame, clock) => { S.H.shown.take(W.shown, wt, W.news ?? [], (W.news ?? []).map((l) => l.eased), where); W.news = []; for (let k = 0; k < 900; k += 1) { hears += 1; W.shown.dirty.clear(); if (!S.H.shown.wear(W.shown, wt, clock + k * 0.1, where)) break; } for (const t of [...S.ts.seen.values()][0].tiles.roots) (function all(u) { if (!u.asked) W.shown.dirty.add(u); u.children.forEach((c) => c && all(c)); })(t); return S.H.shown.lay(W.shown, frame, 1e9, () => 0); }; S.whole(); return S.px.slice(); };
    await A.pour('raise', f, x - 15, y, 3000, { dx: 30 }); await B.pour('rain', f, x, y - 12, 5000, { width: 16 }); await A.pour('fire', f, x + 12, y + 10, 900); await O.for(14000);
    const with1 = picture(A), differ = (a, b) => a.reduce((n, c, i) => n + (c !== b[i] ? 1 : 0), 0), many = differ(with1, px0), strokes = O.all.kept.get(S.w.key).length;
    // (His last alone, then all of them.)
    A.tell({ type: 'back', all: false }); await O.for(3000); await O.level(A, B); const fewer = O.all.kept.get(S.w.key).length, half = A.print(); const halfB = B.print();
    A.tell({ type: 'back', all: true }); await O.for(4000);
    // (What is left by then is under a tenth of a sheet, and waits till he looks away: he does.)
    where.sees = () => false; const a = differ(picture(A), px0);
    const b = differ(picture(B), px0);
    is(many > 200 && a === 0 && b === 0 && fewer === strokes - 1 && half === halfB && O.all.kept.get(S.w.key).length === 0 && shown.every((M) => M.news.size === 0 && M.lags.size === 0 && M.levels.every((l) => l.size === 0)) && A.land().left.size === 0, `${strokes} strokes changed ${many} cells; the last taken back, both windows have ${half} and ${halfB}; all taken back: ${a} and ${b} cells differ from the untouched ground, ${A.land().left.size} tiles kept, ${shown.map((M) => M.news.size).join(' and ')} remembered by the picture`);
  },
  async stands() {
    // Through the whole of it as the sky runs it (sky.ts): he comes to a world others have shaped, and stands there before its land is worked out.
    const { open, overCell, unit } = require('./hand/scene.cjs'); const S = open({ nth: 10, W: 192, H: 108, plants: plant === 'all-at-once' ? [PLANTS[plant][1]] : [] }), path = require('node:path'); S.air = 1000; const ahead = overCell(S, 5212, 1.0045); S.whole();
    const G = S.L.H, g = [S.cam.g[0], S.cam.g[1], S.cam.g[2]]; S.H.places.placeAt(...g); const foot = [S.H.places.faceIn(S.H.places.AT[0]), S.H.places.iIn(S.H.places.AT[0]) * 16 + S.H.places.AT[1], S.H.places.jIn(S.H.places.AT[0]) * 16 + S.H.places.AT[2]]; const q = S.under(96, 75), far = [S.H.places.faceIn(q.key), S.H.places.iIn(q.key) * 16 + q.x, S.H.places.jIn(q.key) * 16 + q.y];
    const all = G.store.memoryStore(), writer = all.open(2), at0 = Math.floor((1.8e12 * 90) / 1000) - 9e6; let n = 0;
    // (Two sheets of rock and more, under him and ahead of him, long ago.)
    for (const [f, x, y] of [foot, far]) for (let k = 0; k < 2; k += 1) await writer.add(S.w.key, G.stroke.readStroke([G.stroke.LAYOUT, 2, (n += 1), at0 + n * 400, f, 2, 0, 30, 270, x, y, 0, ...Array(30).fill(0)]));
    const due = []; let clock = 0; const sky = S.L.get(path.join(S.dir, 'sky.ts')), door = S.L.get(path.join(S.dir, 'door.ts')).handDoor, heights = S.L.get(path.join(S.dir, '..', 'heights.ts'));
    sky.openHand({ now: () => (clock += 0.01), wait: (f, ms) => void due.push({ at: clock + Math.max(0, ms), f }), shared: () => 1.8e12 + clock, store: all.open(1) }); door.shaped.add(S.w.key);
    const until = async (t) => { for (;;) { await new Promise((r) => setImmediate(r)); let m = -1; due.forEach((d, k) => { if (d.at <= t && (m < 0 || d.at < due[m].at)) m = k; }); if (m < 0) break; const [d] = due.splice(m, 1); clock = Math.max(clock, d.at); d.f(); } clock = Math.max(clock, t); };
    const wt = () => [...S.ts.seen.values()][0].tiles, place = S.L.TL.footprintAt(11, ...(() => { S.L.TL.faceOf(...g); return [S.L.TL.FA[1], S.L.TL.FA[2]]; })()), right = ahead.side; const spots = []; for (let u = -30; u <= 30; u += 6) for (let v = -30; v <= 30; v += 6) for (const [o, name] of [[g, 'foot'], [q.at, 'far']]) spots.push({ p: unit(o.map((c, i) => c + right[i] * u * place + ahead.t[i] * v * place)), d: name === 'foot' ? Math.hypot(u, v) : 99 });
    const read = () => spots.map(({ p }) => heights.heightAt(wt(), ...p, place, S.ts.frame, S.clock, false)); let was = null, first = null, leap = 0, near = 0; const since = spots.map(() => 0); const sheet = 0.1;
    const show = async (count, each) => { for (let k = 0; k < count; k += 1) { each?.(k); S.clock += 1 / 60; await until(clock + 1000 / 60); S.draw(); S.overlay(door); const now = read(); first ??= now; if (was !== null) { now.forEach((h, i) => { const d = Math.abs(h - was[i]); if (d > 1e-7) { const speed = d / ((since[i] + 1) / 60); if (speed > leap) leap = speed; since[i] = 0; } else since[i] += 1; if (spots[i].d <= 16) near = Math.max(near, Math.abs(h - first[i])); }); } was = now; } };
    // (Six seconds are lived before anything is kept: the tiles' own coming in is over.)
    await show(60 * 8); const mid = read(), moved = Math.max(...mid.map((h, i) => (spots[i].d === 99 ? Math.abs(h - first[i]) : 0))) / sheet, held = near, quick = leap / sheet;
        // He walks on a little: the ground he stood on comes up now, as slowly.
    const c = S.cam; void c; let up = 0, leapt = 0; { let last = null; const way = []; const from = [...S.cam.g]; for (let k = 0; k < 60 * 5; k += 1) { S.cam.g.forEach((_, i) => { S.cam.g[i] = from[i] + ahead.t[i] * place * 0.12 * (k + 1); }); const l = Math.hypot(...S.cam.g); S.cam.g.forEach((v, i) => { S.cam.g[i] = v / l; }); S.clock += 1 / 60; await until(clock + 1000 / 60); S.draw(); S.overlay(door); const h = heights.heightAt(wt(), ...g, place, S.ts.frame, S.clock, false); if (last !== null) leapt = Math.max(leapt, Math.abs(h - last)); way.push(h); if (way.length > 60) up = Math.max(up, Math.abs(h - way[way.length - 61])); last = h; } var rose = (last - mid[spots.findIndex((s) => s.d === 0)]) / sheet; }
    is(moved > 0.8 && held < 1e-6 && quick <= 0.27, `he stands still for eight seconds: the land ahead went over by ${moved.toFixed(2)} sheets, at most ${quick.toFixed(3)} a second (0.25 is the law), and within 16 places of him by ${(held / sheet).toFixed(5)}`);
    is(rose > 0.2 && up / sheet <= 0.27 && leapt / sheet < 0.0176, `he walks on, and the ground he stood on comes up by ${rose.toFixed(2)} sheets, at most ${(up / sheet).toFixed(3)} in any second and ${(leapt / sheet).toFixed(4)} from one picture to the next (four pictures' worth, a set of samples)`);
  },
  async answers() {
    const { sea } = require('./hand/windows.cjs'); const S = sea(H, { kind: 'temperate', nth: 10 }), A = S.open(1); await S.for(300); const { answerAt, STOPS, SOAKED, BURNS, OWN } = H.answers;
    const [f, x, y] = S.dry(true), key = H.places.keyOf(f, x >> 4, y >> 4), cell = 10; const t0 = S.step();
    await A.pour('raise', f, x, y, 9000, { width: 10 }); await S.for(16000); const t1 = S.step(), stood = answerAt(A.held().answers, key, cell, t1);
    A.tell({ type: 'back', all: true }); await S.for(5000); const t2 = S.step(), log = A.held().answers;
    is(answerAt(log, key, cell, t0 - 1) === OWN && stood === STOPS && answerAt(log, key, cell, t1 - 9) === STOPS && answerAt(log, key, cell, t2) === OWN, `a wood's cell burns as its own ground says (${answerAt(log, key, cell, t0 - 1)}), under raised rock it stops a fire (${stood}); taken back, a fire that began before still reads ${answerAt(log, key, cell, t1 - 9)}, and one that begins now ${answerAt(log, key, cell, t2)}`);
    const L = make(flat(4096, { green: 820, soil: 1500 })), k0 = middle(H); L.near.add(k0); H.land.wake(L, H.land.slotFor(L, k0)); const s = L.slotOf.get(k0), r = { land: L, at: 1000 }, told = (c, set) => { for (let v = 0; v < 4; v += 1) for (let u = 0; u < 4; u += 1) set(H.land.at(s, (c & 3) * 4 + u, (c >> 2) * 4 + v), u, v); };
    told(0, (i, u, v) => { if (u === v) L.water[i] = 200; }); told(1, (i, u, v) => { if (u === 1 && v < 3) L.water[i] = 200; }); told(2, (i) => { L.damp[i] = 60; }); told(3, (i) => { L.soil[i] -= 1; }); const Z = H.answers.makeAnswers(); H.answers.note(Z, r); const say = [0, 1, 2, 3, 4].map((c) => answerAt(Z, k0, c, 1000));
    is(say.join() === [STOPS, BURNS, SOAKED, BURNS, OWN].join(), `a brook one place wide across a cell stops a fire, a pool in it does not, soaked ground is soaked: ${say.join(', ')}`);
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
/** What `same`'s made-up list came out as on Linux, 24 December 2026. */
const SAME_EVERYWHERE = '583ce730';
module.exports = { CLAIMS, PLANTS };
/** The longest are begun first. */
const LONG = ['seen', 'away', 'still', 'arrive', 'alone', 'again', 'back', 'drift', 'sameMore', 'heights', 'noneMore', 'none', 'same', 'stands'];

if (args.includes('--one')) {
  Promise.resolve(CLAIMS[value('--one')]()).then(() => { process.exitCode = bad ? 1 : 0; }, (e) => { console.log(e.stack); process.exitCode = 1; });
} else {
  const jobs = args.includes('--plants') ? Object.entries(PLANTS).map(([p, [c]]) => [c, p]) : Object.keys(CLAIMS).filter((c) => c !== 'untouched' && c !== 'oneLand').sort((a, b) => (LONG.indexOf(b) - LONG.indexOf(a))).map((c) => [c, '']);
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
