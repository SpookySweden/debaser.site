/*
 * How many claims a test really asked (coordinator, 2026-12-25: ten of main's tests had asked nothing for an afternoon, and it hid among the other reds).
 *
 * Read in front of a test (`node --require`, CLAIMS_DIR set; scripts/run-checks.cjs does it) it notes each PLACE in the test's text from which `assert.equal`, `.ok` and the rest were asked: once a place, however often
 * a loop comes by, so that the number is the same tomorrow. It looks on as the function is fetched, and hands out Node's own: what a red claim says does not change. The processes a test starts are counted in with it.
 * A test that doesn't ask by `assert` is counted by the lines it says (`ok ...`, `caught ...`), or by its own count (`16 held`, `341 claims`); one that says neither can't be counted, and that is said.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const NAMES = ['ok', 'equal', 'notEqual', 'deepEqual', 'notDeepEqual', 'strictEqual', 'notStrictEqual', 'deepStrictEqual', 'notDeepStrictEqual', 'partialDeepStrictEqual', 'throws', 'doesNotThrow', 'rejects', 'doesNotReject', 'match', 'doesNotMatch', 'ifError', 'fail'];
const raw = (_, sites) => sites;

function look(dir) {
  const places = new Set();
  // (To look where a question comes from takes some microseconds, and there are loops of a million: after 20,000 of one kind only every 64th is looked at. So a place of the same kind that comes once, after such
  // a loop, may be missed; the number is the same in every run all the same.)
  const note = (from, asked) => {
    if (asked > 20000 && (asked & 63) !== 0) return;
    const [limit, prepare] = [Error.stackTraceLimit, Error.prepareStackTrace];
    Error.stackTraceLimit = 1;
    Error.prepareStackTrace = raw;
    const at = {};
    Error.captureStackTrace(at, from);
    const site = at.stack?.[0];
    [Error.stackTraceLimit, Error.prepareStackTrace] = [limit, prepare];
    if (typeof site?.getLineNumber === 'function') places.add(`${path.basename(site.getFileName() ?? '')}:${site.getLineNumber()}:${site.getColumnNumber()}`);
  };
  const assert = require('node:assert');
  for (const one of new Set([assert, assert.strict])) {
    for (const name of NAMES) {
      const was = Object.getOwnPropertyDescriptor(one, name);
      if (was === undefined || !was.configurable || was.get !== undefined) continue;
      let [it, asked] = [was.value, 0];
      const get = () => { asked += 1; note(get, asked); return it; };
      Object.defineProperty(one, name, { configurable: true, enumerable: was.enumerable, get, set: (to) => { it = to; } });
    }
  }
  process.on('exit', () => {
    if (places.size === 0) return;
    try { fs.writeFileSync(path.join(dir, `${process.pid}-${require('node:worker_threads').threadId}.json`), JSON.stringify([...places])); } catch { /* the folder is gone: nobody asks any more */ }
  });
}
if (process.env.CLAIMS_DIR && module.parent?.id === 'internal/preload') look(process.env.CLAIMS_DIR);

/** The lines in which a test says a claim of its own. */
const linesOf = (said) => String(said).split('\n').filter((line) => /^\s*(?:ok|pass|fail|red|holds?|held|caught|not ok|✓|\d+[.)])(?:\b|\s|$)/i.test(line)).length;

/** What a test counted itself: `16 held`, `341 claims`, `107 passed`, `13/13 checks passed`. */
const countIn = (said) => Math.max(0, ...[...String(said).matchAll(/(?<![\d.,])(\d+) (?:held|passed|claims?|checks?|cases|tests?)\b/g)].map(([, n]) => Number(n)));

/**
 * A folder for one test's notes, what to start it with, and the count at its end: the places, or the lines if there are more of those. `broke`: what a crash said. A place it points to was only being got ready
 * (`assert.ok(require('./missing.js'))`): nothing was asked there.
 */
function counter() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'claims-'));
  const env = { ...process.env, CLAIMS_DIR: dir, NODE_OPTIONS: `${process.env.NODE_OPTIONS ?? ''} --require "${__filename.split(path.sep).join('/')}"`.trim() };
  const end = (said, broke = '') => {
    const places = new Set();
    try {
      for (const file of fs.readdirSync(dir)) for (const place of JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'))) places.add(place);
      fs.rmSync(dir, { recursive: true, force: true });
    } catch { /* one half written: the others count */ }
    const asked = [...places].filter((place) => !broke.includes(`${place.slice(0, place.lastIndexOf(':'))}:`));
    return Math.max(asked.length, linesOf(said), countIn(said));
  };
  return { env, end };
}

/** `now`: test -> claims in this run; `before`: test -> claims in its last green run. In words, and the tests that asked fewer than before. */
function compare(now, before) {
  const names = Object.keys(now);
  const known = names.filter((name) => before[name] !== undefined);
  const sum = (from, list) => list.reduce((all, name) => all + from[name], 0);
  // (Hundreds of thousands are what a loop came by, counted by the test itself: there a tenth is chance.)
  const fewer = known.filter((name) => now[name] < before[name] * (before[name] > 1000 ? 0.9 : 1));
  const none = names.filter((name) => now[name] === 0);
  const said = [
    `${names.length} test${names.length === 1 ? '' : 's'} asked ${sum(now, names)} claims`,
    ...(known.length === 0 ? [] : [`(the last green run: ${sum(before, known)}${known.length < names.length ? `, for the ${known.length} that were in it, which now asked ${sum(now, known)}` : ''})`]),
    ...(none.length ? [`(${none.length} ask in a way of their own that can't be counted)`] : []),
  ].join(' ');
  return { said, fewer: fewer.map((name) => `${name} ${now[name]} of ${before[name]}`) };
}
/** The line a run leaves for scripts/fleet.cjs, and back. */
const write = (now) => `CLAIMS ${Object.entries(now).map(([name, n]) => `${name} ${n}`).join(', ')}`;
const read = (text) => Object.fromEntries([...(String(text).match(/^CLAIMS .*$/m)?.[0] ?? '').matchAll(/(check-[\w.-]+\.cjs) (\d+)/g)].map(([, name, n]) => [name, Number(n)]));
/** The last green run's numbers (`fleet.cjs --learn` writes them). */
function table() { try { return JSON.parse(fs.readFileSync(path.join(__dirname, 'fleet-claims.json'), 'utf8')); } catch { return {}; } }

/** What is "before" from now on. A green test that asked fewer keeps its old number, or the finding would be gone after one run: `--fewer-ok` once it is known to be right. */
function learn(before, now, fewerOk = false) {
  const all = { ...before };
  for (const [name, n] of Object.entries(now)) all[name] = fewerOk ? n : Math.max(n, before[name] ?? 0);
  return Object.fromEntries(Object.entries(all).sort(([a], [b]) => (a < b ? -1 : 1)));
}

module.exports = { learn, compare, countIn, counter, linesOf, read, table, write };
