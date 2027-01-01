/*
 * LEAGUEBOT's first line from the patch brain, offline, on made-up rows only (no count of U.GG's is ever in the repo).
 *   npx tsc app/lib/leaguebot/brain/core.ts app/lib/leaguebot/brain/reckon.ts app/lib/leaguebot/brain/line.ts app/lib/leaguebot/brain/brain-store.ts --rootDir app --outDir Temp/leaguebot-brain-out --module commonjs --target es2020 --moduleResolution node --skipLibCheck --esModuleInterop --resolveJsonModule
 *   node Temp/check-leaguebot-brain.cjs
 *
 * A. the core gives the thinker's own bench's numbers on made-up rows, to the ninth place
 * B. A into B and B into A add up to 100
 * C. a million old games don't outweigh a new patch's
 * D. 99 meetings give no per cent, 100 do; the per cent is Emerald's, the meetings are all ranks'
 * E. a bad lane or number is refused before a file is opened
 * F. no file, or half a file: no line, and LIVE's headline stays whole
 * G. the daily step on a made-up count database: a changed champion is named with the right patch and direction, a live
 *    patch without counts still turns the brain, and no counts leaves yesterday's file alone
 * H. ARAM and Arena never get the line
 * I. the fixtures are made up
 * J. a count more than three days old says so, and the daily step tells the coordinator once
 */
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

process.on('uncaughtException', (error) => {
  console.error(`AssertionError: ${String(error && error.message).split('\n')[0]}`);
  process.exit(1);
});
process.on('unhandledRejection', (error) => {
  console.error(`AssertionError: ${String(error && error.message).split('\n')[0]}`);
  process.exit(1);
});

const ROOT = path.join(__dirname, '..');
const out = path.join(__dirname, 'leaguebot-brain-out', 'lib/leaguebot/brain');
const { Plain } = require(path.join(out, 'core.js'));
const { reckon, waysOf, WEIGHTS, toBytes, fromBytes } = require(path.join(out, 'reckon.js'));
const { lineFor, firstLineWords, firstLineAsk, opggClause, decideFirstLine } = require(path.join(out, 'line.js'));
const { readTotal } = require(path.join(out, 'brain-store.js'));

let passed = 0;
const ok = (what) => {
  passed += 1;
  console.log(`ok - ${what}`);
};

function rng(s) {
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Rows as [lane, rank, a, b, games, a's wins]. */
const rowsOf = (list) => ({ len: list.length, place: list.map((x) => x[0]), grade: list.map((x) => x[1]), a: list.map((x) => x[2]), b: list.map((x) => x[3]), n: list.map((x) => x[4]), w: list.map((x) => x[5]) });

// A. against the thinker's bench (PATCH-BRAIN\work\core.mjs, class Plain, with numbers.json), run once on these same rows
{
  const madeUp = (seed) => {
    const r = rng(seed);
    const list = [];
    for (let place = 0; place < 2; place++)
      for (let grade = 0; grade < 3; grade++)
        for (let a = 0; a < 8; a++)
          for (let b = a + 1; b < 8; b++) {
            if (r() < 0.25) continue;
            const n = 1 + Math.floor(r() * r() * 4000);
            list.push([place, grade, a, b, n, Math.min(n, Math.round(n * (0.4 + 0.2 * r())))]);
          }
    return rowsOf(list);
  };
  const brain = new Plain(8, 2, 3, WEIGHTS);
  brain.learn(madeUp(1));
  brain.turn(new Map([[0, 1], [1, -1], [2, 0]]));
  brain.learn(madeUp(2));
  const bench = [
    [0, 0, 0, 1, 0.4896361578092737, 0.0027120600820685343],
    [0, 2, 1, 0, 0.4726300541721761, 0.0028059230779403296],
    [1, 1, 2, 5, 0.5015491170435415, 0.0024182845665806775],
    [1, 2, 7, 3, 0.5200256491915699, 0.00215134275556742],
    [0, 1, 4, 6, 0.47298123744692194, 0.0019090867334419972],
  ];
  for (const [place, grade, a, b, p, v] of bench) {
    const q = brain.say(place, grade, a, b);
    assert.ok(Math.abs(q.p - p) < 1e-9 && Math.abs(q.v - v) < 1e-9, `A the bench gives ${p}, core.ts gives ${q.p} (lane ${place}, rank ${grade}, ${a} into ${b})`);
    assert.ok(Math.abs(q.p + brain.say(place, grade, b, a).p - 1) < 1e-12);
  }
  ok('A the core gives the bench\'s numbers on made-up rows to the ninth place');
}

const EMERALD = 5;
const MID = 2;
const patch = (name, list, changes = []) => ({ patch: name, changes, load: () => (list ? rowsOf(list) : null) });
const counted = (total) => ({ total, countedTo: '2027-01-01' });

// B. both ways round
{
  const total = reckon([1, 13, 99], [patch('26.23', [[MID, EMERALD, 1, 13, 5000, 2900], [MID, 3, 1, 99, 4000, 1700]]), patch('26.24', [[MID, EMERALD, 1, 13, 800, 420]])]);
  const there = lineFor(counted(total), 'MID', 1, 13);
  const back = lineFor(counted(total), 'MID', 13, 1);
  assert.equal(there.kind, 'said');
  assert.ok(Math.abs(there.pct + back.pct - 100) < 1e-9, `B ${there.pct} + ${back.pct}`);
  assert.ok(there.pct > 50, 'B the side that won more is said to win more');
  assert.equal(there.patches, 2);
  assert.equal(there.meetings, 5800);
  ok('B A into B and B into A add up to 100');
}

// C. a million old games
{
  const total = reckon([1, 13], [patch('26.23', [[MID, EMERALD, 1, 13, 1000000, 600000]]), patch('26.24', [[MID, EMERALD, 1, 13, 20000, 8000]])]);
  const now = lineFor(counted(total), 'MID', 1, 13);
  assert.ok(now.pct < 50, `C a million old games at 60% against 20,000 new at 40% says ${now.pct}`);
  const old = lineFor(counted(reckon([1, 13], [patch('26.23', [[MID, EMERALD, 1, 13, 1000000, 600000]])])), 'MID', 1, 13);
  assert.ok(old.pct > 58, `C before the new patch it said ${old.pct}`);
  ok('C a million old games do not outweigh a new patch\'s');
}

// D. the floor, and whose per cent
{
  const at = (games) => lineFor(counted(reckon([1, 13], [patch('26.24', [[MID, EMERALD, 1, 13, games, Math.round(games * 0.8)]])])), 'MID', 1, 13);
  assert.equal(at(99).kind, 'few', 'D 99 meetings');
  assert.equal(at(100).kind, 'said', 'D 100 meetings');
  assert.equal(at(99).meetings, 99);
  assert.equal(at(99).alone, 'ahead', 'D by the two champions alone');
  const words = firstLineWords(at(99), (id) => `Champion${id}`);
  assert.equal(words[0], 'TOO FEW MEETINGS TO SAY (99). BY THE TWO CHAMPIONS ALONE: AHEAD.');
  assert.ok(!/%/.test(words.join(' ')), 'D no per cent under the floor');
  const ranks = reckon([1, 13], [patch('26.24', [[MID, EMERALD, 1, 13, 20000, 14000], [MID, 2, 1, 13, 20000, 6000], [MID, 3, 1, 13, 20000, 6000]])]);
  const line = lineFor(counted(ranks), 'MID', 1, 13);
  assert.equal(line.meetings, 60000, 'D the meetings are all ranks together');
  assert.ok(line.pct > 55, `D the per cent is Emerald's: ${line.pct}`);
  assert.equal(lineFor(counted(ranks), 'MID', 1, 1).kind, 'none');
  assert.equal(lineFor(counted(ranks), 'MID', 1, 555).kind, 'none', 'D a champion it does not know');
  ok('D 99 meetings give no per cent, 100 do; the per cent is Emerald\'s, the meetings all ranks\'');
}

(async () => {
  // E. shapes before files
  {
    let reads = 0;
    const read = async () => {
      reads += 1;
      return null;
    };
    for (const q of ['lane=mid&mine=1&theirs=13', 'lane=..%2F&mine=1&theirs=13', 'lane=MID&mine=-1&theirs=13', 'lane=MID&mine=1e3&theirs=13', 'lane=MID&mine=1&theirs=12345', 'lane=MID&mine=1', 'mine=1&theirs=13']) {
      const got = await decideFirstLine({ params: new URLSearchParams(q), read });
      assert.equal(got.status, 400, `E ${q}`);
    }
    assert.equal(reads, 0, 'E nothing was read for a bad ask');
    assert.deepEqual(await decideFirstLine({ params: new URLSearchParams('lane=MID&mine=1&theirs=13'), read }), { status: 200, body: { kind: 'none' } });
    assert.equal(reads, 1);
    ok('E a bad lane or number is refused before a file is opened');
  }

  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'brain-check-'));
  const built = path.join(temp, 'built');
  const data = path.join(temp, 'data');

  // F. no file
  {
    assert.equal(await readTotal(built), null, 'F no folder');
    assert.equal(firstLineWords({ kind: 'none' }, String), null);
    assert.equal(opggClause('Annie', true, { kind: 'none' }), '; OP.GG says the lane favours Annie.', 'F no line: the headline stays as it was');
    assert.equal(opggClause('EVEN', false, undefined), '; OP.GG calls the lane even.', 'F not the Rift: as it was');
    assert.equal(opggClause('Annie', true, undefined), '.', 'F still asking: nothing yet');
    assert.equal(opggClause('Annie', true, { kind: 'few' }), '.', 'F one judge at a time');
    ok('F no file: no line, and LIVE\'s headline stays whole');
  }

  // G. the daily step, end to end, on a made-up count database
  {
    const { DatabaseSync } = require('node:sqlite');
    const write = (p, day, list) => {
      const dir = path.join(data, 'counts', 'lol', 'ugg', p);
      fs.mkdirSync(dir, { recursive: true });
      const db = new DatabaseSync(path.join(dir, `${day}.matchups.ranked-solo.sqlite`));
      db.exec('create table rows(mode text, region text, rank text, role text, subject_kind text, subject text, versus_kind text, versus text, versus_role text, with_id text, games integer, wins integer)');
      const put = db.prepare("insert into rows values ('ranked_solo', 'world', ?, ?, 'champion', ?, 'champion', ?, ?, '', ?, ?)");
      for (const [rank, role, a, b, games, wins] of list) {
        put.run(rank, role, String(a), String(b), role, games, wins);
        put.run(rank, role, String(b), String(a), role, games, games - wins);
      }
      db.close();
    };
    const changes = (p, list) => {
      const dir = path.join(data, 'changes', 'lol');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, `${p}.jsonl`), list.map(([id, way]) => JSON.stringify({ patch: p, subject_kind: 'champion', subject: String(id), way, mode: '', said: 'notes' })).join('\n') + '\n');
    };
    write('16.9', '2026-12-30', [['emerald', 'mid', 1, 13, 3000, 1500]]);
    write('16.23', '2026-12-31', [['emerald', 'mid', 1, 13, 2000, 1100]]);
    write('16.24', '2027-01-01', [['emerald', 'mid', 1, 13, 804, 420]]);
    changes('16.23', [[1, 'stronger'], [99, 'weaker']]);
    changes('16.24', [[13, 'stronger']]);
    // Live by the calendar, its notes read, no games counted yet; and one not live yet.
    changes('17.1', [[1, 'weaker']]);
    changes('17.2', [[13, 'weaker']]);
    fs.mkdirSync(path.join(data, 'patches'), { recursive: true });
    fs.writeFileSync(path.join(data, 'patches', 'lol.json'), JSON.stringify([['16.9', '26.9', '2026-04-29'], ['16.23', '26.23', '2026-11-18'], ['16.24', '26.24', '2026-12-09'], ['17.1', '27.1', '2026-01-08'], ['17.2', '27.2', '2099-01-01']].map(([p, riot, from]) => ({ patch: p, also: { riot }, from }))));

    const run = (folder, source) => spawnSync(process.execPath, ['--no-warnings', path.join(ROOT, 'scripts/leaguebot-brain.mjs'), '--out', folder, '--data', source], { encoding: 'utf8' });
    const first = run(built, data);
    assert.equal(first.status, 0, `G the daily step ran: ${first.stderr}`);
    const meta = JSON.parse(fs.readFileSync(path.join(built, 'brain', 'total.json'), 'utf8'));
    assert.deepEqual(meta.patches, ['26.9', '26.23', '26.24', '27.1'], 'G oldest first by number, the live patch without counts last, the future one not at all');
    assert.equal(meta.countedTo, '2027-01-01');
    const got = await readTotal(built);
    assert.ok(got, 'G the store reads what the step wrote');
    const line = lineFor(got, 'MID', 1, 13, new Date('2027-01-04T23:00:00Z'));
    assert.equal(line.kind, 'said');
    assert.equal(line.meetings, 5804, 'G each meeting once, though both sides stand in the file');
    assert.equal(line.patches, 3);
    const words = firstLineWords(line, (id) => (id === 1 ? 'Annie' : 'Ryze'));
    assert.match(words[0], /^Annie into Ryze wins \d\d\.\d%, give or take \d+\.\d \((sure|fairly sure|not sure)\)\.$/);
    assert.equal(words[1], '5,804 MEETINGS IN 3 PATCHES · ANNIE WEAKENED IN 27.1 · RYZE STRENGTHENED IN 26.24 · U.GG, COUNTED TO 1 JAN', 'G each champion\'s newest change, with its patch and direction');
    ok('G the daily step: changes named with patch and direction, a live patch without counts turns the brain');

    const before = fs.readFileSync(path.join(built, 'brain', 'total.bin.gz'));
    const empty = run(built, path.join(temp, 'nothing'));
    assert.equal(empty.status, 0);
    assert.ok(fs.readFileSync(path.join(built, 'brain', 'total.bin.gz')).equals(before), 'G no counts: yesterday\'s file stays');
    const again = run(built, data);
    assert.equal(again.status, 0);
    assert.equal(lineFor(await readTotal(built), 'MID', 1, 13).meetings, 5804, 'G the kept rows give the same again');
    // Caught between the two renames: a whole, readable file that is not the one the sheet speaks of.
    const other = { ...got.total, games: got.total.games.map((n) => n + 1) };
    fs.writeFileSync(path.join(built, 'brain', 'total.bin.gz'), require('node:zlib').gzipSync(toBytes(other)));
    assert.equal(await readTotal(built), null, 'F a file that does not match its sheet is not read');
    const total = got.total;
    assert.equal(fromBytes(toBytes(total).slice(1), total.champions, total.changes), null);
    ok('G no counts leaves yesterday\'s file, and a torn file is never read');
  }

  // J. the count has stopped
  {
    const total = reckon([1, 13], [patch('26.24', [[MID, EMERALD, 1, 13, 5000, 2600]])]);
    const words = (day) => firstLineWords(lineFor(counted(total), 'MID', 1, 13, new Date(day)), String)[1];
    assert.ok(words('2027-01-04T23:59:00Z').endsWith('U.GG, COUNTED TO 1 JAN'), 'J three days old: as usual');
    assert.ok(words('2027-01-05T00:01:00Z').endsWith('U.GG, COUNTED TO 1 JAN, NOT SINCE'), 'J more than three days old: it says so');
    const stale = path.join(temp, 'stale');
    const source = path.join(stale, 'game-data');
    fs.mkdirSync(path.join(stale, 'sessions'), { recursive: true });
    fs.cpSync(path.join(data, 'counts', 'lol', 'ugg', '16.9'), path.join(source, 'counts', 'lol', 'ugg', '16.9'), { recursive: true });
    const dir = path.join(source, 'counts', 'lol', 'ugg', '16.9');
    fs.renameSync(path.join(dir, fs.readdirSync(dir)[0]), path.join(dir, '2026-12-01.matchups.ranked-solo.sqlite'));
    const told = () => fs.readFileSync(path.join(stale, 'sessions', 'FOR-COORDINATOR.md'), 'utf8').trim().split('\n');
    for (let i = 0; i < 2; i += 1) assert.equal(spawnSync(process.execPath, ['--no-warnings', path.join(ROOT, 'scripts/leaguebot-brain.mjs'), '--out', path.join(stale, 'out'), '--data', source], { encoding: 'utf8' }).status, 0);
    assert.equal(told().length, 1, 'J one line, once for the day the count stopped at');
    assert.match(told()[0], /LEAGUEBOT's count stands at 2026-12-01/);
    assert.equal(fs.existsSync(path.join(temp, 'sessions', 'FOR-COORDINATOR.md')), false);
    ok('J a count that has stopped says so, and tells the coordinator once');
  }
  fs.rmSync(temp, { recursive: true, force: true });

  // H. which games
  {
    const me = { lane: 'MID', championId: 1 };
    const them = { lane: 'MID', championId: 13 };
    const game = (queueId) => ({ queueId, players: [] });
    assert.deepEqual(firstLineAsk(game(420), me, them), { lane: 'MID', mine: 1, theirs: 13 });
    for (const queue of [450, 1700, 480, 900]) assert.equal(firstLineAsk(game(queue), me, them), null, `H queue ${queue}`);
    assert.equal(firstLineAsk(game(420), me, null), null);
    assert.equal(firstLineAsk(game(420), { lane: null, championId: 1 }, them), null);
    assert.equal(firstLineAsk(game(0), me, them), null, 'H no queue given and not ten players in ten lanes');
    ok('H ARAM and Arena never get the line');
  }

  // I. made-up fixtures
  {
    const dir = path.join(ROOT, 'app/lib/leaguebot/fixtures/brain');
    for (const name of fs.readdirSync(dir)) {
      assert.ok(name.endsWith('.json'), `I ${name}: no count file in the repo`);
      const fixture = JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8'));
      assert.equal(fixture.madeUp, true, `I ${name} says it is made up`);
      assert.equal(fixture.meetings, 1234, `I ${name}: the made-up count`);
    }
    assert.deepEqual([...waysOf([{ id: 1, way: 'unclear', said: 'files' }])], [], 'a change nobody can read turns nothing');
    ok('I the fixtures are made up');
  }
  console.log(`\n${passed} passed`);
})();
