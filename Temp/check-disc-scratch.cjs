/**
 * THE DISC's scratch (docs/disc.md, "The scratch"): what a hand means to the song, and what the needle makes of it. No browser, no sound card.
 *
 * Steps (above the fold, because `run-checks.cjs` only reads the first 20 lines for these):
 *   npx tsc app/lib/disc/hand.ts app/lib/disc/video-song.ts app/lib/disc/spin.ts app/lib/disc/geometry.ts --rootDir app --outDir Temp/disc-scratch-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --strict
 *
 * What it holds:
 *   1. the record: back and forth is one turn of the record a turn, on and on the same way runs through the song; a flick is told from a scratch;
 *   2. the words: one swipe changes one record, always at rest on one;
 *   3. the needle, the real file the site serves, run on a tone: at the record's own speed it sounds as the song does, backwards it goes back through
 *      it, held still it is silent, let go it comes back to speed from there; it never jumps, and it is where the finger is;
 *   4. the ring gives back what was heard; the plate of our own sounds only under a hand;
 *   5. a video's sound comes in slices and is joined as it was, or not at all; its player's clock is right between two of its words;
 *   6. it is off unless the tab was opened with ?alive=1.
 */
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { MODULE_STEP } = require('./disc-scratch-out/lib/disc/geometry.js');
const { Hand, PLATTER_SPEED, songPlace, TURN_SECONDS } = require('./disc-scratch-out/lib/disc/hand.js');
const { fetchVideoSong, VideoClock } = require('./disc-scratch-out/lib/disc/video-song.js');
const { RECORD_FRICTION, Spin } = require('./disc-scratch-out/lib/disc/spin.js');

const ROOT = path.join(__dirname, '..');
let passed = 0;
const failed = [];
function check(name, run) {
  try {
    run();
    passed += 1;
    console.log(`  ok  ${name}`);
  } catch (error) {
    failed.push(name);
    console.log(`  FAIL  ${name}\n        ${error.message}`);
  }
}

/** A hand that follows `angleAt(ms)` for `ms`, a move every 8 ms, lifted `rest` ms after the last. */
function moved(angleAt, ms, rest = 0, [across, down] = [0, 0]) {
  const hand = new Hand(angleAt(0), 0);
  let t = 8;
  for (; t <= ms; t += 8) hand.move(angleAt(t), t);
  hand.lift(t - 8 + rest, across, down);
  return hand;
}

check('the hand has the song from its first move: back and forth ends where it began, half a turn back is nine tenths of a second', () => {
  const back = moved((t) => -Math.PI * Math.min(1, t / 400), 500);
  assert.ok(Math.abs(back.by + TURN_SECONDS / 2) < 1e-6, `half a turn back: ${back.by}`);
  const rub = moved((t) => 0.6 * Math.sin((t / 1000) * Math.PI * 4), 1000);
  assert.ok(Math.abs(rub.by) < 1e-6, `to and fro: ${rub.by}`);
  assert.ok(rub.turns >= 3, `${rub.turns} turns round`);
  assert.equal(moved((t) => (1.5 * t) / 1000 + 0.02 * Math.sin(t / 9), 600).turns, 0, 'a shaking finger turns nothing round');
});

check('a flick is quick, short and one way: to the left the next, to the right the one before, above the label and under it', () => {
  // (Above the label a thumb going left turns the record against the clock, under it with it.)
  for (const px of [1200, 1800, 3000]) for (const half of [1, -1]) for (const way of [1, -1]) assert.equal(moved((t) => (-way * half * (px / 225) * t) / 1000, 120, 0, [-way * px * 0.12, 20]).flick, way, `${px} px/s`);
  assert.equal(moved((t) => (-8 * t) / 1000, 120, 0, [10, 200]).flick, 1, 'down the left side, as the left above');
  // As a thumb does it: slowly off, quickest at the end.
  assert.equal(moved((t) => 0.9 * (t / 200) ** 2, 200, 0, [200, 0]).flick, -1, 'gathering speed');
});

check('and a scratch is none of these', () => {
  const none = (name, hand) => assert.equal(hand.flick, 0, name);
  none('back and forth, lifted at full speed', moved((t) => 0.35 * Math.sin((t / 1000) * Math.PI * 2 * 4), 250));
  none('a stroke that stays on the record', moved((t) => (8 * t) / 1000, 480));
  none('a quick stroke, held at its end', moved((t) => 0.9 * Math.min(1, t / 120), 120, 90));
  none('a calm turn', moved((t) => (2 * t) / 1000, 300));
  none('a twitch', moved((t) => (6 * t) / 1000, 32));
});

check('on and on the same way runs through the song, at most fifteen seconds a turn', () => {
  const turns = (many) => moved((t) => (Math.PI * 2 * t) / 1000, many * 1000).by;
  assert.ok(turns(0.75) < TURN_SECONDS, `${turns(0.75)}`);
  const late = turns(4) - turns(3);
  assert.ok(late > 14 && late <= 15.01, `a later turn: ${late}`);
});

check('the records of the crate: one swipe, one record; a short slow one stays', () => {
  /** A finger on the words at `px` a second for `ms`; a record is 526 pixels from the next on a phone 390 wide. */
  const swiped = (px, ms, start = 0) => {
    const spin = new Spin(MODULE_STEP, RECORD_FRICTION, null, start);
    spin.hold(0, 0);
    let t = 0;
    for (; t <= ms; t += 8) spin.move((((px * t) / 1000) / 526) * MODULE_STEP, t);
    spin.releaseOne(t - 8, false);
    const felt = [];
    let frames = 0;
    for (; spin.moving && frames < 600; frames += 1) spin.pass(1 / 60, (event) => felt.push(event));
    assert.ok(spin.mode === 'rest' && frames < 75 && Math.abs(spin.angle + spin.target * MODULE_STEP) < 1e-9, `${px}: ${frames} pictures`);
    assert.equal(felt.filter((each) => each === 'land').length, 1, `${px}: lands once`);
    return spin.target;
  };
  for (const px of [700, 1500, 4000]) {
    assert.equal(swiped(-px, 120), 1, `${px} to the left`);
    assert.equal(swiped(px, 120), -1, `${px} to the right`);
  }
  assert.equal(swiped(-3000, 120, 7), 8, 'round and round');
  assert.equal(swiped(-250, 800), 1, 'pulled over slowly');
  assert.equal(swiped(-60, 400), 0, 'hardly moved');
});

check('the song goes on inside itself', () => {
  assert.equal(songPlace(2, -9, 100), 0);
  assert.equal(songPlace(98, 9, 100), 99.5);
  assert.equal(songPlace(10, 2, 0), 12);
});

// ---------------------------------------------------------------------------------------------- the needle

const RATE = 48000;
const BLOCK = 128;
function needle() {
  let Made = null;
  const box = {
    sampleRate: RATE,
    currentTime: 0,
    AudioWorkletProcessor: class { constructor() { this.port = { postMessage: (word) => box.said.push(word), onmessage: null }; } },
    registerProcessor: (_, made) => { Made = made; },
    said: [],
    Float32Array, Math,
  };
  vm.runInNewContext(readFileSync(path.join(ROOT, 'public/disc-scratch.js'), 'utf8'), box);
  const one = new Made();
  const tell = (word) => one.port.onmessage({ data: word });
  /** `ms` of sound; `input(i)` is what the element plays meanwhile, `each(ms)` is called at every block. */
  const run = (ms, each = () => undefined, input = null) => {
    const blocks = Math.round((ms / 1000) * RATE / BLOCK);
    const out = new Float32Array(blocks * BLOCK);
    for (let b = 0; b < blocks; b += 1) {
      each((b * BLOCK * 1000) / RATE);
      const made = [new Float32Array(BLOCK), new Float32Array(BLOCK)];
      const given = input === null ? [] : [Float32Array.from({ length: BLOCK }, (_, i) => input(b * BLOCK + i))];
      one.process([given], [made]);
      box.currentTime += BLOCK / RATE;
      out.set(made[0], b * BLOCK);
    }
    return out;
  };
  return { one, tell, run, said: box.said };
}
/** A song whose pitch says where in it one is: 300 Hz at its start, 100 Hz more every second. */
const KEPT = 32000;
const pitchAt = (seconds) => 300 + 100 * seconds;
const SONG = Int16Array.from({ length: KEPT * 12 }, (_, i) => { const t = i / KEPT; return 16000 * Math.sin(2 * Math.PI * (300 * t + 50 * t * t)); });
const rms = (data) => Math.sqrt(data.reduce((sum, x) => sum + x * x, 0) / data.length);
/** The pitch of a piece of sound, by how often it crosses nothing upwards. */
function pitch(data) {
  let first = -1;
  let last = -1;
  let many = 0;
  for (let i = 1; i < data.length; i += 1) if (data[i - 1] < 0 && data[i] >= 0) {
    const at = i - 1 + data[i - 1] / (data[i - 1] - data[i]);
    if (first < 0) first = at;
    else many += 1;
    last = at;
  }
  return many === 0 ? 0 : (many * RATE) / (last - first);
}
const jump = (data) => data.reduce((most, x, i) => (i === 0 ? 0 : Math.max(most, Math.abs(x - data[i - 1]))), 0);
/** The hand's seconds of song at each time, told 60 times a second as a browser does. */
function hold(from, byAt, ms, source = 'song') {
  const made = needle();
  made.tell({ do: 'song', data: SONG, rate: KEPT });
  made.tell({ do: 'take', from: source, at: from, gain: 1 });
  const lead = made.run(60);
  made.tell({ do: 'grip', at: from + 0.06 });
  let told = -1;
  const sound = made.run(ms, (t) => {
    const n = Math.floor(t / 16.67);
    if (n !== told) { told = n; made.tell({ do: 'to', by: byAt(t), over: 0.0167 }); }
  });
  return { ...made, lead, sound };
}

check("at the record's own speed it sounds as the song does", () => {
  const { sound, lead } = hold(4, (t) => t / 1000, 600);
  const heard = pitch(sound.subarray(RATE * 0.3, RATE * 0.5));
  assert.ok(Math.abs(heard - pitchAt(4.46)) < 12, `${heard.toFixed(1)} Hz, the song has ${pitchAt(4.46)}`);
  assert.ok(rms(lead.subarray(RATE * 0.03)) > 0.3, 'taken over from the element at once');
  assert.ok(Math.abs(PLATTER_SPEED * TURN_SECONDS - Math.PI * 2) < 1e-9);
});

check('backwards it goes back through the song, twice as quick it is twice as high', () => {
  const back = hold(6, (t) => -t / 1000, 1000).sound;
  const early = pitch(back.subarray(RATE * 0.2, RATE * 0.3));
  const later = pitch(back.subarray(RATE * 0.8, RATE * 0.9));
  assert.ok(early - later > 45 && early - later < 75, `falls from ${early.toFixed(0)} to ${later.toFixed(0)}`);
  const twice = pitch(hold(4, (t) => t / 500, 500).sound.subarray(RATE * 0.3, RATE * 0.4));
  assert.ok(Math.abs(twice - 2 * pitchAt(4.76)) < 40, `${twice.toFixed(0)}`);
});

check('it is where the finger is, and never jumps', () => {
  const at = (t) => 0.3 * Math.sin((t / 1000) * Math.PI * 2 * 3);
  const made = hold(5, at, 1500);
  const off = made.said.filter((word) => word.at > 0.2).map((word) => Math.min(...[20, 25, 30, 35].map((late) => Math.abs(word.pos - 5.06 - at((word.at - 0.06) * 1000 - late)))));
  assert.ok(off.length > 50 && Math.max(...off) < 0.02, `${(Math.max(...off) * 1000).toFixed(1)} ms of the song`);
  // The song itself, a little louder when quick, moves by no more than this from one sample to the next at the quickest the needle went.
  const fastest = Math.max(...made.said.map((word) => Math.abs(word.rate)));
  const most = 0.5 * 1.2 * 2 * Math.PI * ((pitchAt(5.4) * fastest) / RATE) + 0.04;
  assert.ok(fastest < 7.5 && jump(made.sound) < most, `${jump(made.sound)} against ${most}, at ${fastest} times`);
});

check('held still it is silent; let go it comes back to speed from there', () => {
  const made = hold(3, () => 0, 400);
  assert.ok(rms(made.sound.subarray(RATE * 0.2)) < 0.004, `${rms(made.sound.subarray(RATE * 0.2))}`);
  made.tell({ do: 'go', rate: -3 });
  const after = made.run(1200);
  const end = made.said[made.said.length - 1];
  // Four of its own speed away, taken up in 0.11 s: so much less song has gone by.
  assert.ok(Math.abs(end.pos - (3.06 + 1.2 - 4 * 0.11)) < 0.03 && Math.abs(end.rate - 1) < 0.001, JSON.stringify(end));
  assert.ok(Math.abs(pitch(after.subarray(RATE * 1.0)) - pitchAt(end.pos - 0.1)) < 15);
  made.tell({ do: 'up', fade: 0.03 });
  made.run(400);
  assert.equal(rms(made.run(50)), 0, 'and then it is out of the way');
});

check('the ring gives back what was heard', () => {
  const made = needle();
  made.tell({ do: 'ring', keep: true });
  const plays = (from) => (i) => { const t = from + i / RATE; return 0.5 * Math.sin(2 * Math.PI * (300 * t + 50 * t * t)); };
  made.run(3000, undefined, plays(0));
  made.tell({ do: 'take', from: 'ring', at: 3, gain: 1 });
  made.tell({ do: 'grip', at: 3 });
  let n = -1;
  const sound = made.run(1000, (t) => { const k = Math.floor(t / 16.67); if (k !== n) { n = k; made.tell({ do: 'to', by: -t / 1000, over: 0.0167 }); } }, plays(3));
  assert.ok(Math.abs(pitch(sound.subarray(RATE * 0.8, RATE * 0.9)) - pitchAt(2.17)) < 15, `${pitch(sound.subarray(RATE * 0.8, RATE * 0.9))}`);
});

check('our own record sounds only under a hand, and the same each time', () => {
  const rub = (t) => 0.25 * Math.sin((t / 1000) * Math.PI * 2 * 3);
  const a = hold(5, rub, 800, 'plate');
  const b = hold(5, rub, 800, 'plate');
  assert.ok(rms(a.lead) < 0.002, 'silent before');
  assert.ok(rms(a.sound) > 0.04, `${rms(a.sound)}`);
  assert.deepEqual(a.sound, b.sound);
  a.tell({ do: 'go', rate: 1 });
  a.run(100);
  assert.ok(rms(a.run(100)) < 0.002, 'silent after');
});

check("a video's clock is right between two of its words, and starts anew when the video is sent elsewhere", () => {
  const clock = new VideoClock();
  assert.equal(clock.now(1), null);
  // Said every quarter of a second, and 10 to 60 ms on its way.
  const late = [0.03, 0.06, 0.01, 0.05, 0.04, 0.02];
  late.forEach((by, i) => clock.hear(20 + i * 0.25, 100 + i * 0.25 + by));
  assert.ok(clock.runs);
  assert.ok(Math.abs(clock.now(102) - (22 - 0.01)) < 0.001, `${clock.now(102)}`);
  clock.hear(60, 102);
  assert.ok(!clock.runs, 'one word from elsewhere is a place, not a clock');
  clock.hear(60, 102.2);
  clock.hear(60.02, 102.5);
  assert.ok(!clock.runs, 'it waits there for more of the video');
  clock.hear(60.27, 102.75);
  assert.ok(clock.runs && Math.abs(clock.now(103) - 60.52) < 0.03, `${clock.now(103)}`);
  clock.forget();
  assert.equal(clock.now(103), null);
});

check('off unless the tab was opened with ?alive=1', () => {
  const read = (file) => readFileSync(path.join(ROOT, file), 'utf8');
  assert.match(read('app/components/disc/DiscShell.tsx'), /\.\.\.\(discAlive\(\) \? \{ hand:/);
  assert.match(read('app/components/disc/DiscPlaying.tsx'), /heard: discAlive\(\) && scratch\.hold\(/);
  assert.equal((read('app/components/disc/use-scratch.ts').match(/if \(!alive\) return;/g) ?? []).length, 2);
});

/** A relay that gives `file` in slices of `size`; `odd` may change any of its answers. */
const relayOf = (file, size, odd = () => undefined) => {
  const asked = [];
  const ask = (address, given) => {
    const start = Number(/^bytes=(\d+)-$/.exec(given.headers.Range)[1]);
    asked.push(start);
    const end = Math.min(file.length, start + size) - 1;
    return Promise.resolve(odd(asked.length, start) ?? new Response(file.slice(start, end + 1), { status: 206, headers: { 'Content-Range': `bytes ${start}-${end}/${file.length}` } }));
  };
  return { asked, ask };
};
async function slices() {
  const file = Uint8Array.from({ length: 2500 }, (_, i) => (i * 7) % 251);
  const stop = new AbortController().signal;
  const get = async (size, odd) => {
    const relay = relayOf(file, size, odd);
    return { got: await fetchVideoSong('/relay', stop, relay.ask), asked: relay.asked };
  };
  const whole = await get(1000);
  const even = await get(1250);
  const no = (status) => () => new Response('no', { status });
  const refused = await get(1000, no(502));
  const halfway = await get(1000, (n) => (n === 2 ? no(429)() : undefined));
  const other = await get(1000, (n, start) => (n === 2 ? new Response(file.slice(start, start + 1000), { status: 206, headers: { 'Content-Range': `bytes ${start}-${start + 999}/2600` } }) : undefined));
  const huge = await get(1000, () => new Response(file.slice(0, 1000), { status: 206, headers: { 'Content-Range': 'bytes 0-999/90000000' } }));
  const empty = await get(1000, (n) => (n === 2 ? new Response(null, { status: 206, headers: { 'Content-Range': 'bytes 1000-1999/2500' } }) : undefined));
  check("a video's slices are joined as they were", () => {
    assert.deepEqual(new Uint8Array(whole.got), file);
    assert.deepEqual(whole.asked, [0, 1000, 2000]);
    assert.deepEqual(new Uint8Array(even.got), file);
    assert.deepEqual(even.asked, [0, 1250], 'and nothing is asked past the end');
  });
  check('refused, broken off, of another file, far too large or empty: nothing at all, and not asked again', () => {
    for (const each of [refused, halfway, other, huge, empty]) assert.equal(each.got, null);
    assert.deepEqual([refused, halfway, other, huge, empty].map((each) => each.asked.length), [1, 2, 2, 1, 2]);
  });
}

slices().then(() => {
  console.log(`${passed} passed${failed.length > 0 ? `, ${failed.length} FAILED: ${failed.join('; ')}` : ''}`);
  process.exit(failed.length > 0 ? 1 : 0);
});
