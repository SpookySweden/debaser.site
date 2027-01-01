/**
 * THE GAS WORLD'S AIR IS THERE AS ONE ARRIVES (`starfieldplus/gas/ahead.ts`, `helper.ts`; docs/lanes/gas-world/FEEDBACK.md, 26 December), OMEGA's own engine in Node with threads that take their time by its own clock. What is claimed:
 *  1. ONE PIECE A PICTURE: from setting off until ten seconds after arriving, rolling in and out all the while, no picture does more than one of the heavy pieces the air's coming is made of (counted, not timed; `PIECES` below).
 *  2. IT STANDS within a second of arriving: from then on the ball as it always was is drawn no more.
 *  3. LET GO: who turns back has no air growing; who goes to another world has that one's alone; never are two at work.
 *  4. BY THE WHEEL it is ordered in the very next picture.
 *  5. NOTHING LEFT BEHIND: the small world it is practised on is gone when it is done with, and no room in the drawer still holds it.
 * Red first: claims 1 and 2 on the code before (`--root <a copy of main before this lane>`): 6.3 pieces in one picture, and the old ball there until 8.4 s after arriving. Each has its planted fault as well.
 * Run: npm run checks -- --only check-omega-gas-air     Plants: node Temp/check-omega-gas-air.cjs --plants
 */
'use strict';
setTimeout(() => process.exit(3), 170_000).unref();
const path = require('node:path'), { spawn } = require('node:child_process');
const args = process.argv.slice(2), take = (name, or) => { const at = args.indexOf(name); return at < 0 ? or : args.splice(at, 2)[1]; }, ROOT = path.resolve(take('--root', path.join(__dirname, '..'))), only = take('--only', null), PLANT = process.env.AIR_PLANT ?? '';
const PLANTS = { 1: 'heap', 2: 'late', 3: 'keeps', 4: 'waits', 5: 'holds' };
if (only === null) {
  const plants = args.includes('--plants'); let bad = 0, left = 5;
  for (const n of Object.keys(PLANTS)) { const p = spawn(process.execPath, [__filename, '--only', n, '--root', ROOT], { env: { ...process.env, AIR_PLANT: plants ? PLANTS[n] : '' } }); let said = ''; p.stdout.on('data', (d) => (said += d)); p.stderr.on('data', (d) => (said += d)); p.on('close', (code) => { const ok = plants ? code === 1 && said.includes(`FAIL ${n}`) : code === 0; if (!ok) bad += 1; console.log(plants ? `${ok ? 'seen red' : 'NOT SEEN'}: ${PLANTS[n]}: ${said.trim().split('\n')[0]}` : said.trim()); if (--left === 0) { console.log(bad ? `${bad} of 5 ${plants ? 'plants not seen' : 'claims red'}` : `ok: all 5 ${plants ? 'plants seen red' : 'claims'}`); process.exit(bad ? 1 : 0); } }); }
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
const rooms = new Set(); wrap(TOPS, 'roomFor', null, (room) => { if (room !== null && !rooms.has(room)) { rooms.add(room); add('a kernel laid out'); } });
wrap(DRAW, 'drawGas', (a) => { if (a[1] !== W) add('a picture practised'); else if (a[3].r > 30) add('own', 1e-6); });
// (The world followed, by its own number: a neighbour's ball may stand large in the picture too.)
const [k, p] = [7, 3]; wrap(CLOSE, 'bandedDisc', (a) => { if (a[5] > 30) { add('old', 1e-6); if (process.env.SAY) console.log(a[14], a[5].toFixed(0)); } if (a[5] > 30 && a[14] === k * 16 + p + 1) add('its', 1e-6); });
const heavy = () => { const { own, old, its, ...rest } = did; void old; if (own && its) rest['the ball both ways'] = 1; return rest; };

/* ---- The thread that grows, by the sky's clock: its first world to practise on a second after it was started, an air 6.6 seconds after it was asked (the laptop's). One is really grown; for the others that one stands in. */
const bytes = (v, moved, seen = new Set()) => { if (v === null || typeof v !== 'object' || seen.has(v)) return 0; seen.add(v); if (ArrayBuffer.isView(v)) return moved.has(v.buffer) ? 0 : v.byteLength; return Object.values(v).reduce((n, one) => n + bytes(one, moved, seen), 0); };
let clock = 0, grown = null, job = null, most = 0; const said = [], asks = [];
const growOne = (asked) => { if (grown === null) { let kitOf = null; const hand = HAND.gasHand((m) => { if (m.key !== 'practice') grown = m; }, (m) => (kitOf = m)); hand.take(asked); while (hand.goOn()); grown.kitOf = kitOf; } return grown; };
HELP.gasThread.start = () => {
  const it = { onmessage: null, terminate() { job = null; it.gone = true; }, postMessage(asked) { asks.push(asked === null ? null : asked.key); if (asked === null) { job = null; return; }
    // (Before this lane it kept a line: every one asked for was at work.)
    const waits = job !== null && AHEAD === null ? job.line + 1 : 1; most = Math.max(most, waits);
    if (AHEAD === null && job !== null) { job.line = waits; return; }
    job = { asked, due: clock + 6.6 * SECOND, line: waits }; const one = growOne(asked); if (one.kitOf && !it.kit) { it.kit = true; said.push({ due: clock + SECOND, made: one.kitOf, it }); } } };
  it.say = (made) => { const moved = new Set(HAND.movesOf ? HAND.movesOf(made).map((m) => m) : [made.air.cells.buffer, made.whole.buffer]), copied = bytes(made, moved) / 1e6; if (copied > 0.2) add('copies made of what came', copied); it.onmessage?.({ data: made }); };
  helper = it; return it;
};
let helper = null;
const threads = (state) => { while (said.length > 0 && said[0].due <= clock) { const one = said.shift(); if (!one.it.gone) one.it.say(one.made); } if (job !== null && job.due <= clock) { const { asked } = job; job = null; const { kitOf, ...one } = grown; void kitOf; helper.say({ ...one, key: asked.key }); } aside = true; stand(state); aside = false; };
const start = RINGS.ringThread.start; RINGS.ringThread.start = () => { const it = start(), post = it.postMessage; it.postMessage = (m, t) => { if ('air' in m) add('a thread told a world'); const was = aside; aside = true; post(m, t); aside = was; }; return it; };

const w = P.open(W, H), px = new Uint32Array(W * H);
const pic = (state) => { did = {}; clock += 1; threads(state); world.run(w, state, 1); SEE.seeThrough(w.values); px.fill(0); engine.render(state, w.values, px, kit.palette, w.env); SEE.seeThrough(null); return heavy(); };
const must = (n, ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${n}: ${what}`); process.exit(ok ? 0 : 1); };
const state = w.make(); for (let n = 0; n < 20; n += 1) pic(state);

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
