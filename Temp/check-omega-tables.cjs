/**
 * THE TRUE MAP's tables (`app/lib/backdrops/cyclical/true-map.ts`, `table-shelf.ts`, `scripts/omega-tables.cjs`). Held:
 *   1. THE VERSION: a table fits the ripples it was made from. The maker's own files, and what the map's ripples are for one universe, come to the mark written here for `TABLE_VERSION`. Changed either: put the version up by one, write the
 *      new mark here (this check says it), and make new tables before the true map is shown again. An old table on a new map is a mix of two;
 *   2. ONE MAP FOR ONE UNIVERSE: one made without its table stays without, however late it comes; the next one takes its own;
 *   3. THE SHELF: only a version there has been and a whole number of now lead to a file; a folder without the shelf's mark is neither written in nor cleared; only a whole table of its own universe is put there; what is over a day past goes, and nothing else does, nor ever a universe kept for looking;
 *   4. WHICH ARE WANTED: every universe of the next two days at the CYCLEs in `TABLED`, the running ones first;
 *   5. THE PAGE: waits under a second for the universe of now; asks for the next ahead; and for a CYCLE without tables, or without an address, for nothing; nor does a tab of THE ENDING's, whoever else has the true map and whatever its address says later;
 *   6. SANDBOX in another universe: one seen live and gone back to has the same places; a drag over fifty asks for no more than two; a table that isn't there holds the sky for a second at most, and one that comes late is kept for the next visit; fast time asks for nothing;
 *   7. THE DAY (`scripts/host/omega-tables-daily.cjs`): one line in the log each day; tried again while nobody can make them, and no more than so often; a day missed, or one on which nothing ran, is told.
 * Run: node Temp/check-omega-tables.cjs [--plant <name>]  (a plant has to be red: ripples, maker, late, cleared, waits, next, folder, kept, leapt, back, drag, held, told, ending)
 */
'use strict';
const assert = require('node:assert/strict'), crypto = require('node:crypto'), fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const plant = process.argv.includes('--plant') ? process.argv[process.argv.indexOf('--plant') + 1] : null;
const K = require('./TRUE-WEB/kit.cjs'), { site, load } = K, T = site('true-map'), C = site('cycle'), R = site('rails'), M = require('./TRUE-WEB/make.cjs');
const MARKS = { 1: '7eb551ee83c45652' };
const main = async () => {
  // 1
  const mark = crypto.createHash('sha256');
  for (const file of ['make.cjs', ...fs.readdirSync(path.join(__dirname, 'TRUE-WEB', 'web')).sort().map((name) => `web/${name}`)]) mark.update(`${file}\n${fs.readFileSync(path.join(__dirname, 'TRUE-WEB', file), 'utf8').replace(/\r\n/g, '\n')}${plant === 'maker' && file === 'make.cjs' ? ' ' : ''}`);
  const rip = K.web('web-ripples');
  for (const n of [4087]) {
    const { at, amp } = rip.makeRipples(R.makeCycle(0, n)), of = (list) => Float32Array.from(list, (v) => Math.round(v * 1e6) / 1e6 + (plant === 'ripples' ? 1e-4 : 0));
    for (const list of [at[2], amp]) mark.update(Buffer.from(typeof list === 'number' ? Float32Array.of(list).buffer : of(list).buffer));
  }
  const is = mark.digest('hex').slice(0, 16);
  assert.equal(is, MARKS[T.TABLE_VERSION], `the ripples or the maker are no longer those of tables of version ${T.TABLE_VERSION}: put TABLE_VERSION up, write ${is} here for it, and make new tables (scripts/omega-tables.cjs --fill)`);
  // 2
  const whole = (n) => { const b = Buffer.from(M.open(fs.readFileSync(path.join(K.REPO, 'public', 'truemap', '674.tmap')))); b.writeUInt32LE(n, 8); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
  T.TRUE_MAP.on = true;
  assert.equal(R.makeCycle(0, 9001).true, undefined, 'no table: today\'s places');
  assert.equal((plant === 'late' ? T.putTable : T.giveTable)(whole(9001)), false, 'its table comes late: not taken');
  assert.equal(R.makeCycle(0, 9001).true, undefined, 'made once more, the same universe has today\'s places still');
  assert.equal(T.giveTable(whole(9002)), true, 'the next one\'s is taken');
  assert.ok(R.makeCycle(0, 9002).true !== undefined, 'and the next one goes by it');
  assert.equal(T.giveTable(whole(9001)), false, 'nor while the next is being made');
  for (const n of plant === 'leapt' ? [] : [9003, 9004, 9005]) T.tableOf(0, n, 0.5);
  assert.equal(T.giveTable(whole(9001)), true, 'left long ago (a leap along the strip): its own hour has it');
  assert.equal(T.giveTable(new ArrayBuffer(900)), false, 'what is no table is not taken');
  { const plain = whole(9006), more = new Uint8Array(plain.byteLength + 24).fill(7); more.set(new Uint8Array(plain)); assert.deepEqual(T.readTable(more.buffer), T.readTable(plain), 'more told after the heights: the same table'); assert.equal(T.readTable(plain.slice(0, -1)), null, 'a table cut short is none'); }
  T.TRUE_MAP.on = false;
  // 3
  const S = load(path.join(K.SITE, 'table-shelf.ts')), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'omega-tables-')), from = path.join(dir, 'made'), shelf = path.join(dir, 'shelf');
  const now = C.CYCLE_EPOCH + 681.5 * 3_600_000, later = now + 1000 * 3_600_000;
  for (const n of ['681', '660', '720', '4088', '4300']) assert.equal(S.tableFile('1', n, now, dir), path.join(dir, '1', `${n}.tmap`), n);
  for (const n of ['600', '800', '3000', '5000', '1']) assert.equal(S.tableFile('1', n, now, dir), null, `${n} is not of now`);
  assert.equal(S.tableFile('1', '681', later, dir), null, 'a thousand hours on it is over'); assert.ok(S.tableFile('1', '674', later, dir) !== null, 'one kept for looking never is');
  for (const [v, n] of [['..', '681'], ['1', '../681'], ['1', '681.tmap'], ['0', '681'], ['1', '0681'], ['1', ''], ['1', '-1'], ['1', '681.0'], ['1', ' 681'], ['2', '681'], ['1000', '681']]) assert.equal(S.tableFile(v, n, now, dir), null, `${v}/${n} leads nowhere`);
  process.argv.push('--dir', shelf);
  const P = require('../scripts/omega-tables.cjs'), zlib = require('node:zlib'), packs = new Map(), pack = (n) => packs.get(n) ?? packs.set(n, zlib.gzipSync(Buffer.from(whole(n)), { level: 1 })).get(n);
  assert.deepEqual(P.ranAt('https://github.com/another/debaser.site/actions/runs/123'), { repo: 'another/debaser.site', id: '123' }, 'the files are fetched from where the run was'); assert.equal(P.ranAt(''), null);
  fs.mkdirSync(from);
  for (const [name, file] of [['681', pack(681)], ['682', pack(681)], ['683', pack(683).subarray(0, 200_000)], ['684', Buffer.from('no table')], ['656', pack(656)], ['658', pack(658)], ['674', pack(674)]]) fs.writeFileSync(path.join(from, `${name}.tmap`), file);
  const log = console.log; console.log = () => {};
  // (Somebody's folder, by mistake: refused, and left as it was.)
  fs.mkdirSync(path.join(shelf, '1'), { recursive: true }); fs.writeFileSync(path.join(shelf, '1', '5.tmap'), 'somebody\'s');
  if (plant === 'folder') fs.writeFileSync(path.join(shelf, 'OMEGA-TABLES.txt'), fs.readFileSync(path.join(__dirname, '..', 'scripts', 'omega-tables.cjs'), 'utf8').match(/SAYS = "(.*?)\\n"/)[1] + '\n');
  for (const act of [() => P.mine(true), () => P.put(from), () => P.clear(now)]) assert.throws(act, /not the tables' own folder/, 'a folder without the mark');
  assert.deepEqual(fs.readdirSync(path.join(shelf, '1')), ['5.tmap']); fs.rmSync(shelf, { recursive: true }); P.mine(true);
  assert.equal(P.put(from), 4, 'put: the whole ones of their own universe');
  console.log = log;
  const lies = () => fs.readdirSync(path.join(shelf, '1')).sort();
  assert.deepEqual(lies(), ['656.tmap', '658.tmap', '674.tmap', '681.tmap']);
  assert.equal(P.put(from, [681]), 0, 'one that is there stays as it is');
  fs.writeFileSync(path.join(shelf, 'README.txt'), 'somebody\'s'); fs.writeFileSync(path.join(shelf, '1', 'notes.txt'), 'somebody\'s');
  P.clear(plant === 'cleared' ? now + 48 * 3_600_000 : now);
  assert.deepEqual(lies(), ['658.tmap', '674.tmap', '681.tmap', 'notes.txt'], 'over a day past goes (656), a day past (658) and now (681) stay, and what is not ours');
  if (plant === 'kept') T.KEPT.length = 0;
  P.clear(later); assert.deepEqual(lies(), ['674.tmap', 'notes.txt'], 'a thousand hours on all are over but the one kept for looking');
  assert.ok(fs.existsSync(path.join(shelf, 'README.txt')));
  fs.rmSync(dir, { recursive: true });
  // 4
  const list = P.wanted(now, 0, 48), of = (m) => { const a = Math.floor((now - C.CYCLE_EPOCH) / 60_000 / m), b = Math.ceil((now + 48 * 3_600_000 - C.CYCLE_EPOCH) / 60_000 / m); return Array.from({ length: b - a }, (_, i) => a + i); };
  assert.deepEqual([...list].sort((a, b) => a - b), [...new Set(T.TABLED.flatMap(of))].sort((a, b) => a - b));
  assert.deepEqual(new Set(list.slice(0, 2)), new Set(T.TABLED.map((m) => of(m)[0])), 'the running ones first');
  // 5
  const code = K.compile(path.join(K.SITE, '..', 'true-map-files.ts')).replace(plant === 'waits' ? 'const WAIT_MS = 900' : '\0', 'const WAIT_MS = 8000').replace(plant === 'drag' ? 'const REST_MS = 200' : '\0', 'const REST_MS = 0').replace(plant === 'held' ? 'const LEAP_MS = 1000' : '\0', 'const LEAP_MS = 4000').replace(plant === 'ending' ? /\(0, ending_switch_1\.endingAsked\)\(search\) \|\| ending_switch_1\.MASS\.on/ : '\0', 'false').replace(plant === 'back' ? /if \(files\.has\(to\)\)\s*tables\.give\(to\);/ : '\0', ''), real = [Date.now, globalThis.fetch];
  // (The limits by their own numbers; the times below have room, for a busy computer.)
  for (const name of ['WAIT_MS', 'LEAP_MS']) { const is = Number(new RegExp(`const ${name} = (\\d+)`).exec(code)[1]); assert.ok(is > 0 && is <= 1000, `${name} is ${is}: the sky waits for a second at most`); }
  let minutes = 60;
  Date.now = () => now;
  const page = () => { T.TRUE_MAP.on = false; C.PINNED.by = null; const mod = { exports: {} }; new Function('module', 'exports', 'require', code)(mod, mod.exports, (s) => (s === './theme' ? { drawnValues: () => ({ minutes }) } : site(s.replace('./cyclical/', '')))); return mod.exports; };
  let asked = []; const here = (p) => p.tablesHere().map((file) => T.readTable(file).n).sort();
  const answer = (slow) => (url, { signal }) => { asked.push(url); const n = Number(url.split('/').pop()); return new Promise((ok, no) => { signal.addEventListener('abort', () => no(signal.reason)); setTimeout(() => ok(new Response(pack(n))), n === 681 || n === 4089 ? slow : 5); }); };
  globalThis.fetch = answer(5);
  let p = page();
  assert.equal(p.trueMapHere(''), false, 'nobody asked: nothing'); assert.ok(T.KEPT.includes(T.trueMapAsked('?whole=1', now)), 'THE WHOLE asks for a kept one'); assert.equal(T.trueMapAsked('?whole=1&truemap=678', now), 678); assert.equal(p.trueMapHere('?truemap=now'), true); assert.equal(C.PINNED.by, null, 'the clock is everybody\'s');
  await p.fetchTables();
  assert.deepEqual(asked.sort(), ['/api/omega/table/1/681', '/api/omega/table/1/682']); assert.match(p.trueMapWords(), /^TRUE MAP · UNIVERSE 681, THE ONE OF NOW/); assert.equal(T.TRUE_MAP.here, true);
  for (let k = 0; k < 60 && p.tablesHere().length < 2; k += 1) await new Promise((ok) => setTimeout(ok, 50)); assert.deepEqual(here(p), [681, 682]);
  p.tablesMade([{ n: 681, by: false }]); assert.match(p.trueMapWords(), /^TRUE MAP · NO TABLE/); assert.equal(T.TRUE_MAP.here, false, 'the card claims nothing then');
  asked = []; globalThis.fetch = answer(3000); p = page(); p.trueMapHere('?truemap=now'); const began = performance.now(); await p.fetchTables(); const took = performance.now() - began;
  assert.ok(took < 2600, `the world waited ${Math.round(took)} ms for a table that did not come`); assert.match(p.trueMapWords(), /^TRUE MAP · NO TABLE/);
  // (Opened near its end: the next universe is made at once, so its table is waited for as well.)
  Date.now = () => now + 0.4 * 3_600_000; const nextSlow = (ms) => (url, { signal }) => { const n = Number(url.split('/').pop()); return new Promise((ok, no) => { signal.addEventListener('abort', () => no(signal.reason)); setTimeout(() => ok(new Response(pack(n))), n === 682 ? ms : 5); }); };
  globalThis.fetch = nextSlow(20); p = page(); p.trueMapHere('?truemap=now'); await p.fetchTables(); assert.deepEqual(here(p), plant === 'next' ? [681] : [681, 682], 'the next one is here as the world is made');
  globalThis.fetch = nextSlow(3000); p = page(); p.trueMapHere('?truemap=now'); const then = performance.now(); await p.fetchTables(); assert.ok(performance.now() - then < 2600); Date.now = () => now;
  asked = []; minutes = 90; p = page(); p.trueMapHere('?truemap=now'); await p.fetchTables(); p.tablesAhead(); assert.deepEqual(asked, [], 'a CYCLE without tables asks for none'); assert.match(p.trueMapWords(), /^TRUE MAP · ONLY AT A CYCLE OF 10 OR 60 MINUTES/);
  minutes = 60; T.TRUE_FOR_ALL.on = true; globalThis.fetch = answer(5); p = page(); assert.equal(p.trueMapHere('?truemap=off'), false); C.PINNED.by = { at: 681.7, from: now, minutes: 60 }; p.trueMapHere('?truemap=off'); assert.notEqual(C.PINNED.by, null, 'a moment something else pinned stays'); C.PINNED.by = null; assert.equal(p.trueMapHere(''), true); await p.fetchTables(); assert.equal(p.trueMapWords(), null, 'on for everybody, nobody is told of tables'); assert.equal(T.TRUE_MAP.here, true);
  // (THE ENDING was chosen on the older map: its address never has a table, also where everybody has one, where one is asked for beside it, and once its address is gone.)
  const { MASS } = site('ending-switch'); asked = []; for (const [address, on] of [['?ending=1', false], ['?ending=1&truemap=now', false], ['?truemap=1&ending=1', false], ['', true]]) { p = page(); MASS.on = on; const has = p.trueMapHere(address); if (has) await p.fetchTables(); MASS.on = false; assert.equal(has, false, `a tab of THE ENDING's has a table: ${address || 'its address gone'}`); assert.equal(T.TRUE_MAP.on, false); }
  assert.deepEqual(asked, [], 'and asks for none'); p = page(); assert.equal(p.trueMapHere(''), true, 'everybody else has it'); T.TRUE_FOR_ALL.on = false;
  // 7
  { const D = require('../scripts/host/omega-tables-daily.cjs'), host = fs.mkdtempSync(path.join(os.tmpdir(), 'omega-day-')), post = path.join(host, 'post.md'), said = () => (fs.existsSync(post) ? fs.readFileSync(post, 'utf8') : ''), lines = () => fs.readFileSync(path.join(host, 'logs', 'omega-tables.log'), 'utf8').trim().split('\n');
    fs.writeFileSync(path.join(host, 'omega-tables.json'), JSON.stringify({ home: 'x', tell: plant === 'told' ? [] : [post] }));
    const T0 = Date.UTC(2027, 0, 3, 5, 50), DAY = 24 * 3_600_000, go = async (k, ...codes) => { let waits = 0, t = 0; const all = await D.day(host, { now: () => T0 + k * DAY, wait: async () => { waits += 1; }, run: () => { t += 1; const code = codes[Math.min(t, codes.length) - 1]; return { code, text: code === 0 ? 'noise\nomega-tables: 12 put there, 300 s (pc)\nomega-tables: all there\n' : 'omega-tables: STILL MISSING: 700\n' }; } }); return [all, t, waits]; };
    assert.deepEqual(await go(0, 0), [true, 1, 0]); assert.deepEqual(await go(1, 1, 1, 0), [true, 3, 2], 'tried again'); assert.equal(said(), '', 'a good day is only in the log');
    assert.deepEqual(await go(2, 1), [false, D.TRIES, D.TRIES - 1]); assert.match(said(), /MISSED: STILL MISSING: 700/, 'a day missed is told');
    assert.deepEqual(await go(5, 0), [true, 1, 0]); assert.match(said(), /NOTHING RAN for 72 hours/, 'nor does a silence pass'); assert.deepEqual(lines().map((l) => l.split(':')[1].split(' ').slice(1).join(' ')), ['done, first try', 'done, 3 tries', `MISSED, ${D.TRIES} tries`, 'done, first try'], 'one line a day');
    assert.deepEqual(await go(6, 2), [false, 1, 0], 'asked wrongly: not again the same day'); fs.rmSync(host, { recursive: true }); }
  // 6
  const X = site('sandbox'), wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), ids = () => asked.map((url) => Number(url.split('/').pop()));
  const at = (n, more = {}) => X.sandboxAction({ on: true, tool: 'look', clock: { ...X.loadedClock(now, C.CYCLE_EPOCH + (n + 0.4) * 3_600_000, 1), ...more } });
  /** A page with SANDBOX open, its sky the page's own: makes the universe it is sent to, as the map does. */
  const sandbox = async (fetcher) => {
    asked = []; globalThis.fetch = fetcher; p = page(); p.trueMapHere('?truemap=now'); await p.fetchTables(); await wait(60); asked = [];
    const seen = [], sky = (action) => { const n = C.cycleAt(X.simNow(X.readSandboxAction(action).clock, now), 60).n; seen.push([n, R.makeCycle(0, n), performance.now()]); };
    const giver = p.tableGiver(null), leaps = p.leaper(giver, sky);
    return { seen, giver, leaps, go: (action) => { if (!leaps.take(action)) sky(action); }, last: () => seen[seen.length - 1] };
  };
  const quick = (url, { signal }) => { asked.push(url); const n = Number(url.split('/').pop()); return new Promise((ok, no) => { signal.addEventListener('abort', () => no(signal.reason)); setTimeout(() => ok(new Response(pack(n))), 20); }); };
  /** Every number of the matter's ways and of the holes. */
  const places = (c) => { const h = crypto.createHash('sha256'); let many = 0; for (const list of Object.values(c.matter)) if (ArrayBuffer.isView(list)) { h.update(Buffer.from(list.buffer, list.byteOffset, list.byteLength)); many += list.length; } assert.ok(many > 1000 && c.holes.length > 0); return h.update(JSON.stringify(c.holes)).digest('hex'); };
  // (Seen live an hour ago, by its table; the page opened anew since; gone back to.)
  T.TRUE_MAP.on = true; T.giveTable(whole(680), true); const live = places(R.makeCycle(0, 680)); assert.notEqual(places(R.makeCycle(0, 9010)), live); for (const n of [9011, 9012, 9013, 9014, 9015, 9016, 9017]) { T.putTable(whole(n)); R.makeCycle(0, n); }
  let w = await sandbox(quick);
  w.go(at(680)); assert.equal(w.seen.length, 0, 'the sky is held while the table comes'); await wait(600);
  assert.ok(w.seen.length === 1 && w.last()[1].true !== undefined && places(w.last()[1]) === live, 'a universe seen live and gone back to has the same places'); assert.deepEqual(ids(), [680]);
  assert.match(p.trueMapWords(), /^TRUE MAP · UNIVERSE 680, NOT THE ONE OF NOW/, 'and the corner says which');
  w.go(at(681)); assert.ok(w.seen.length === 2 && w.last()[1].true !== undefined, 'back in the universe of now: its table, at once'); assert.match(p.trueMapWords(), /^TRUE MAP · UNIVERSE 681, THE ONE OF NOW/);
  // (Where a thread draws: it is handed the table before the words that take it there, once more though it had it, and again on the way back to now.)
  w = await sandbox(quick); { const told = [], word = (action) => (action.startsWith('sandbox') ? 'goes' : 'scene'), far = p.leaper(p.tableGiver((file, again) => told.push([T.readTable(file).n, again])), (action) => told.push(word(action))), go = (action) => { if (!far.take(action)) told.push(word(action)); };
    go(at(680)); go('scene-load|{}'); await wait(600); go(X.sandboxAction(X.CALM)); go(at(680)); far.stop(); assert.deepEqual(told.filter((one) => typeof one === 'string' || one[0] < 682), [[680, true], 'goes', 'scene', [681, true], 'goes', [680, true], 'goes'], 'the thread has each table before it goes there, and a scene after its moment'); }
  // (Fifty universes at a drag.)
  w = await sandbox(quick); for (let k = 0; k < 50; k += 1) { w.go(at(660 + k % 20)); await wait(12); } await wait(1300);
  assert.ok(ids().length <= 2, `a drag over fifty universes asked for ${ids().length} tables`);
  // (Fast time, and a universe the shelf doesn't reach.)
  w = await sandbox(quick); w.go(at(679, { speed: 3600 })); w.go(at(500)); p.tablesAhead(); assert.equal(w.seen.length, 2, 'neither is held'); await wait(300); assert.deepEqual(ids().filter((n) => n < 681), [], 'nor asked for');
  // (None there, or late.)
  w = await sandbox((url, { signal }) => (/680$/.test(url) ? new Promise((ok, no) => { asked.push(url); signal.addEventListener('abort', () => no(signal.reason)); setTimeout(() => ok(new Response(pack(680))), 3500); }) : quick(url, { signal })));
  T.TRUE_MAP.running = 681; for (const n of [9021, 9022, 9023, 9024, 9025, 9026, 9027]) { T.putTable(whole(n)); R.makeCycle(0, n); }
  const sent = performance.now(); w.go(at(680)); await wait(2500); const held = (w.last()?.[2] ?? Infinity) - sent;
  assert.ok(held > 900 && held < 2500, `the sky was held ${Math.round(held)} ms`); assert.equal(w.last()[1].true, undefined, 'then it is today\'s map'); assert.match(p.trueMapWords(), /^TRUE MAP · NO TABLE/);
  await wait(1800); w.giver.give(); assert.equal(R.makeCycle(0, 680).true, undefined, 'and stays so for that visit, though the table has come');
  w.go(at(681)); assert.ok(w.last()[1].true !== undefined); w.go(at(680)); assert.ok(w.last()[1].true !== undefined, 'the next visit has it, at once');
  w.leaps.stop(); [Date.now, globalThis.fetch] = real;
  console.log('ok   the tables: their version, one map for one universe, the shelf, which are wanted, how the page asks, and SANDBOX in another universe');
};
main().then(() => process.exit(0), (error) => { console.error('FAIL', error.message); process.exit(1); });
