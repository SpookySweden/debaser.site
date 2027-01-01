/*
 * ONE PICTURE IN HAND (`app/lib/backdrops/in-hand.ts`, `backdrop-shower.worker.ts`, `backdrop.worker.ts`, `CanvasBackdrop.tsx`), with no browser.
 *   1 at rest: one new picture at every beat, each of its own beat's moment, never an older one after a newer, the world as far on as the clock; on screens of 59.94, 60 and 144 beats, with beats that come early and late
 *   2 of long pictures now and then fewer than half as many beats pass with nothing new as today; with quick ones none
 *   3 the hand: wherever in a beat it acts, the first picture that knows of it is seen no later than today, and nothing made before it is seen after it
 *   5 a hand that stops and starts: nothing new at no beat, and the moment that is seen goes on by one beat each time, in hand or not
 *   6 the computer's clock set back an hour: pictures go on within three beats
 *   4 the thread's own file, OMEGA's engine: asked for the same moments it makes the same cells with one in hand as without, and with each picture go the words and marks of that picture
 * Run: node Temp/check-omega-in-hand.cjs [--only 1,2] [--plants [names]] (each planted fault must be caught)
 */
'use strict';
const assert = require('node:assert/strict'), path = require('node:path'), { spawn } = require('node:child_process');
const L = require('./THE-VIEW/load.cjs');
const RULES = 'in-hand.ts', WORK = 'backdrop.worker.ts';
const PLANTS = {
  hair: ['1', RULES, 'picture.due <= now || picture.due <= heard + SLACK) {', 'picture.due <= now + SLACK) {'],
  fast: ['1', RULES, '(on(slot) < 0.25 ? 0 : Math.max(', '(on(slot) < -9 ? 0 : Math.max('],
  owing: ['3', RULES, 'if (pace.beat === beat) return null;', 'if (pace.slot > beat - pace.period / 2) return null;'],
  kept: ['3', RULES, '  if (!rest) {', '  if (Number.isNaN(beat)) {'],
  today: ['2', RULES, 'slot <= beat + STEP + SLACK; slot', 'slot <= beat + SLACK; slot'],
  farther: ['3', RULES, 'slot <= beat + STEP + SLACK; slot', 'slot <= beat + 4 * STEP + SLACK; slot'],
  skips: ['3', RULES, 'const slot = Math.max(beat, pace.slot);', 'const slot = Math.max(beat, pace.slot + pace.period);'],
  back: ['6', RULES, 'pace.slot > beat + 1000', 'pace.slot > beat + 1e12'],
  stands: ['6', RULES, 'told > now + 1000 ? now : ', ''],
  clock: ['4', WORK, '(told = onward(told, message.due))', 'Date.now()'],
  words: ['4', WORK, 'told: drawn }', 'told: (globalThis as any).BEFORE ?? drawn }'],
};
const argv = process.argv.slice(2), arg = (n) => { const i = argv.indexOf(n); return i < 0 ? null : (argv[i + 1] ?? ''); }, plant = PLANTS[arg('--plant')] ?? null;
const put = (file, text) => { if (!plant || path.basename(file) !== plant[1]) return text; const parts = text.replace(/\r\n/g, '\n').split(plant[2]); if (parts.length !== 2) throw new Error(`the fault's place is there ${parts.length - 1} times`); let out = parts.join(plant[3]); if (arg('--plant') === 'words') out = out.replace("        say({ type: 'made' });", "        (globalThis as any).BEFORE = drawn;\n        say({ type: 'made' });"); return out; };
const world = () => L.engine((file, text) => put(file, text));
const random = L.random, STEP = 1000 / 60;

/** A screen, a page and a thread in one line of events. `cost(k)`: how long the k-th picture takes; `hands`: when somebody rolls. Says each picture that was seen: at which beat, of which moment, which hands it knows of. */
function ride({ R, hand, beats, every = STEP, jitter = 0, cost, hands = [], seed = 1 }) {
  const rnd = random(seed), seen = [], at = Array.from({ length: beats }, (_, k) => 1000 + k * every + 0.01 + rnd() * 2 * jitter); // (The page hears of a beat a little after it, now more, now less; never before.)
  // (A picture put on the canvas is seen from the next beat of the screen on.)
  const sight = (now) => { for (let k = Math.max(0, Math.floor((now - 1000) / every) - 2); k < beats; k += 1) if (1000 + k * every >= now) return k; return beats; };
  const pace = R.newPace(), todo = []; let free = 0, made = 0, owed = STEP, last = at[0], /* (Both ways begin with a picture at the first beat.) */ world = 0, lastHand = -1e9, count = 0, beatNow = at[0];
  const shower = R.makeShower((p) => seen.push({ ...p, shown: p.now(), beat: sight(p.now()) }), () => {}); let clock = 0; const now = () => clock;
  const put = (when, what) => { let i = todo.length; while (i > 0 && todo[i - 1].when > when) i -= 1; todo.splice(i, 0, { when, what }); };
  const work = (asked) => { assert.ok(made < beats * 3, 'pictures without end'); const from = clock + 0.2, done = from + cost(made); made += 1; world += asked.steps; const one = { due: asked.due, steps: asked.steps, world, from, knows: hands.filter((t) => t < clock).length, now }; free = done; count += 1; put(done, () => { count -= 1; if (hand) { put(clock + 0.2, () => shower.came(one, clock)); ask(true); } else seen.push({ ...one, shown: clock, beat: sight(clock) }); }); };
  for (let k = 0; hand && k < 12; k += 1) R.beatAt(pace, 0, every + (rnd() - 0.5) * jitter);
  const ask = (again) => { if (count > 0) return; const rest = clock - lastHand > R.REST_MS; if (again && !rest) return; const asked = R.nextPicture(pace, beatNow, rest); if (asked) work(asked); };
  for (const t of hands) put(t, () => { lastHand = t; });
  at.forEach((t) => put(t, () => {
    if (hand) { R.beatAt(pace, beatNow, t); beatNow = t; shower.beat(clock); ask(false); return; }
    owed += Math.min(250, t - last); last = t; if (owed < STEP) return; if (count > 0) { owed = Math.min(owed, 3 * STEP); return; } const steps = Math.min(3, Math.floor(owed / STEP)); owed = Math.min(STEP, owed - steps * STEP); work({ due: t, steps });
  }));
  while (todo.length) { const next = todo.shift(); clock = Math.max(clock, next.when); next.what(); }
  return { seen, at };
}
/** Beats with nothing new to see, of those from the 30th on. */
const empty = ({ seen }, beats, from = 30, each = 1) => { const has = new Set(seen.map((p) => p.beat)); let n = 0; for (let k = from; k < beats - 3; k += each) { let any = false; for (let j = 0; j < each; j += 1) any ||= has.has(k + j); if (!any) n += 1; } return n; };
const claims = {
  1() {
    const R = world().lib(RULES), told = [];
    for (const [every, jitter, each] of [[1000 / 59.94, 0.4, 1], [STEP, 0, 1], [STEP, 1.5, 1], [1000 / 72, 0.3, 1]]) for (const ms of [3, 9, 13.5]) {
      const beats = each === 1 ? 1200 : 2800, r = ride({ R, hand: true, beats, every, jitter, cost: () => ms, seed: 5 }), { seen } = r, name = `${(1000 / every).toFixed(2)} beats a second, pictures of ${ms} ms`;
      /* (A world of 60 steps a second has nothing new at 12 beats of 72.) */ assert.ok(empty(r, beats, 60, each) <= (every > 16 ? 0 : beats * (1 - 60 / 72) * 1.03), `${name}: ${empty(r, beats, 60, each)} beats with nothing new`);
      for (let i = 1; i < seen.length; i += 1) { assert.ok(seen[i].due >= seen[i - 1].due, `${name}: picture ${i} is of an older moment than the one before`); assert.ok(seen[i].shown >= seen[i].due - 4.5, `${name}: picture ${i} was shown ${(seen[i].due - seen[i].shown).toFixed(1)} ms before its beat`); }
      const way = seen[seen.length - 1].due - seen[60].due, steps = seen[seen.length - 1].world - seen[60].world; assert.ok(Math.abs(way / STEP - steps) <= Math.max(2, steps * 0.02), `${name}: the clock went ${(way / STEP).toFixed(1)} steps, the world ${steps}`);
      const pairs = new Map(); for (const p of seen.slice(60)) pairs.set(p.beat, (pairs.get(p.beat) ?? 0) + 1); assert.ok([...pairs.values()].filter((n) => n > 1).length <= 2, `${name}: ${[...pairs.values()].filter((n) => n > 1).length} beats with two pictures`); told.push(seen.length);
    }
    return `${told.length} rides of a screen, ${told.reduce((a, b) => a + b, 0)} pictures: one a beat, each in its slot, the world with the clock`;
  },
  2() {
    const R = world().lib(RULES), said = [];
    for (const [name, long, often] of [['one in ten of 25 ms', 25, 10], ['one in five of 20 ms', 20, 5], ['one in thirty of 30 ms', 30, 30]]) {
      const beats = 2400, cost = (k) => (k % often === often - 1 ? long : 11), [was, is] = [false, true].map((hand) => empty(ride({ R, hand, beats, jitter: 0.3, cost, seed: 9 }), beats));
      assert.ok(was > beats / often / 2, `${name}: today only ${was} beats with nothing new`); assert.ok(is * 2 < was, `${name}: ${is} beats with nothing new, today ${was}`); said.push(`${name}: ${was} to ${is}`);
    }
    return `beats with nothing new of 2,400: ${said.join('; ')}`;
  },
  3() {
    const R = world().lib(RULES); let later = 0, edge = 0, sooner = 0, n = 0, worst = 0;
    for (let k = 0; k < 400; k += 1) {
      const quick = k % 5 === 4, every = quick ? 1000 / 72 : STEP, rnd = random(100 + k), ms = [6, 9, 12, 14][k % 4], beats = quick ? 170 : 140, first = 1000 + 90 * STEP + rnd() * 3 * STEP, hands = [first, first + 40, first + 95], cost = () => ms;
      const [was, is] = [false, true].map((hand) => ride({ R, hand, beats, every, jitter: 0.3, cost, hands, seed: 3 + k }).seen);
      for (let h = 1; h <= hands.length; h += 1) { const [a, b] = [was, is].map((seen) => Math.min(...seen.filter((p) => p.knows >= h).map((p) => p.beat))); n += 1; if (b > a) { if (quick) edge += 1; else later += 1; } if (b < a) sooner += 1; worst = Math.max(worst, b - a); }
      const known = is.findIndex((p) => p.knows >= 1); for (const p of is.slice(known)) assert.ok(p.knows >= 1, `ride ${k}: a picture from before the hand is seen after one that knows of it`);
      // (Once the hand acts each is seen when it is made, or in its slot if that is still to come.)
      for (const p of is.filter((one) => one.knows >= 1 && one.from < hands[2] + 200)) assert.ok(p.shown <= Math.max(p.from + ms, p.due) + 1, `ride ${k}: under the hand a picture waited ${(p.shown - Math.max(p.from + ms, p.due)).toFixed(1)} ms`);
    }
    assert.ok(later === 0, `${later} of ${n} answers are seen later than today (${worst} beats at the most)`);
    // (Handing a picture to the one who shows takes some 0.2 ms: one that is done in just that moment misses its beat. At 72 beats, where pictures of 14 ms fill a beat, that happens.)
    assert.ok(edge <= (n / 5) * 0.1, `on a screen of 72 beats ${edge} of ${n / 5} answers are seen later than today`); return `${n} rolls anywhere in a beat: at 60 none answered later than today; on a screen of 72 beats ${edge} of ${n / 5}, by the handing over; ${sooner} sooner`;
  },
  6() {
    // (Page and shower by hand: the wall's clock goes back between two beats, one picture waiting.)
    const R = world().lib(RULES), pace = R.newPace(), shown = [], shower = R.makeShower((p) => shown.push(p), () => {}); let wall = 5e6, got = -1;
    for (let k = 0; k < 60; k += 1) {
      wall += STEP; if (k === 30) { got = shown.length; wall -= 3_600_000; } shower.beat(wall); let asked = R.nextPicture(pace, wall, true); for (let n = 0; asked && n < 2; n += 1) { shower.came({ due: asked.due }, wall + 8 + n); asked = n === 0 ? R.nextPicture(pace, wall, true) : null; }
      if (k === 33) assert.ok(shown.length > got, 'the clock was set back: three beats with nothing new');
    }
    assert.ok(R.onward(1000, 990) === 1000 && R.onward(1000, 1010) === 1010, 'the sky\'s clock runs back by a beat'); assert.ok(R.onward(5e6, 5e6 - 3_600_000) === 5e6 - 3_600_000, 'the sky\'s clock stands still till the computer\'s has come to it again');
    assert.ok(shown.length - got >= 26, `after the clock was set back ${shown.length - got} pictures in 30 beats`); return `set back an hour: ${shown.length - got} pictures in the 30 beats after`;
  },
  5() {
    const R = world().lib(RULES), said = [], sum = [0, 0], jumps = [0, 0]; let beatsIn = 0;
    for (const ms of [6, 11, 14]) for (let k = 0; k < 20; k += 1) {
      // (A hand that moves for a while, rests for a while, and so on.)
      const rnd = random(700 + k), hands = [], beats = 900; for (let t = 1000 + 40 * STEP; t < 1000 + (beats - 60) * STEP;) { const till = t + 100 + rnd() * 700; for (; t < till; t += 9 + rnd() * 20) hands.push(t); t += 320 + rnd() * 900; }
      beatsIn += beats - 33;
      [false, true].forEach((hand, w) => {
        const r = ride({ R, hand, beats, jitter: 0.3, cost: () => ms, hands, seed: 40 + k }), last = new Map(); for (const p of r.seen) last.set(p.beat, p); let was = null;
        for (let b = 30; b < beats - 3; b += 1) { const p = last.get(b); if (!p) { sum[w] += 1; continue; } if (was !== null && Math.abs((p.due - was.due) / STEP - (b - was.b)) > 0.5) jumps[w] += 1; was = { due: p.due, b }; }
      });
    }
    assert.ok(sum[1] === 0, `a hand that stops and starts: ${sum[1]} beats with nothing new (without one in hand ${sum[0]})`); assert.ok(jumps[1] === 0, `a hand that stops and starts: ${jumps[1]} jumps of the clock on the screen`); return `a hand that stops and starts, ${beatsIn} beats: none with nothing new, and the moment on the screen goes on by one beat each time (without one in hand: ${sum[0]} and ${jumps[0]})`;
  },
  async 4() {
    const own = world(), replies = [], ports = []; const { clock } = own; clock.now = own.moment(505, 0.55, 10);
    class Canvas { constructor(w, h) { [this.width, this.height] = [w, h]; } getContext() { return { createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }), putImageData: (image) => { this.last = Buffer.from(image.data.buffer).toString('latin1'); }, drawImage() {}, imageSmoothingEnabled: true }; } }
    Object.assign(globalThis, { OffscreenCanvas: Canvas, ImageData: class { constructor(data, w, h) { Object.assign(this, { data, width: w, height: h }); } }, self: { postMessage: (m) => replies.push(m) } });
    const crypto = require('node:crypto'), sha = (b) => crypto.createHash('sha1').update(Buffer.from(b)).digest('hex'), [w, h] = [300, 162], values = own.values({ minutes: 10, pointer: 'ignore' });
    const runs = [];
    for (const hand of [false, true]) {
      // (A thread of its own each: the file is read afresh.)
      const mine = world(), start = mine.moment(505, 0.55, 10), sim = mine.lib('cyclical/sim.ts'); mine.lib('cyclical/threads-helper.ts').threadsThread.on = false;
      let real = start; sim.CYCLICAL_CLOCK.now = () => real; mine.lib(WORK); const thread = (m) => globalThis.self.onmessage({ data: m }), canvas = new Canvas(w, h), out = []; replies.length = 0;
      const port = { postMessage: (m) => { if (m.type === 'picture') { ports.push(m); out.push({ cells: sha(m.buffer), told: JSON.stringify([m.told.meters, m.told.marks ?? null]) }); port.onmessage?.({ data: { buffer: new ArrayBuffer(m.buffer.byteLength) } }); } } };
      const dateNow = Date.now; Date.now = () => real; const rnd = Math.random; Math.random = random(11);
      try {
        thread({ type: 'init', engine: 'cyclical', ...(hand ? { hand: port } : { canvas }), w, h, values, solids: [], palette: mine.palette, ground: 0 }); if (!hand) sim.CYCLICAL_CLOCK.now = () => real;
        for (let k = 0; k < 150; k += 1) {
          const due = start + k * STEP; real = hand ? due - 14 : due; if (k === 60) thread({ type: 'action', name: 'wheel-in' }); if (k === 110) thread({ type: 'action', name: 'survey' });
          thread({ type: 'step', steps: 1, pointer: null, meters: k % 5 === 0, due: hand ? due : undefined }); const failed = replies.find((m) => m.type === 'failed'); assert.ok(!failed, `the thread gave up: ${failed?.message}`);
          if (!hand) { const drawn = replies.filter((m) => m.type === 'drawn').pop(); out.push({ cells: sha(Buffer.from(canvas.last, 'latin1')), told: JSON.stringify([drawn.meters, drawn.marks ?? null]) }); }
        }
      } finally { Date.now = dateNow; Math.random = rnd; }
      if (hand) assert.equal(replies.filter((m) => m.type === 'made').length, 150, 'made is not said once a picture'); runs.push(out);
    }
    const [a, b] = runs; assert.equal(b.length, a.length); assert.ok(new Set(a.map((p) => p.cells)).size > 100, 'the pictures hardly change'); for (let k = 0; k < a.length; k += 1) { assert.equal(b[k].cells, a[k].cells, `picture ${k}: other cells`); assert.equal(b[k].told, a[k].told, `picture ${k}: another's words`); }
    return `${a.length} pictures, rolled in and out of the map: the same cells, each with its own words`;
  },
};
const child = (args) => new Promise((done) => { const c = spawn(process.execPath, [__filename, ...args]); let out = ''; c.stdout.on('data', (d) => (out += d)); c.stderr.on('data', (d) => (out += d)); c.on('close', (code) => done({ code, out })); });
(async () => {
  if (argv.includes('--plants')) { const names = (arg('--plants') || Object.keys(PLANTS).join(',')).split(','); let missed = 0; const lane = async () => { while (names.length) { const name = names.shift(), { code, out } = await child(['--plant', name, '--only', PLANTS[name][0]]), why = out.match(/^RED.*$/m); if (code === 0 || !why) missed += 1; console.log(`${code !== 0 && why ? 'caught' : 'MISSED'} ${name}: ${(why?.[0] ?? out.trim().split('\n').slice(-2).join(' | ')).slice(0, 200)}`); } }; await Promise.all([lane(), lane(), lane(), lane()]); process.exit(missed ? 1 : 0); }
  let red = 0; for (const n of (arg('--only') ?? Object.keys(claims).join(',')).split(',')) { try { console.log(`ok  ${n}: ${await claims[n]()}`); } catch (e) { red += 1; console.log(`RED ${n}: ${e.code === 'ERR_ASSERTION' ? e.message.split('\n')[0] : e.stack.split('\n').slice(0, 4).join(' | ')}`); } } process.exit(red ? 1 : 0);
})();
