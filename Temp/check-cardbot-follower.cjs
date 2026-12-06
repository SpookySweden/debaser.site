/*
 * CARDBOT's log follower (SPEC-cardbot.md, push 2), offline: the line splitter, the follower against a folder made here
 * (Node, no browser), the match edges, the reader's loop on a clock this check moves, and LIVE's connection words.
 *   npx tsc app/lib/cardbot/live/lines.ts app/lib/cardbot/live/follower.ts app/lib/cardbot/live/match-edges.ts app/lib/cardbot/live/connection.ts app/lib/cardbot/live/reader.ts app/lib/cardbot/live/window.ts --rootDir app --outDir Temp/cardbot-live-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --lib es2020,dom
 *   node Temp/check-cardbot-follower.cjs
 *
 * - the CC0 fixture (hsreplay-test-data 186852_hearthstone_access_eoe.power.log) is the file its README names, byte for
 *   byte once line ends are counted as the source has them (git may store it with LF)
 * - lines: a piece may end anywhere, mid-line or inside one character's UTF-8 bytes, and the lines come out the same;
 *   CR LF and LF both end a line; NUL bytes are dropped, a run of them before a real line keeps the real line; a half
 *   line longer than any real one is thrown away, not kept growing
 * - the follower: the fixture appended in uneven pieces reads every line once, in a match midway, one finished match at
 *   the end; a half-written line waits for its end; a new launch folder starts again from its first byte; a log cut and
 *   restarted (shorter, or as long but with new first bytes) starts again; a stretch of NUL bytes; the game started after
 *   the app (nothing, then a folder with no Power.log, then the log); a read refused twice then allowed is tried again
 *   after 100 and 300 ms and nothing is lost, refused every time it gives up for the tick and the next tick reads it all;
 *   a snapshot the game wrote to during the read is read again; a folder the browser won't list says denied, one gone
 *   says gone; Power.log straight in the picked folder works
 * - memory (Add 1): a 200 MB log appended to over time holds at most one piece plus a half line at once (the largest
 *   string the follower kept), and still counts every match in it
 * - the reader's loop: ticks 5 s apart waiting and 1 s apart in a match; a folder change wakes it at once; woken only
 *   after 15 minutes it reads the whole match in one go and finds exactly one finished match (A1); a denied folder stops it
 * - the connection words: every state's line and key; NO NEW LOGS SINCE for a newest folder three days old after a
 *   quiet minute, not for one from today, not before the minute, not in a match (A7)
 * - the CARDBOT key (D1): inside the installed app (its own window, or one gone fullscreen that its run marked) it opens
 *   CARDBOT's own window; in a browser tab, and inside CARDBOT's window itself, it is a plain link
 */
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const OUT = path.join(__dirname, 'cardbot-live-out', 'lib', 'cardbot', 'live');
const { LineSplitter, MAX_LINE } = require(path.join(OUT, 'lines.js'));
const { LogFollower, CHUNK } = require(path.join(OUT, 'follower.js'));
const { MatchEdges, matchEdge } = require(path.join(OUT, 'match-edges.js'));
const { connectionWords, logsAreStale, launchStart, sizeWords } = require(path.join(OUT, 'connection.js'));
const { startReader, TICK_IN_MATCH, TICK_WAITING } = require(path.join(OUT, 'reader.js'));
const { opensOwnWindow, CARDBOT_FEATURES, CARDBOT_PATH } = require(path.join(OUT, 'window.js'));

let passed = 0;
const tests = [];
const test = (name, run) => tests.push([name, run]);

const FIXTURE = path.join(__dirname, '..', 'app', 'lib', 'cardbot', 'fixtures', '186852_hearthstone_access_eoe.power.log');
const FIXTURE_SHA = '9cce94df4b9acdf10f9cd19fff9717e791b661edcf77dbfaf2c1fe1e90d1376d';
const fixtureText = fs.readFileSync(FIXTURE, 'latin1');
const published = Buffer.from(fixtureText.replace(/\r?\n/g, '\r\n'), 'latin1');
// The published file stops without a line end after its last line; the game ends every line it writes, so what the tests
// write is the file with that one line end added (else the last line waits for its end forever, as it should).
const fixture = Buffer.concat([published, Buffer.from('\r\n')]);
const fixtureLines = fixtureText.split(/\r?\n/).filter((line) => line.length > 0);

/* A folder of the browser's kind, made here. A file's snapshot refuses a read once the file has changed, as Chrome does. */
const named = (name) => Object.assign(new Error(name), { name });
class FakeFile {
  constructor(name, bytes = Buffer.alloc(0)) {
    this.kind = 'file';
    this.name = name;
    this.bytes = bytes;
    this.version = 0;
    this.refuse = 0;
    this.writeDuringRead = null;
    this.snapshots = 0;
  }
  append(more) {
    this.bytes = Buffer.concat([this.bytes, Buffer.isBuffer(more) ? more : Buffer.from(more, 'utf8')]);
    this.version += 1;
  }
  replace(bytes) {
    this.bytes = Buffer.isBuffer(bytes) ? bytes : Buffer.from(bytes, 'utf8');
    this.version += 1;
  }
  async getFile() {
    this.snapshots += 1;
    const file = this;
    const taken = this.version;
    const bytes = this.bytes;
    return {
      size: bytes.length,
      slice(start, end) {
        return {
          async arrayBuffer() {
            if (file.refuse > 0) {
              file.refuse -= 1;
              throw named('NotReadableError');
            }
            if (file.writeDuringRead !== null) {
              const write = file.writeDuringRead;
              file.writeDuringRead = null;
              write();
            }
            if (file.version !== taken) throw named('NotReadableError');
            const piece = bytes.subarray(start, end);
            return piece.buffer.slice(piece.byteOffset, piece.byteOffset + piece.length);
          },
        };
      },
    };
  }
}
class FakeFolder {
  constructor(name) {
    this.kind = 'directory';
    this.name = name;
    this.children = new Map();
    this.deny = null;
  }
  folder(name) {
    if (!this.children.has(name)) this.children.set(name, new FakeFolder(name));
    return this.children.get(name);
  }
  file(name, bytes) {
    if (!this.children.has(name)) this.children.set(name, new FakeFile(name, bytes));
    return this.children.get(name);
  }
  async *values() {
    if (this.deny !== null) throw named(this.deny);
    yield* this.children.values();
  }
  async getDirectoryHandle(name) {
    const child = this.children.get(name);
    if (child === undefined) throw named('NotFoundError');
    if (child.kind !== 'directory') throw named('TypeMismatchError');
    return child;
  }
  async getFileHandle(name) {
    const child = this.children.get(name);
    if (child === undefined) throw named('NotFoundError');
    if (child.kind !== 'file') throw named('TypeMismatchError');
    return child;
  }
}

/** A follower that keeps its lines and match edges for the asserts, and never really waits. */
function follow(root, options = {}) {
  const lines = [];
  const edges = new MatchEdges();
  const waits = [];
  const follower = new LogFollower(
    root,
    (line) => {
      lines.push(line);
      edges.seen(line);
    },
    { onRestart: () => edges.restart(), wait: async (ms) => void waits.push(ms), ...options },
  );
  return { follower, lines, edges, waits };
}

/** A tiny repeatable random: the same uneven pieces every run. */
function random(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 2 ** 32;
  };
}

const LAUNCH_A = 'Hearthstone_2026_12_06_09_12_50';
const LAUNCH_B = 'Hearthstone_2026_12_06_18_40_02';

// ---------------------------------------------------------------- the fixture
test('the fixture is the CC0 file its README names, line ends as the source has them', () => {
  assert.equal(crypto.createHash('sha256').update(published).digest('hex'), FIXTURE_SHA);
  assert.equal(published.length, 445634);
  assert.equal(fixtureLines.length, 3664);
  const readme = fs.readFileSync(path.join(path.dirname(FIXTURE), 'README.md'), 'utf8');
  assert.match(readme, /186852_hearthstone_access_eoe\.power\.log/);
  assert.match(readme, new RegExp(FIXTURE_SHA));
  assert.match(readme, /CC0/);
});

// ---------------------------------------------------------------- lines
test('lines: a piece may end anywhere, even inside a character, and the lines come out the same', () => {
  const text = 'D 12:00:00 first café ☕ line\r\nsecond ✓ line\nthird 🂡\r\n';
  const bytes = Buffer.from(text, 'utf8');
  const expected = ['D 12:00:00 first café ☕ line', 'second ✓ line', 'third 🂡'];
  for (let a = 0; a <= bytes.length; a++) {
    for (let b = a; b <= bytes.length; b++) {
      const got = [];
      const splitter = new LineSplitter((line) => got.push(line));
      splitter.push(bytes.subarray(0, a));
      splitter.push(bytes.subarray(a, b));
      splitter.push(bytes.subarray(b));
      assert.deepEqual(got, expected, `cut at ${a} and ${b}`);
      assert.equal(splitter.waiting, '');
    }
  }
});

test('lines: a half line waits, and NUL bytes are dropped without losing the line after them', () => {
  const got = [];
  const splitter = new LineSplitter((line) => got.push(line));
  splitter.push(Buffer.from('one\n\0\0\0\n\0\0two\n'));
  assert.deepEqual(got, ['one', 'two']);
  splitter.push(Buffer.alloc(MAX_LINE * 3));
  splitter.push(Buffer.from('three\r\nfo'));
  assert.deepEqual(got, ['one', 'two', 'three']);
  assert.equal(splitter.waiting, 'fo');
  assert.equal(splitter.dropped, 0);
});

test('lines: a half line longer than any real line is thrown away, not kept growing', () => {
  const got = [];
  const splitter = new LineSplitter((line) => got.push(line));
  for (let i = 0; i < 5; i++) splitter.push(Buffer.alloc(MAX_LINE / 2, 'x'));
  assert.ok(splitter.waiting.length <= MAX_LINE, `kept ${splitter.waiting.length}`);
  assert.ok(splitter.dropped >= 1);
  splitter.push(Buffer.from('\nreal line\n'));
  assert.equal(got.at(-1), 'real line');
});

// ---------------------------------------------------------------- match edges
test('match edges: only GameState lines count, an end without a start is not a match', () => {
  assert.equal(matchEdge('D 16:54:53.5335830 GameState.DebugPrintPower() - CREATE_GAME'), 'start');
  assert.equal(matchEdge('D 16:54:53.5335830 PowerTaskList.DebugPrintPower() - CREATE_GAME'), null);
  assert.equal(matchEdge('D 16:59:00.0919938 GameState.DebugPrintPower() - TAG_CHANGE Entity=GameEntity tag=STATE value=COMPLETE'), 'end');
  assert.equal(matchEdge('D 16:59:00.0919938 GameState.DebugPrintPower() -     TAG_CHANGE Entity=GameEntity tag=STATE value=COMPLETE '), 'end');
  assert.equal(matchEdge('D 16:59:00.0919938 PowerTaskList.DebugPrintPower() -     TAG_CHANGE Entity=GameEntity tag=STATE value=COMPLETE'), null);
  assert.equal(matchEdge('D 16:59:00.0919938 GameState.DebugPrintPower() - TAG_CHANGE Entity=GameEntity tag=STATE value=RUNNING'), null);
  const edges = new MatchEdges();
  edges.seen('D 1 GameState.DebugPrintPower() - TAG_CHANGE Entity=GameEntity tag=STATE value=COMPLETE');
  assert.equal(edges.finished, 0);
  edges.seen('D 1 GameState.DebugPrintPower() - CREATE_GAME');
  edges.seen('D 2 GameState.DebugPrintPower() - CREATE_GAME');
  assert.equal(edges.finished, 0, 'a match left open by a new one is not finished');
  edges.seen('D 3 GameState.DebugPrintPower() - TAG_CHANGE Entity=GameEntity tag=STATE value=COMPLETE');
  assert.deepEqual([edges.started, edges.finished, edges.inMatch], [2, 1, false]);
});

// ---------------------------------------------------------------- the follower
test('follower: the fixture appended in uneven pieces reads every line once, one finished match', async () => {
  const root = new FakeFolder('Hearthstone-Logs');
  const log = root.folder(LAUNCH_A).file('Power.log');
  const { follower, lines, edges } = follow(root, { chunk: 4096 });
  const next = random(7);
  let at = 0;
  let sawMatch = false;
  while (at < fixture.length) {
    const size = 1 + Math.floor(next() * 20000);
    log.append(fixture.subarray(at, at + size));
    at += size;
    const done = await follower.tick();
    assert.equal(done.state.kind, 'reading');
    assert.equal(done.state.folder, LAUNCH_A);
    assert.equal(follower.offset, Math.min(at, fixture.length));
    if (edges.inMatch) sawMatch = true;
  }
  assert.deepEqual(lines, fixtureLines);
  assert.ok(sawMatch, 'in a match midway');
  assert.deepEqual([edges.inMatch, edges.finished], [false, 1]);
  const again = await follower.tick();
  assert.equal(again.read, 0);
  assert.equal(lines.length, fixtureLines.length);
});

test('follower: a half-written line waits for its end', async () => {
  const root = new FakeFolder('Hearthstone-Logs');
  const log = root.folder(LAUNCH_A).file('Power.log');
  const { follower, lines, edges } = follow(root);
  log.append('D 16:54:53.5335830 GameState.DebugPrintPower() - CREATE_G');
  await follower.tick();
  assert.deepEqual(lines, []);
  assert.equal(edges.inMatch, false);
  log.append('AME\r\n');
  await follower.tick();
  assert.deepEqual(lines, ['D 16:54:53.5335830 GameState.DebugPrintPower() - CREATE_GAME']);
  assert.equal(edges.inMatch, true);
});

test('follower: a new launch folder starts again from its first byte', async () => {
  const root = new FakeFolder('Hearthstone-Logs');
  root.folder(LAUNCH_A).file('Power.log', fixture.subarray(0, 50000));
  const { follower, lines, edges } = follow(root);
  await follower.tick();
  assert.equal(edges.inMatch, true);
  root.folder(LAUNCH_B).file('Power.log', Buffer.from('D 1 GameState.DebugPrintGame() - BuildNumber=1\r\n'));
  const done = await follower.tick();
  assert.equal(done.restarted, true);
  assert.equal(done.state.folder, LAUNCH_B);
  assert.equal(follower.offset, 48);
  assert.equal(lines.at(-1), 'D 1 GameState.DebugPrintGame() - BuildNumber=1');
  assert.equal(edges.inMatch, false, 'the old launch\'s open match is gone with it');
});

test('follower: a log cut and restarted starts again, shorter or with new first bytes', async () => {
  const root = new FakeFolder('Hearthstone-Logs');
  const log = root.folder(LAUNCH_A).file('Power.log', fixture.subarray(0, 200000));
  const { follower, lines } = follow(root);
  await follower.tick();
  // Cut shorter with the same first bytes (so only its size tells): read again from the start.
  log.replace(fixture.subarray(0, fixtureLines[0].length + fixtureLines[1].length + 4));
  let done = await follower.tick();
  assert.equal(done.restarted, true);
  assert.deepEqual(lines.slice(-2), fixtureLines.slice(0, 2));
  log.replace('D 2 GameState.DebugPrintPower() - CREATE_GAME\r\n');
  done = await follower.tick();
  assert.equal(done.restarted, true);
  assert.equal(lines.at(-1), 'D 2 GameState.DebugPrintPower() - CREATE_GAME');
  // Restarted and already past the old offset by the next look: its first bytes tell.
  const longer = Buffer.concat([Buffer.from('D 3 restarted\r\n'), Buffer.alloc(100, 'y'), Buffer.from('\r\nD 4 after\r\n')]);
  log.replace(longer);
  done = await follower.tick();
  assert.equal(done.restarted, true);
  assert.deepEqual(lines.slice(-3), ['D 3 restarted', 'y'.repeat(100), 'D 4 after']);
});

test('follower: a stretch of NUL bytes in the file loses no line', async () => {
  const root = new FakeFolder('Hearthstone-Logs');
  const log = root.folder(LAUNCH_A).file('Power.log');
  const { follower, lines } = follow(root, { chunk: 1000 });
  log.append('D 1 before\r\n');
  log.append(Buffer.alloc(250000));
  log.append('D 2 after\r\n');
  await follower.tick();
  assert.deepEqual(lines, ['D 1 before', 'D 2 after']);
});

test('follower: the game started after the app: nothing, a folder with no log, then the log', async () => {
  const root = new FakeFolder('Hearthstone-Logs');
  const { follower, lines } = follow(root);
  assert.deepEqual((await follower.tick()).state, { kind: 'empty' });
  const launch = root.folder(LAUNCH_A);
  assert.deepEqual((await follower.tick()).state, { kind: 'no-log', folder: LAUNCH_A });
  const firstLine = fixtureLines[0].length + 2;
  launch.file('Power.log', fixture.subarray(0, firstLine));
  const done = await follower.tick();
  assert.deepEqual(done.state, { kind: 'reading', folder: LAUNCH_A, size: firstLine });
  assert.deepEqual(lines, [fixtureLines[0]]);
});

test('follower: a read refused twice then allowed is tried again after 100 and 300 ms, nothing lost (A2)', async () => {
  const root = new FakeFolder('Hearthstone-Logs');
  const log = root.folder(LAUNCH_A).file('Power.log', fixture.subarray(0, 30000));
  const { follower, lines, waits } = follow(root);
  log.refuse = 2;
  const done = await follower.tick();
  assert.deepEqual([done.refused, done.gaveUp, done.state.kind], [2, false, 'reading']);
  assert.deepEqual(waits, [100, 300]);
  assert.equal(follower.offset, 30000);
  assert.equal(log.snapshots, 3, 'each try takes a new snapshot');
  assert.equal(lines.join('\n'), fixtureLines.slice(0, lines.length).join('\n'));
});

test('follower: refused every time, the tick gives up quietly and the next reads it all', async () => {
  const root = new FakeFolder('Hearthstone-Logs');
  const log = root.folder(LAUNCH_A).file('Power.log', fixture.subarray(0, 30000));
  const { follower, lines, waits } = follow(root);
  log.refuse = 4;
  const done = await follower.tick();
  assert.deepEqual([done.refused, done.gaveUp, done.state.kind, follower.offset], [4, true, 'reading', 0]);
  assert.deepEqual(waits, [100, 300, 900]);
  log.append(fixture.subarray(30000));
  const next = await follower.tick();
  assert.equal(next.gaveUp, false);
  assert.deepEqual(lines, fixtureLines);
});

test('follower: a snapshot the game wrote to during the read is read again on a new one', async () => {
  const root = new FakeFolder('Hearthstone-Logs');
  const log = root.folder(LAUNCH_A).file('Power.log', fixture.subarray(0, 20000));
  const { follower, lines } = follow(root);
  log.writeDuringRead = () => log.append(fixture.subarray(20000, 40000));
  const done = await follower.tick();
  assert.equal(done.refused, 1);
  assert.equal(follower.offset, 40000);
  assert.equal(lines.join('\n'), fixtureLines.slice(0, lines.length).join('\n'));
});

test('follower: a folder the browser won\'t list says denied; one gone says gone', async () => {
  const root = new FakeFolder('Hearthstone-Logs');
  root.folder(LAUNCH_A).file('Power.log', fixture.subarray(0, 100));
  const { follower } = follow(root);
  root.deny = 'NotAllowedError';
  assert.deepEqual((await follower.tick()).state, { kind: 'unreadable', reason: 'denied' });
  root.deny = 'NotFoundError';
  assert.deepEqual((await follower.tick()).state, { kind: 'unreadable', reason: 'gone' });
});

test('follower: Power.log straight in the picked folder works', async () => {
  const root = new FakeFolder('Logs');
  root.file('Power.log', fixture);
  const { follower, lines, edges } = follow(root);
  const done = await follower.tick();
  assert.deepEqual(done.state, { kind: 'reading', folder: '', size: fixture.length });
  assert.equal(lines.length, 3664);
  assert.equal(edges.finished, 1);
});

// ---------------------------------------------------------------- memory (Add 1)
test('memory: a 200 MB log appended to over time holds at most one piece and a half line (Add 1)', async () => {
  const copies = Math.ceil((200 * 1024 * 1024) / fixture.length);
  const total = copies * fixture.length;
  const longest = fixtureLines.reduce((most, line) => Math.max(most, line.length + 2), 0);
  // A file that is the fixture over and over, its bytes made when read: the check itself holds no 200 MB either.
  let size = 0;
  const handle = {
    kind: 'file',
    name: 'Power.log',
    async getFile() {
      const snapshot = size;
      return {
        size: snapshot,
        slice(start, end) {
          return {
            async arrayBuffer() {
              const out = Buffer.alloc(Math.min(end, snapshot) - start);
              for (let at = 0; at < out.length; ) {
                const from = (start + at) % fixture.length;
                const n = fixture.copy(out, at, from, Math.min(fixture.length, from + out.length - at));
                at += n;
              }
              return out.buffer.slice(out.byteOffset, out.byteOffset + out.length);
            },
          };
        },
      };
    },
  };
  const launch = { kind: 'directory', name: LAUNCH_A, async *values() { yield handle; }, async getDirectoryHandle() { throw named('NotFoundError'); }, async getFileHandle() { return handle; } };
  const root = { kind: 'directory', name: 'Hearthstone-Logs', async *values() { yield launch; }, async getDirectoryHandle() { return launch; }, async getFileHandle() { throw named('NotFoundError'); } };
  let lines = 0;
  const edges = new MatchEdges();
  const follower = new LogFollower(root, (line) => {
    lines += 1;
    edges.seen(line);
  });
  const next = random(11);
  let ticks = 0;
  while (size < total) {
    size = Math.min(total, size + 1 + Math.floor(next() * 6 * 1024 * 1024));
    await follower.tick();
    ticks += 1;
  }
  assert.equal(lines, copies * 3664);
  assert.equal(edges.finished, copies);
  assert.ok(follower.largestKept <= CHUNK + longest, `largest string kept ${follower.largestKept}, allowed ${CHUNK + longest}`);
  assert.ok(follower.largestKept >= CHUNK, 'the measure is real');
  console.log(`  memory: ${(total / 1024 / 1024).toFixed(0)} MB in ${ticks} ticks, ${lines} lines, largest string kept ${follower.largestKept} (piece ${CHUNK} + longest line ${longest})`);
});

// ---------------------------------------------------------------- the reader's loop
function clock() {
  const timers = [];
  let now = 0;
  return {
    timers,
    now: () => now,
    later: (run, ms) => {
      const timer = { run, at: now + ms, ms };
      timers.push(timer);
      return timer;
    },
    cancel: (timer) => {
      const at = timers.indexOf(timer);
      if (at >= 0) timers.splice(at, 1);
    },
    async advance(ms) {
      now += ms;
      for (;;) {
        const due = timers.filter((timer) => timer.at <= now).sort((a, b) => a.at - b.at)[0];
        if (due === undefined) break;
        timers.splice(timers.indexOf(due), 1);
        due.run();
        await settle();
      }
      await settle();
    },
  };
}
const settle = async () => {
  for (let i = 0; i < 20; i++) await new Promise((done) => setImmediate(done));
};

test('reader: 5 s apart waiting, 1 s in a match, woken at once by a change, a whole match after 15 minutes (A1)', async () => {
  const root = new FakeFolder('Hearthstone-Logs');
  const log = root.folder(LAUNCH_A).file('Power.log', fixture.subarray(0, 0));
  const time = clock();
  let wakeUp = null;
  const said = [];
  const reader = startReader(root, 'Hearthstone-Logs', (message) => said.push(message), time, (_folder, changed) => {
    wakeUp = changed;
    return () => (wakeUp = null);
  }, async () => undefined);
  await settle();
  assert.equal(said.at(-1).status.kind, 'connected');
  assert.equal(said.at(-1).status.inMatch, false);
  assert.deepEqual(time.timers.map((timer) => timer.ms), [TICK_WAITING]);
  // The game starts a match: the folder watch wakes the reader before its 5 s are up.
  log.append(fixture.subarray(0, 100000));
  wakeUp();
  await settle();
  assert.equal(said.at(-1).status.inMatch, true);
  assert.deepEqual(time.timers.map((timer) => timer.ms), [TICK_IN_MATCH]);
  // Covered, then minimised: no wake-up reaches it for 15 minutes while the game writes the rest of the match.
  const before = said.length;
  log.append(fixture.subarray(100000));
  time.timers.length = 0;
  await time.advance(15 * 60 * 1000);
  assert.equal(said.length, before, 'nothing read while asleep');
  reader.wake();
  await settle();
  const last = said.at(-1);
  assert.equal(said.length, before + 1, 'one tick read it all');
  assert.deepEqual([last.status.inMatch, last.status.finished], [false, 1]);
  assert.equal(last.lines, 3664);
  assert.deepEqual(time.timers.map((timer) => timer.ms), [TICK_WAITING]);
  // Quiet since: after a minute with nothing new, quietMs says so.
  await time.advance(TICK_WAITING * 13);
  assert.ok(said.at(-1).status.quietMs >= 60_000);
  reader.stop();
  assert.equal(wakeUp, null, 'the folder watch is let go');
  assert.equal(time.timers.length, 0);
});

test('reader: a denied folder says ask and stops', async () => {
  const root = new FakeFolder('Hearthstone-Logs');
  root.deny = 'NotAllowedError';
  const time = clock();
  const said = [];
  startReader(root, 'Hearthstone-Logs', (message) => said.push(message), time, () => null, async () => undefined);
  await settle();
  assert.deepEqual(said.at(-1).status, { kind: 'ask', picked: 'Hearthstone-Logs' });
  assert.equal(time.timers.length, 0);
});

// ---------------------------------------------------------------- the connection words
test('connection: every state has its words and its key', () => {
  const now = new Date(2026, 11, 6, 20, 0, 0);
  const words = (status) => connectionWords(status, now);
  assert.deepEqual([words({ kind: 'unsupported' }).line, words({ kind: 'unsupported' }).key], ['LIVE TRACKING NEEDS CHROME OR EDGE ON THE COMPUTER YOU PLAY ON.', null]);
  assert.equal(words({ kind: 'none' }).key, 'CONNECT LOGS FOLDER');
  assert.equal(words({ kind: 'ask', picked: 'Hearthstone-Logs' }).key, 'RECONNECT');
  assert.match(words({ kind: 'ask', picked: 'Hearthstone-Logs' }).line, /Hearthstone-Logs/);
  assert.equal(words({ kind: 'gone', picked: 'Hearthstone-Logs' }).key, 'CONNECT LOGS FOLDER');
  assert.equal(words({ kind: 'empty', picked: 'Downloads' }).key, 'CONNECT LOGS FOLDER');
  assert.match(words({ kind: 'no-log', picked: 'Hearthstone-Logs', folder: LAUNCH_A }).line, /HAS NO Power\.log\. RUN RUN-ME-hearthstone-logs AGAIN/);
  const connected = { kind: 'connected', picked: 'Hearthstone-Logs', folder: LAUNCH_A, size: 2.1 * 1024 * 1024, inMatch: false, finished: 0, quietMs: 0 };
  assert.equal(words(connected).line, `CONNECTED: ${LAUNCH_A}, Power.log 2.1 MB, WAITING FOR A MATCH`);
  assert.equal(words({ ...connected, inMatch: true }).line, `CONNECTED: ${LAUNCH_A}, Power.log 2.1 MB, IN A MATCH`);
  assert.equal(words({ ...connected, folder: '', size: 3000 }).line, 'CONNECTED: Hearthstone-Logs, Power.log 3 KB, WAITING FOR A MATCH');
  assert.equal(sizeWords(0), '0 KB');
  assert.equal(sizeWords(10), '1 KB');
});

test('connection: NO NEW LOGS SINCE for a newest folder three days old after a quiet minute (A7)', () => {
  const now = new Date(2026, 11, 6, 20, 0, 0);
  const old = 'Hearthstone_2026_12_03_21_15_00';
  assert.deepEqual(launchStart(old), new Date(2026, 11, 3, 21, 15, 0));
  assert.equal(launchStart('Hearthstone_latest'), null);
  const connected = { kind: 'connected', picked: 'Hearthstone-Logs', folder: old, size: 5000, inMatch: false, finished: 0, quietMs: 61_000 };
  const stale = connectionWords(connected, now);
  assert.equal(stale.state, 'stale');
  assert.equal(stale.line, "NO NEW LOGS SINCE 2026-12-03: IF YOU'VE PLAYED SINCE, RUN RUN-ME-hearthstone-logs AGAIN WITH HEARTHSTONE CLOSED.");
  assert.equal(connectionWords({ ...connected, folder: 'Hearthstone_2026_12_06_09_12_50' }, now).state, 'waiting', 'today: not stale');
  assert.equal(connectionWords({ ...connected, folder: 'Hearthstone_2026_12_05_23_59_00' }, now).state, 'waiting', 'yesterday: not stale');
  assert.equal(connectionWords({ ...connected, quietMs: 10_000 }, now).state, 'waiting', 'not before a quiet minute');
  assert.equal(connectionWords({ ...connected, inMatch: true }, now).state, 'in-match');
  assert.equal(logsAreStale(old, 61_000, now), true);
});

test('the CARDBOT key: its own window inside the installed app, a link in a tab and inside its own window (D1)', () => {
  assert.equal(opensOwnWindow({ standalone: true, markedInstalled: false, windowName: '' }), true, 'the app window');
  assert.equal(opensOwnWindow({ standalone: false, markedInstalled: true, windowName: '' }), true, 'the app window gone fullscreen');
  assert.equal(opensOwnWindow({ standalone: false, markedInstalled: false, windowName: '' }), false, 'a browser tab');
  assert.equal(opensOwnWindow({ standalone: true, markedInstalled: true, windowName: 'cardbot' }), false, "CARDBOT's own window");
  assert.equal(CARDBOT_PATH, '/cardbot');
  assert.equal(CARDBOT_FEATURES, 'popup,width=480,height=900');
});

(async () => {
  for (const [name, run] of tests) {
    try {
      await run();
      passed += 1;
      console.log(`ok   ${name}`);
    } catch (error) {
      console.log(`FAIL ${name}\n     ${error.message.split('\n').join('\n     ')}`);
      process.exitCode = 1;
    }
  }
  console.log(`check-cardbot-follower: ${passed}/${tests.length} passed`);
})();
