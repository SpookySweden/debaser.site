/**
 * THE GAS WORLD'S AIR IS THERE AS ONE ARRIVES (`starfieldplus/gas/ahead.ts`, `helper.ts`; docs/lanes/gas-world/FEEDBACK.md, 26 December), OMEGA's own engine in Node with threads that take their time by its own clock. What is claimed:
 *  1. ONE PIECE A PICTURE: from setting off until ten seconds after arriving, rolling in and out all the while, no picture does more than one of the heavy pieces the air's coming is made of (counted, not timed; `PIECES` below).
 *  2. IT STANDS within a second of arriving: from then on the ball as it always was is drawn no more.
 *  3. LET GO: who turns back has no air growing; who goes to another world has that one's alone; never are two at work.
 *  4. BY THE WHEEL it is ordered in the very next picture.
 *  5. NOTHING LEFT BEHIND: the small world it is practised on is gone when it is done with, and no room in the drawer still holds it.
 *  6. BY THE WHEEL, ONE THING FOR THE EYE: rolled to from its own sun, no picture holds two of these three: the striped ball large (80 cells and more across its radius), a picture of practising, and the two balls going over into each other with near clouds (GAS AIR 2).
 *  7. BY THE WHEEL, as the air comes no memory is asked for: the kernel it was practised with goes over to it, and no picture lays more than a third of its map.
 *  8. THE NEAR CLOUDS COME AFTER the going over, all of them, and rise: from the first picture that has them to where they stand whole is a third of a second or more.
 *  9. NOTHING GOES OUT AT A BLOW: as the air comes no picture differs from the one before by more than a tenth of the light (today's pale sky over the horizon went from one picture to the next: 93 of 255).
 * 10. A LATE AIR, NOT A JERKING ROLL: while one rolls over today's ball where it is dearest (170 cells across its radius to SKYLINE) the growing rests, two and a half seconds at the most in all; and who hangs still has it grown on.
 * 11. NOTHING GOES OVER IN SIGHT: rolled to from its own sun, today's ball is never more than 24 cells across its radius, for the way there waits for the air, without a jerk; and one that never comes isn't waited for for ever. (6 to 10 are of an air that isn't waited for.)
 * Claims 6 to 10 were red on 22d80cbfd. Red first: claims 1 and 2 on the code before (`--root <a copy of main before this lane>`): 6.3 pieces in one picture, and the old ball there until 8.4 s after arriving. Each has its planted fault as well.
 * Run: npm run checks -- --only check-omega-gas-air     Plants: node Temp/check-omega-gas-air.cjs --plants
 */
'use strict';
setTimeout(() => process.exit(3), 280_000).unref();
const path = require('node:path'), { spawn } = require('node:child_process');
const args = process.argv.slice(2), take = (name, or) => { const at = args.indexOf(name); return at < 0 ? or : args.splice(at, 2)[1]; }, ROOT = path.resolve(take('--root', path.join(__dirname, '..'))), only = take('--only', null), PLANT = process.env.AIR_PLANT ?? '';
const PLANTS = { 1: 'heap', 2: 'late', 3: 'keeps', 4: 'waits', 5: 'holds', 6: 'both', 7: 'anew', 8: 'at-once', 9: 'sky-out', 10: 'no-rest', 11: 'in-sight' }, MANY = Object.keys(PLANTS).length;
if (only === null) {
  // (Each claim in a process of its own, four at a time.)
  const plants = args.includes('--plants'), list = Object.keys(PLANTS); let bad = 0, left = MANY;
  const go = () => {
    const n = list.shift(); if (n === undefined) return;
    const p = spawn(process.execPath, [__filename, '--only', n, '--root', ROOT], { env: { ...process.env, AIR_PLANT: plants ? PLANTS[n] : '' } }); let said = ''; p.stdout.on('data', (d) => (said += d)); p.stderr.on('data', (d) => (said += d));
    p.on('close', (code) => { const ok = plants ? code === 1 && said.includes(`FAIL ${n}`) : code === 0; if (!ok) bad += 1; console.log(plants ? `${ok ? 'seen red' : 'NOT SEEN'}: ${PLANTS[n]}: ${said.trim().split('\n')[0]}` : said.trim()); left -= 1; if (left === 0) { console.log(bad ? `${bad} of ${MANY} ${plants ? 'plants not seen' : 'claims red'}` : `ok: all ${MANY} ${plants ? 'plants seen red' : 'claims'}`); process.exit(bad ? 1 : 0); } go(); });
  };
  for (let n = 0; n < 4; n += 1) go();
  return;
}
const P = require(path.join(ROOT, 'Temp/gas-way/page.cjs')), { kit, world, ST, engine, WAY, HELP, LIVE } = P, of = (f) => kit.of('starfieldplus', 'gas', f), SEE = kit.of('seeing', 'looking.ts');
const HAND = of('hand.ts'), NEAR = of('near.ts'), SKIN = of('skin.ts'), TOPS = of('tops.ts'), DRAW = of('draw.ts'), RINGS = of('rings.ts'), CLOSE = kit.of('starfieldplus', 'closeup.ts');
let AHEAD = null; try { AHEAD = of('ahead.ts'); } catch { /* (before this lane) */ }
const [W, H, SECOND] = [300, 162, 60], stand = require(path.join(ROOT, 'Temp/gas-way/stand.cjs'))(kit);
WAY.GAS_WAY.on = true;

/* ---- What a picture did. PIECES: a world told to a thread; copies made of what a thread said (each megabyte); a kernel laid out; a ring's cells or a window's rows made on the page (each ten thousand, each sixteen: some two milliseconds); a picture practised; the ball drawn both ways. */
let did = {}, aside = false; const add = (what, n = 1) => { did[what] = (did[what] ?? 0) + n; };
const wrap = (m, name, before, after) => { const was = m[name]; m[name] = (...a) => { before?.(a); const r = was(...a); after?.(r, a); return r; }; };
wrap(NEAR, 'stretch', (a) => { if (!aside) add('a ring made on the page', (a[2] * (a[4] - a[3])) / 10_000); });
wrap(NEAR, 'column', () => { if (!aside) add('a ring made on the page', 0.02); });
wrap(SKIN, 'tend', null, (rows) => { if (!aside && rows > 0) add('rows made on the page', rows / 16); });
const rooms = new Set(); if (!TOPS.LAID) wrap(TOPS, 'roomFor', null, (room) => { if (room !== null && !rooms.has(room)) { rooms.add(room); add('a kernel laid out'); } });
wrap(DRAW, 'drawGas', (a) => { if (a[1] !== W) add('a picture practised'); else if (a[3].r > 30) add('own', 1e-6); });
// (The world followed, by its own number: a neighbour's ball may stand large in the picture too.)
const [k, p] = [7, 3]; const SHEET = 150; wrap(CLOSE, 'bandedDisc', (a) => { if (a[1] === SHEET) return add('a picture practised'); if (a[5] > 30) { add('old', 1e-6); if (process.env.SAY) console.log(a[14], a[5].toFixed(0)); } if (a[14] === k * 16 + p + 1) did.size = a[5]; if (a[5] > 30 && a[14] === k * 16 + p + 1) { add('its', 1e-6); did.wide = a[5]; } });
// (Close in, today's ball is its cloud tops: the followed world's alone have a way down.)
wrap(kit.of('starfieldplus', 'giants.ts'), 'cloudTops', (a) => { if (a[1] === SHEET) add('a picture practised'); else if (a[6] > 0) { did.tops = 1; did.wide = Math.max(did.wide ?? 0, a[5]); } });
const heavy = () => { const { own, old, its, wide, tops, size, ...rest } = did; void old; void wide; void size; void tops; if (own && its) rest['the ball both ways'] = 1; return rest; };

/* ---- The thread that grows, by the sky's clock: its first world to practise on a second after it was started, an air 6.6 seconds after it was asked (the laptop's). One is really grown; for the others that one stands in. */
const bytes = (v, moved, seen = new Set()) => { if (v === null || typeof v !== 'object' || seen.has(v)) return 0; seen.add(v); if (ArrayBuffer.isView(v)) return moved.has(v.buffer) ? 0 : v.byteLength; return Object.values(v).reduce((n, one) => n + bytes(one, moved, seen), 0); };
let clock = 0, holds = false, rested = 0, grown = null, job = null, most = 0; const said = [], asks = [];
const growOne = (asked) => { if (grown === null) { let kitOf = null; const hand = HAND.gasHand((m) => { if (m.key !== 'practice') grown = m; }, (m) => (kitOf = m)); hand.take(asked); while (hand.goOn()); grown.kitOf = kitOf; } return grown; };
HELP.gasThread.start = () => {
  const it = { onmessage: null, terminate() { job = null; it.gone = true; }, postMessage(asked) { if (asked !== null && 'hold' in asked) { holds = asked.hold; return; } holds = false; asks.push(asked === null ? null : asked.key); if (asked === null) { job = null; return; }
    // (Before this lane it kept a line: every one asked for was at work.)
    const waits = job !== null && AHEAD === null ? job.line + 1 : 1; most = Math.max(most, waits);
    if (AHEAD === null && job !== null) { job.line = waits; return; }
    if (asked.key !== 'practice') job = { asked, due: clock + 6.6 * SECOND, line: waits }; const one = growOne(asked.key === 'practice' ? { key: 'x', seed: 1, turn: 1, goes: true } : asked); if (one.kitOf && !it.kit) { it.kit = true; said.push({ due: clock + SECOND, made: one.kitOf, it }); } } };
  it.say = (made) => { const moved = new Set(HAND.movesOf ? HAND.movesOf(made).map((m) => m) : [made.air.cells.buffer, made.whole.buffer]), copied = bytes(made, moved) / 1e6; if (copied > 0.2) add('copies made of what came', copied); it.onmessage?.({ data: made }); };
  helper = it; return it;
};
let helper = null;
let threadsMute = false;
const threads = (state) => { if (threadsMute) { aside = true; stand(state); aside = false; return; } while (said.length > 0 && said[0].due <= clock) { const one = said.shift(); if (!one.it.gone) one.it.say(one.made); } if (job !== null && holds) { job.due += 1; rested += 1; } if (job !== null && job.due <= clock) { const { asked } = job; job = null; const { kitOf, ...one } = grown; void kitOf; helper.say({ ...one, key: asked.key }); } aside = true; stand(state); aside = false; };
const start = RINGS.ringThread.start; RINGS.ringThread.start = () => { const it = start(), post = it.postMessage; it.postMessage = (m, t) => { if ('air' in m) add('a thread told a world'); const was = aside; aside = true; post(m, t); aside = was; }; return it; };

const w = P.open(W, H), px = new Uint32Array(W * H);
const pic = (state) => { did = {}; clock += 1; const { made = 0, maps = 0 } = TOPS.LAID ?? {}; threads(state); world.run(w, state, 1); SEE.seeThrough(w.values); px.fill(0); engine.render(state, w.values, px, kit.palette, w.env); SEE.seeThrough(null); const l = TOPS.LAID; if (l && l.made + l.maps > made + maps) add('a kernel laid out', Math.min(1, l.made - made + l.maps - maps)); return heavy(); };
const must = (n, ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${n}: ${what}`); process.exit(ok ? 0 : 1); };
// (2 is of when the air is ordered, 6 to 10 of one that isn't waited for: it comes over a large ball.)
if (LIVE.HOLDS && ['2', '6', '7', '8', '9', '10'].includes(only)) LIVE.HOLDS.most = 0;
const state = w.make(); for (let n = 0; n < 20; n += 1) pic(state);
if (only === '11') {
  if (PLANT === 'in-sight') LIVE.HOLDS.most = 0;
  // By the wheel, each from its own sun: to a world whose air grows, and to another (its thread says nothing any more) whose air never comes. `grew`: by how much of itself the ball, whichever it is, grew at the most in one picture once it was as large as it waits at (till then it is a speck that comes on at the flight's own pace, a fifth a picture at the most, as ever).
  const fly = (k2, p2) => {
    ST.goTo(state, k2, w.values, -1); for (let n = 0; n < 900 && state.visit.arrive < 1; n += 1) pic(state);
    ST.goTo(state, k2, w.values, p2, true); const one = LIVE.gasKnown(state.systems, k2, p2); let [old, grew, was, came, n, where] = [0, 1, 0, -1, 0, ''];
    for (; n < 30 * SECOND && state.visit.arrive < 1; n += 1) { pic(state); if (came < 0 && HELP.hereOf(one.key) !== null) came = n; old = Math.max(old, did.size ?? 0); const r = LIVE.STOOD.r; if (was > LIVE.HOLDS.full * W && r > 0 && r / was > grew) [grew, where] = [r / was, `from ${was.toFixed(0)} cells at ${(n / SECOND).toFixed(1)} s`]; was = r; }
    return { old, grew, where, took: n / SECOND, came: came < 0 ? null : came / SECOND };
  };
  const one = fly(k, p); threadsMute = true; const dumb = fly(0, 3);
  must(11, one.old > 2 && one.old <= 0.05 * W && one.came !== null && one.came > 1 && one.grew <= 1.08 && one.took < 12 && dumb.came === null && dumb.took > 8 && dumb.took < 12.5 && dumb.grew <= 1.08, `rolled to from its sun, its air is here after ${one.came === null ? 'NOT AT ALL' : `${one.came.toFixed(1)} s`} and one is there after ${one.took.toFixed(1)} s; till then today's ball is never over ${one.old.toFixed(0)} cells across its radius, and none grows by more than ${(100 * (one.grew - 1)).toFixed(0)} in 100 in a picture (${one.where}); an air that never comes is waited for till ${dumb.took.toFixed(1)} s, ${(100 * (dumb.grew - 1)).toFixed(0)} in 100 at the most (${dumb.where})`);
}
if (only === '1' || only === '2') {
  if (PLANT === 'heap') RINGS.tellRings = () => true; // (Its threads don't know the world when it is first drawn: rows and rings fall to the page.)
  if (PLANT === 'heap') RINGS.noRings = () => true;
  if (PLANT === 'late') HELP.orderGas = () => {};
  ST.goTo(state, k, w.values, p); let there = null, worst = { n: 0, what: 'nothing', at: 0 }, lastOld = -Infinity, seen = false, way = 'zoom-in';
  for (let n = 0; there === null || n < there + 10 * SECOND; n += 1) {
    if (there !== null && (n - there) % 12 === 0) { const z = state.visit.zoom; if (way === 'zoom-in' && z <= 0.02) way = 'zoom-out'; else if (way === 'zoom-out' && z >= 0.6) way = 'zoom-in'; P.act(w, state, way); }
    const each = pic(state), sum = Object.values(each).reduce((a, b) => a + b, 0);
    if (sum > worst.n) worst = { n: sum, what: Object.entries(each).map(([f, m]) => `${f} ${m.toFixed(1)}`).join(', '), at: n };
    if (there === null && state.visit.arrive >= 1) there = n;
    if (did.its) lastOld = n; if (did.own) seen = true;
  }
  const at = (n) => `${((n - there) / SECOND).toFixed(1)} s after arriving`;
  if (only === '1') must(1, worst.n <= 1.001, `the most any picture did is ${worst.n.toFixed(1)} pieces (${worst.what}), ${at(worst.at)}; its share is 1`);
  else must(2, seen && lastOld <= there + SECOND, `the ball as it always was is ${lastOld === -Infinity ? 'never seen large' : `last seen ${at(lastOld)}`}; ${seen ? 'then its own air stands' : 'its own air never came'}`);
}
if (only === '3') {
  if (PLANT === 'keeps') HELP.letGo = () => {};
  ST.goTo(state, k, w.values, p); for (let n = 0; n < 90; n += 1) pic(state);
  const begun = job !== null; ST.goTo(state, k, w.values, -1); pic(state); pic(state); const left = job !== null && job.asked.key === LIVE.gasKnown(state.systems, k, p).key;
  ST.goTo(state, k, w.values, p); for (let n = 0; n < 40; n += 1) pic(state); ST.goTo(state, 0, w.values, 3); for (let n = 0; n < 5; n += 1) pic(state);
  const its = job?.asked.key === LIVE.gasKnown(state.systems, 0, 3).key;
  must(3, begun && !left && its && most <= 1, `one turns back and its air is ${left ? 'STILL AT WORK' : 'let go'}; gone to another world, ${its ? 'that one is' : 'that one is NOT'} at work; at most ${most} at once${begun ? '' : '; NOTHING WAS BEGUN'}`);
}
if (only === '4') {
  if (PLANT === 'waits') HELP.orderGas = () => {};
  ST.goTo(state, k, w.values, -1); for (let n = 0; n < 900 && state.visit.arrive < 1; n += 1) pic(state);
  asks.length = 0; ST.goTo(state, k, w.values, p, true); pic(state); must(4, asks[0] === LIVE.gasKnown(state.systems, k, p).key, `rolled to, its air is ordered ${asks.length > 0 ? 'in the next picture' : 'NOT YET a picture later'}`);
}
if (only === '5') {
  if (PLANT === 'holds') HELP.practised = () => {};
  ST.goTo(state, k, w.values, p); let had = false; for (let n = 0; n < 700; n += 1) { pic(state); had ||= HELP.practiceSkin?.() != null; }
  must(5, had && HELP.practiceSkin() === null && AHEAD.PRACTICE.left === 0 && AHEAD.PRACTICE.sheet.length === 0 && RINGS.ringShown().of === null, `the world practised on ${had ? 'came' : 'NEVER CAME'} and is ${HELP.practiceSkin?.() === null ? 'gone' : 'STILL HERE'}, ${AHEAD?.PRACTICE.left} pictures of it left, its sheet ${AHEAD?.PRACTICE.sheet.length} cells`);
}
if (only === '6' || only === '7' || only === '8' || only === '9') {
  // From its own sun by the wheel, in and in: the air comes over a ball large in the picture, one hanging just over its clouds.
  let laid = 0, asked = 0, rest = Infinity;
  // (Asked for only with the air, as it was, and not giving way.)
  if (PLANT === 'both') { LIVE.PRACTISES.waits = false; LIVE.PRACTISES.doneBy = 9; HELP.orderPractice = () => {}; }
  if (PLANT === 'anew' && TOPS.SPARE) Object.defineProperty(TOPS.SPARE, 'room', { get: () => null, set() {} });
  if (PLANT === 'sky-out') { const air = kit.of('starfieldplus', 'air.ts'); wrap(TOPS, 'roomPiece', null, (laidAll) => { if (laidAll && practice() === null) air.airSky = () => {}; }); }
  if (PLANT === 'at-once' && LIVE.RISES) { LIVE.RISES.from = -9; LIVE.RISES.in = 0.001; }
  const Memory = WebAssembly.Instance; WebAssembly.Instance = function (...a) { asked += 1; return new Memory(...a); };
  if (!TOPS.LAID) wrap(TOPS, 'roomFor', null, (room) => { if (room !== null && !seenRooms.has(room)) { seenRooms.add(room); laid += 1; } });
  const seenRooms = new Set(); let near = 0; const practice = () => HELP.practiceSkin?.() ?? null; wrap(RINGS, 'tendRing', (a) => { if (a[0].skin !== practice()) near = a[0].comes ?? 1; });
  ST.goTo(state, k, w.values, -1); for (let n = 0; n < 900 && state.visit.arrive < 1; n += 1) pic(state); for (let n = 0; n < 60; n += 1) pic(state);
  ST.goTo(state, k, w.values, p, true); const rows = [], before = new Uint32Array(px.length);
  for (let n = 0; n < 12 * SECOND; n += 1) {
    if (state.visit.arrive >= 1) { rest = Math.min(rest, n); if ((n - rest) % 12 === 0 && state.visit.zoom > 0.021) P.act(w, state, 'zoom-in'); }
    laid = 0; asked = 0; near = 0; const maps = TOPS.LAID?.maps ?? 0, each = pic(state); if (TOPS.LAID) laid = TOPS.LAID.maps - maps; let moved = 0; for (let i = 0; i < px.length; i += 1) moved += Math.abs(((px[i] >>> 8) & 255) - ((before[i] >>> 8) & 255)) / px.length; before.set(px); rows.push({ n, moved, old: !!(did.its || did.tops), large: (did.wide ?? 0) >= 80, own: !!did.own, practised: (each['a picture practised'] ?? 0) > 0, near, laid, asked });
  }
  const lastOld = rows.findLastIndex((r) => r.old), firstOwn = rows.findIndex((r) => r.own), at = (n) => `${((n - rest) / SECOND).toFixed(1)} s after arriving`, came = firstOwn >= 0 && lastOld > firstOwn && rows.some((r) => r.large);
  if (!came) must(only, false, 'the ball never went over into the new one: this proves nothing');
  const over = (r) => r.n >= firstOwn && r.n <= lastOld;
  if (only === '6') { const two = rows.filter((r) => (r.large ? 1 : 0) + (r.practised ? 1 : 0) + (over(r) && r.near > 0 ? 1 : 0) > 1 || (over(r) && r.near > 0)); must(6, two.length === 0, two.length === 0 ? 'no picture holds two of the three' : `${two.length} pictures do, ${two.filter((r) => r.large && r.practised).length} of them the striped ball large and practising, ${two.filter((r) => over(r) && r.near > 0).length} the going over with near clouds; the first ${at(two[0].n)}`); }
  if (only === '7') { const come = rows.filter((r) => r.n >= firstOwn - 40 && r.n <= lastOld), most = Math.max(...come.map((r) => r.laid)), all = come.reduce((t, r) => t + r.laid, 0), anew = come.reduce((t, r) => t + r.asked, 0); must(7, anew === 0 && most < 0.34 && all > 0.99, `as the air comes ${anew === 0 ? 'no new memory is asked for' : `memory for a new kernel is asked for ${anew} times`}, and the most a picture lays is ${(most * 100).toFixed(0)}% of its map (${(all * 100).toFixed(0)}% in all)`); }
    if (only === '9') { const come = rows.filter((r) => r.n >= firstOwn - 8 && r.n <= lastOld + 4), worst = come.reduce((a, b) => (b.moved > a.moved ? b : a)); must(9, worst.moved <= 25.5, `the most that changes from one picture to the next is ${worst.moved.toFixed(0)} of 255, ${((worst.n - firstOwn) / SECOND).toFixed(2)} s from the new ball's first`); }
  const first = rows.findIndex((r) => r.n > 0 && r.near > 0), whole = rows.findIndex((r, i) => i >= first && r.near >= 1);
  must(8, first > lastOld && whole - first >= 20, first < 0 ? 'NO NEAR CLOUDS AT ALL' : `the first near clouds come ${((first - lastOld) / SECOND).toFixed(2)} s after the last of the old ball and stand whole ${((whole - first) / SECOND).toFixed(2)} s later`);
}
if (only === '10') {
  // Rolled in from its own sun; then once more, hanging still over the dear ball.
  if (PLANT === 'no-rest') LIVE.RESTS.on = false;
  const go = (still) => { const st = w.make(); for (let n = 0; n < 20; n += 1) pic(st); ST.goTo(st, k, w.values, -1); for (let n = 0; n < 900 && st.visit.arrive < 1; n += 1) pic(st); for (let n = 0; n < 60; n += 1) pic(st); ST.goTo(st, k, w.values, p, true); HELP.endGas(); let there = null, dear = 0, worked = 0, air = null; rested = 0;
    for (let n = 0; n < 16 * SECOND && air === null; n += 1) { if (st.visit.arrive >= 1) { there ??= n; if ((n - there) % 12 === 0 && st.visit.zoom > (still ? 0.21 : 0.021)) P.act(w, st, 'zoom-in'); } const was = rested; pic(st); const rolls = Math.abs(st.visit.zoom - st.visit.shown) > 0.01 * st.visit.shown; if (rolls && !still && did.its && did.wide >= 200 && (st.visit.under ?? 1) >= 0.1 && job !== null) { dear += 1; if (rested === was) worked += 1; } if (did.own) air = n; }
    return { dear, worked, rested, air: air === null ? null : (air - there) / SECOND }; };
  const a = go(false), b = go(true);
  must(10, a.dear > 5 && a.worked <= 6 && a.rested <= 152 && a.air !== null && b.air !== null && b.rested <= 152, `of ${a.dear} pictures of the dear ball rolled over the air was grown in ${a.worked}; it rested ${(a.rested / SECOND).toFixed(1)} s and came ${a.air === null ? 'NEVER' : `${a.air.toFixed(1)} s after arriving`}; to one who hangs still ${b.air === null ? 'NEVER' : `${b.air.toFixed(1)} s after`}`);
}
