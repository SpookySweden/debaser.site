#!/usr/bin/env node
/*
 * THE TRUE MAP'S TABLES (app/lib/backdrops/cyclical/true-map.ts says what one is): makes the ones that are wanted, puts them where the site reads them, and clears the old ones. The one program that writes in that folder (`table-shelf.ts`).
 *
 *   node scripts/omega-tables.cjs                          what is wanted, what is there
 *   node scripts/omega-tables.cjs --fill                   makes what is missing for the next 48 hours, puts it there, clears what is over
 *        --hours 48     how far ahead
 *        --on pc,github   where they are made, in this order (that is the default): the gaming PC while nobody plays there, else GitHub's computers. Neither free: not today; the hours ahead are for that.
 *                         SERVER is the live site: it makes none, it only looks through what comes, puts it there and serves it. (OMEGA_TABLES_LANE: the gaming PC's lane, `heavy-step.cjs`; not set: no gaming PC.)
 *        --most 20      no more than so many now
 *   node scripts/omega-tables.cjs --put <folder>           only puts tables made somewhere (each looked through first)
 *   (They are made by Temp/TRUE-WEB/many.cjs, which is what runs on the other computers.)
 *   --dir <folder>      another shelf than SERVER's (a test)
 *   --new-shelf         the folder is not there yet, or is empty: begin it (with its mark, `SHELF`). A folder without that mark is never written in and never cleared.
 *
 * By hand, or once a day by `scripts/host/omega-tables-daily.cjs` (which says how to stop that).
 * While a game or a match is on nothing is sent and nothing fetched (the file MATCH-ON; the lane asks for games itself); from GitHub the files come no faster than `RATE`.
 * Exit: 0 all that was wanted is there, 1 something is missing still, 2 asked wrongly.
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), crypto = require('node:crypto'), { spawn, spawnSync, execFileSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..'), MAKER = path.join(ROOT, 'Temp', 'TRUE-WEB');
const kit = () => require(path.join(MAKER, 'kit.cjs'));
const opt = (name, or) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]; };
const has = (name) => process.argv.includes(`--${name}`);
const say = (text) => console.log(`omega-tables: ${text}`);
const sha = (data) => crypto.createHash('sha256').update(data).digest('hex');
const HOUR = 3_600_000;
/** Bytes a second from GitHub: a tenth of SERVER's line. */
const RATE = 3_000_000;
/** So many are made at a time: a quarter of an hour on the gaming PC. */
const PORTION = 48;
/** The file that is there while a game or a match is on, in the folder `sessions` beside the site's other big files. (That folder not there: nobody can say, so it counts as on.) */
const matchFile = () => process.env.MATCH_ON_FILE || path.join(path.dirname(kit().load(path.join(__dirname, '..', 'app/lib/leaguebot/builds/builds-store.ts')).DEFAULT_BUILDS_DIR), 'sessions', 'MATCH-ON');
const LANE = process.env.OMEGA_TABLES_LANE || '';
/** The file that says a folder is this program's own. */
const SHELF = 'OMEGA-TABLES.txt', SAYS = "THE TRUE MAP's tables, for the site. Made, put here and cleared by scripts/omega-tables.cjs alone.\n";

/** The universes from `back` hours ago to `ahead` hours on, at every CYCLE that has tables; the soonest first. */
function wanted(now, back, ahead) {
  const { CYCLE_EPOCH } = kit().site('cycle'), { TABLED } = kit().site('true-map'), at = new Map();
  for (const minutes of TABLED) {
    const long = minutes * 60_000;
    for (let n = Math.floor((now - back * HOUR - CYCLE_EPOCH) / long); CYCLE_EPOCH + n * long < now + ahead * HOUR; n += 1) at.set(n, Math.min(at.get(n) ?? Infinity, CYCLE_EPOCH + n * long));
  }
  return [...at].sort((a, b) => a[1] - b[1]).map(([n]) => n);
}
const version = () => String(kit().site('true-map').TABLE_VERSION);
const shelf = () => opt('dir', process.env.OMEGA_TABLES_DIR || kit().load(path.join(ROOT, 'app/lib/backdrops/cyclical/table-shelf.ts')).tablesDir());
const NAME = /^([1-9]\d{0,6})\.tmap$/;
const there = (dir) => new Set(fs.existsSync(dir) ? fs.readdirSync(dir).map((name) => NAME.exec(name)?.[1]).filter(Boolean).map(Number) : []);

/** Why this file is no table of universe `n`, or null. Read by the site's own reader. */
function wrongWith(file, n) {
  let bytes;
  try { bytes = require('node:zlib').gunzipSync(file); } catch { return 'it cannot be unpacked'; }
  const table = kit().site('true-map').readTable(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
  if (table === null) return 'it is no table';
  if (table.n !== n) return `it is universe ${table.n}'s`;
  if (table.cols !== 256 || table.rows !== 128) return `its sheet is ${table.cols} by ${table.rows}`;
  for (let k = 1; k < 8; k += 1) if (!(table.grow[k] > table.grow[k - 1])) return 'its moments do not follow one another';
  // (By gravity some pieces always go far, and none farther than half round the map.)
  let far = 0;
  for (const v of table.sheet) far = Math.max(far, Math.abs(v));
  return far < 65536 * 0.03 || far >= 65536 * 0.49 ? `its farthest piece has gone ${(far / 65536).toFixed(3)} of the map` : null;
}
/** Throws unless the folder is the shelf: it has the mark, and says what the mark says. */
function mine(begin = false) {
  const dir = shelf(), mark = path.join(dir, SHELF);
  if (begin && (!fs.existsSync(dir) || fs.readdirSync(dir).length === 0)) { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(mark, SAYS); }
  if (!fs.existsSync(mark) || fs.readFileSync(mark, 'utf8').replace(/\r\n/g, '\n') !== SAYS) throw new Error(`${dir} is not the tables' own folder (no ${SHELF} in it): nothing is written there and nothing cleared`);
  return dir;
}
/** Puts what lies in `from` on the shelf: each looked through, written beside its place, read back, and only then given its name. One that is there already stays. */
function put(from, only = null) {
  const dir = path.join(mine(), version());
  fs.mkdirSync(dir, { recursive: true });
  let many = 0;
  for (const name of fs.readdirSync(from)) {
    const n = Number(NAME.exec(name)?.[1]);
    if (!n || (only !== null && !only.includes(n))) continue;
    const to = path.join(dir, `${n}.tmap`), file = fs.readFileSync(path.join(from, name)), wrong = wrongWith(file, n);
    if (wrong !== null) { say(`${n} NOT TAKEN: ${wrong}`); continue; }
    if (fs.existsSync(to)) continue;
    const beside = `${to}.${process.pid}.new`;
    fs.writeFileSync(beside, file);
    if (sha(fs.readFileSync(beside)) !== sha(file)) { fs.rmSync(beside); say(`${n} NOT TAKEN: it did not read back as it was written`); continue; }
    fs.renameSync(beside, to);
    many += 1;
  }
  return many;
}
/** Takes away the tables of universes that were over a day ago, of every version, and what a run that was broken off left half written. Those kept for looking (`KEPT`) stay whatever the day. Nothing else in the folder is touched. */
function clear(now) {
  const dir = mine(), keep = new Set([...wanted(now, 24, 24 * 14), ...kit().site('true-map').KEPT]);
  let many = 0;
  for (const v of fs.readdirSync(dir).filter((name) => /^[1-9]\d{0,2}$/.test(name) && fs.lstatSync(path.join(dir, name)).isDirectory())) for (const name of fs.readdirSync(path.join(dir, v))) {
    const file = path.join(dir, v, name), half = /^[1-9]\d{0,6}\.tmap\.\d+\.new$/.test(name) && Date.now() - fs.statSync(file).mtimeMs > HOUR;
    if (half || (NAME.test(name) && !keep.has(Number(NAME.exec(name)[1])))) { fs.rmSync(file); many += 1; }
  }
  return many;
}

const playing = (file = matchFile()) => fs.existsSync(file) || !fs.existsSync(path.dirname(file));
const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();
/** The gaming PC, by the lane everybody uses: it says no by itself while a game is on there. Not begun there in `BEGINS`: it is off, busy or being played on, and the wait ends (the lane gives the
 * place in its queue back when who asked is gone). Once begun it is never given up from here, for nobody could stop it there: it stops by itself (`many.cjs --minutes`), and this waits for that. */
const BEGINS = Number(process.env.OMEGA_TABLES_BEGINS_MS || 10 * 60_000), THERE = 45;
async function byPC(list, out) {
  if (!LANE || !fs.existsSync(LANE)) return say('the gaming PC: its lane is not on this computer');
  const inTemp = path.relative(ROOT, out).replace(/\\/g, '/');
  const child = spawn(process.execPath, [LANE, 'TABLES', '--on', 'gaming-pc', '--', 'node', 'Temp/TRUE-WEB/many.cjs', '--n', list.join(','), '--out', inTemp, '--at-once', '4', '--minutes', String(THERE)], { cwd: ROOT, stdio: ['ignore', 'pipe', 'inherit'], windowsHide: true });
  const end = (words) => { say(words); child.kill(); };
  let hangs = null;
  const begins = setTimeout(() => end('the gaming PC cannot take them now'), BEGINS);
  child.stdout.on('data', (part) => { process.stdout.write(part); if (hangs === null && /worker: started/.test(String(part))) { clearTimeout(begins); hangs = setTimeout(() => end('the gaming PC: its lane does not answer, and what ran there has ended by itself'), (THERE + 20) * 60_000); } });
  const code = await new Promise((done) => { child.on('close', done); child.on('error', () => done(1)); });
  clearTimeout(hangs); clearTimeout(begins);
  if (code !== 0) say('the gaming PC did not make them (said above)');
}
/** Where a run was, by its own address: the fleet has more than one place, and its files are kept where it ran. */
const ranAt = (url) => { const [, repo, id] = /github\.com\/([^/]+\/[^/]+)\/actions\/runs\/(\d+)/.exec(url) ?? []; return id === undefined ? null : { repo, id }; };
/** GitHub's computers, by the fleet: four of them, three side by side on each; the files fetched slowly. */
async function byGitHub(list, out) {
  const four = [0, 1, 2, 3].map((k) => list.filter((_, i) => i % 4 === k)).filter((part) => part.length > 0), result = path.join(out, 'run.json');
  const minutes = Math.ceil((four[0].length / 3) * 1.6) + 6;
  const r = spawnSync(process.execPath, ['scripts/fleet.cjs', 'TABLES', '--where', 'origin', '--single', '--no-main', '--minutes', String(minutes), '--keep', 'Temp/omega-tables', '--result', result, '--', ...four.map((part) => `node Temp/TRUE-WEB/many.cjs --n ${part.join(',')} --out Temp/omega-tables --at-once 3`)], { cwd: ROOT, stdio: 'inherit', windowsHide: true });
  const run = fs.existsSync(result) ? ranAt(JSON.parse(fs.readFileSync(result, 'utf8')).url) : null;
  if (run === null) return say(`GitHub did not make them (${r.status})`);
  for (const line of execFileSync('gh', ['api', `repos/${run.repo}/actions/runs/${run.id}/artifacts`, '--jq', '.artifacts[] | "\\(.id) \\(.name)"'], { encoding: 'utf8' }).trim().split('\n').filter(Boolean)) {
    if (playing()) return say('a match has begun: the rest stays at GitHub');
    const [id, name] = line.split(' '), zip = path.join(out, `${name}.zip`);
    await slowly(['api', `repos/${run.repo}/actions/artifacts/${id}/zip`], zip);
    spawnSync(process.platform === 'win32' ? path.join(process.env.SystemRoot, 'System32', 'tar.exe') : 'unzip', process.platform === 'win32' ? ['-xf', zip, '-C', out] : ['-oq', zip, '-d', out], { windowsHide: true });
    fs.rmSync(zip, { force: true });
  }
}
/** What `gh` gives, into a file, no faster than `RATE`. */
function slowly(args, file) {
  return new Promise((done, fail) => {
    const child = spawn('gh', args, { stdio: ['ignore', 'pipe', 'inherit'], windowsHide: true }), to = fs.createWriteStream(file), from = Date.now();
    let came = 0;
    child.stdout.on('data', (part) => {
      came += part.length;
      to.write(part);
      const early = (came / RATE) * 1000 - (Date.now() - from);
      if (early > 20) { child.stdout.pause(); setTimeout(() => child.stdout.resume(), early); }
    });
    child.stdout.on('end', () => to.end(() => done()));
    child.on('error', fail);
  });
}

async function main() {
  if (has('new-shelf')) say(`the shelf: ${mine(true)}`);
  if (has('put')) { say(`${put(path.resolve(opt('put')))} put in ${shelf()}`); return 0; }
  const now = Date.now(), list = wanted(now, 0, Number(opt('hours', '48'))), dir = path.join(shelf(), version()), missing = () => { const got = there(dir); return list.filter((n) => !got.has(n)); };
  say(`version ${version()}: ${list.length} wanted, ${list.length - missing().length} there, in ${dir}`);
  if (!has('fill')) { const less = missing(); if (less.length) say(`missing: ${less.slice(0, 12).join(', ')}${less.length > 12 ? ` and ${less.length - 12} more` : ''}`); return less.length ? 1 : 0; }
  mine();
  if (git('status', '--porcelain', '--', 'Temp/TRUE-WEB', 'app/lib/backdrops/cyclical', 'scripts/omega-tables.cjs')) { say('the maker or the map has changes that are not committed: a table is only made from what is'); return 2; }
  const most = missing().slice(0, Number(opt('most', '1000'))), places = String(opt('on', 'pc,github')).split(',');
  // (In portions, the soonest first: each is put there as soon as it is made. A place that could not make one is not asked for the next.)
  while (places.length > 0) {
    const where = places[0], need = most.filter((n) => !there(dir).has(n)).slice(0, PORTION);
    if (need.length === 0) break;
    if (playing()) { say(`a match is on: not ${where}`); places.shift(); continue; }
    const out = path.join(ROOT, 'Temp', 'omega-tables', `${process.pid}-${where}`), began = Date.now();
    fs.mkdirSync(out, { recursive: true });
    say(`${need.length} to be made: ${where}`);
    if (where !== 'pc' && where !== 'github') { say(`no such place: ${where}`); return 2; }
    // (What goes wrong at a place is that place's alone: what came from it is still looked through, and the old ones are still cleared.)
    try { await (where === 'pc' ? byPC : byGitHub)(need, out); } catch (error) { say(`${where}: ${String(error.message).split('\n')[0]}`); }
    const came = put(out, need);
    if (came < need.length) places.shift();
    say(`${came} put there, ${Math.round((Date.now() - began) / 1000)} s (${where})`);
    fs.rmSync(out, { recursive: true, force: true });
  }
  say(`${clear(now)} old ones cleared`);
  const less = most.filter((n) => !there(dir).has(n));
  say(less.length ? `STILL MISSING: ${less.join(', ')}` : 'all there');
  return less.length ? 1 : 0;
}
module.exports = { ranAt, matchFile, playing, wanted, wrongWith, mine, put, clear };
if (require.main === module) main().then((code) => { process.exitCode = code; }).catch((error) => { say(`broke off: ${error.message}`); process.exitCode = 1; });
