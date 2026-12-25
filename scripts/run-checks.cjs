/*
 * Runs every scratch check that does not need the network (run from the root):
 *   node scripts/run-checks.cjs
 *
 * **Tracked in `scripts/`, not `Temp/`.** It lived in the gitignored scratch folder for most of this
 * project's life, which meant a fresh clone had no check runner at all - and, worse, that a *fix* to the
 * runner stayed on one machine. Most of the checks are still scratch files (`Temp/check-*.cjs`): they are
 * written against whatever is being worked on and are not a suite the site ships. What is tracked is the
 * thing that runs them - and a check the documentation points at by name, such as the deployed-site one
 * (`scripts/check-deployed.cjs`, also run standalone as `npm run deployed`), is tracked with it. Both
 * directories are scanned for `check-*.cjs` for that reason.
 *
 * Each check documents its own steps in a header comment - the `npx tsc ...` lines that
 * compile the few modules it needs - so those are read from the file and run before it, in
 * order. The ones that need Supabase credentials (`--env-file=.env.local` in their header)
 * and a browser are left out: they are live checks, run by hand against the deployed
 * project.
 *
 * A live check needs a session to ask the database anything (a policy needs one, and a tag needs
 * two accounts), so it signs in as the kept test accounts TEST ACCOUNT A-D - never a new account.
 * They are hidden from every list of people on the site (`profiles.is_hidden`), so a run leaves
 * nothing on /users. Checks used to sign a new account up per run (284 of the 293 accounts on
 * 2026-09-29 were this runner's); any old leftovers are still cleared with:
 *
 *     npm run db:sweep:review    the list, and it changes nothing
 *     npm run db:sweep           the same list, then the removal
 *
 * `scripts/sweep-throwaways.cjs` is that pair. It holds no SQL of its own - it runs the two
 * reviewed files in `supabase/cleanup/` in order, review first, so the survivors are read before
 * they are assumed. It used to say "in the SQL editor", which was two manual steps nobody could
 * run from a clone.
 */
const { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { join, relative } = require('node:path');
const { changedFiles, pickChecks, newestStamp, fullRunDue, NIGHT_STAMPS } = require('./checks-changed.cjs');
const KNOWN_RED = require('./known-red-checks.cjs');

/**
 * Where the checks live. `Temp/` holds the scratch ones, written against whatever is being worked on;
 * `scripts/` may also hold one, when a check is a *tool* the documentation points at by name and a fresh
 * clone therefore has to have it. `check-deployed.cjs` is that case - it was in `Temp/` and tracked
 * nowhere, and moving it to `scripts/` silently left it out of this suite, because this loop globbed one
 * directory. It globs both now: **a check that leaves the suite by being tidied is the same fault as a
 * check that never fails**, and it is worse, because the run still says "all passed".
 */
const CHECK_DIRS = [existsSync('Temp') ? 'Temp' : join(__dirname, '..', 'Temp'), __dirname];
const ROOT = join(__dirname, '..');

const SKIP = new Set([
  'check-channel-binding.cjs',
  'check-beatbox-songs.cjs',
  'check-beatbox-ui.cjs',
  'check-full-window-ui.cjs',
  'check-comms-live.cjs',
  'check-comms-two-accounts.cjs',
  'check-live-shape.cjs',
  'check-live-tag-filter.cjs',
  'check-lore-schema.cjs',
  'check-music-bucket.cjs',
  'check-games-live.cjs',
  'check-notifications-schema.cjs',
  'check-realtime-events.cjs',
  'check-realtime-scope.cjs',
  'check-resend.cjs',
]);

/**
 * `--only <prefix>` narrows the run to the checks whose name starts with it (`npm run checks:web`).
 * `--changed` narrows it to the checks this work can affect (`npm run checks:changed`, `checks-changed.cjs`).
 */
const onlyAt = process.argv.indexOf('--only');
const ONLY = onlyAt === -1 ? 'check-' : process.argv[onlyAt + 1];
if (!ONLY || !ONLY.startsWith('check-')) throw new Error('--only needs a prefix starting with "check-"');

/** Every `check-*.cjs` in either directory, as `{ dir, name }`, in name order and deduplicated by name. */
const files = [];
const seen = new Set();
for (const dir of CHECK_DIRS) {
  for (const name of readdirSync(dir).sort()) {
    if (!name.startsWith(ONLY) || !name.endsWith('.cjs')) continue;
    if (SKIP.has(name) || seen.has(name)) continue;
    seen.add(name);
    files.push({ dir, name });
  }
}
files.sort((a, b) => a.name.localeCompare(b.name));

const CHANGED = process.argv.includes('--changed');
/** The last whole-suite run on this machine: `checks:changed` says when another is due (a week, or a failure). */
const LAST_FULL_RUN = join(ROOT, 'Temp', '.last-full-checks.json');
const LAST_RUN = join(ROOT, 'Temp', '.last-checks-run.json');

if (CHANGED) {
  const changed = changedFiles();
  const inRepo = files.map(({ dir, name }) => ({ name, path: relative(ROOT, join(dir, name)).split('\\').join('/') }));
  const total = files.length;

  if (changed === null) {
    console.log('Git cannot compare with origin/main here (try `git fetch`), so running everything.');
  } else {
    const { all, picked } = pickChecks(changed, inRepo);
    files.splice(0, total, ...files.filter(({ name }) => picked.has(name)));

    console.log(`${changed.length} changed file(s); ${files.length} of ${total} checks can be affected.`);
    if (all) console.log(`Running everything, because ${all} changed.`);
    else if (files.length === 0) console.log('No check knows these files: verify and the live read are the proof.');
  }

  const state = fullRunDue({
    own: newestStamp([LAST_FULL_RUN]),
    // Temp/.night-last-full.json: SERVER's newest night stamp, sent along when the lane runs this on a worker (R1201-08).
    night: newestStamp([...(process.env.DEBASER_NIGHT_STAMP ? [process.env.DEBASER_NIGHT_STAMP] : NIGHT_STAMPS), join(ROOT, 'Temp', '.night-last-full.json')]),
    knownRed: KNOWN_RED.map(({ check }) => check),
  });
  if (state !== null) console.log(`*** FULL RUN DUE: npm run checks (last: ${state}) ***`);
  console.log('');
}

/**
 * `--names a.cjs,b.cjs` keeps only those checks, `--skip-names a.cjs,b.cjs` leaves them out, after `--changed` has picked
 * (R1130-36, 2026-11-30). The heavy-step lane splits a `checks:changed` this way: the checks that need SERVER (the
 * database, a key, a local server, the build) run there, the rest on a worker, with one combined list at the end.
 * A run narrowed by name is never a whole run: it keeps compiled output and writes no full-run stamp (WHOLE below).
 */
const BY_NAME = process.argv.includes('--names') || process.argv.includes('--skip-names');
const WHOLE = !CHANGED && onlyAt === -1 && !BY_NAME;
for (const flag of ['--names', '--skip-names']) {
  const at = process.argv.indexOf(flag);
  if (at === -1) continue;
  const names = new Set(String(process.argv[at + 1] || '').split(',').map((n) => n.trim()).filter(Boolean));
  const keep = files.filter(({ name }) => names.has(name) === (flag === '--names'));
  console.log(`${flag} ${names.size}: ${keep.length} of ${files.length} checks run here\n`);
  files.splice(0, files.length, ...keep);
}

// On SERVER, started by nobody but a hand: away with it (scripts/not-here.cjs). Some checks copy this file into a folder of their own without that one: there all is as it was.
if (existsSync(join(__dirname, 'not-here.cjs'))) {
  const away = require('./not-here.cjs').sendAway(files.map(({ name }) => name), ROOT);
  if (away !== null) process.exit(away);
}

/**
 * A whole run starts from nothing. Compiled output left by an earlier run let checks pass against old code: two compiled
 * nothing at all and were still reading files from September until 2026-11-04. A narrowed run keeps them, to stay quick.
 */
if (WHOLE) {
  for (const { dir, name } of files) {
    for (const match of readFileSync(join(dir, name), 'utf8').matchAll(/--outDir (Temp\/[\w-]+)/g)) {
      rmSync(join(ROOT, match[1]), { recursive: true, force: true });
    }
  }
}

/**
 * These read the live database with the keys in `.env.local`, which never reaches a clean copy. Without it they are
 * skipped out loud rather than failed, so the count says what ran.
 */
const NEEDS_KEYS = new Set(['check-hidden-accounts.cjs', 'check-music-library-schema.cjs', 'check-music-schema.cjs']);
if (!existsSync(join(ROOT, '.env.local'))) {
  for (const key of NEEDS_KEYS) {
    const at = files.findIndex(({ name }) => name === key);
    if (at === -1) continue;
    files.splice(at, 1);
    console.log(`skip ${key.padEnd(34)} needs the database keys, which this copy has not got`);
  }
}

const failures = [];
/** Checks that ran but could not judge (exit 3 with their own NOT JUDGED line): { name, why }; never counted as passed. */
const notJudged = [];
const crashed = [];
const skipped = [];

/**
 * The `npx tsc ...` lines a check needs, read from its own header comment.
 *
 * **The whole comment, not the first twenty lines.** It used to be `slice(0, 20)`, and that silently broke
 * a check whose header grew past twenty lines: its compile steps were never run, so the check was handed
 * whatever the *previous* check had left in a shared output directory. It reported a pass against stale
 * compiled code - and when it failed, it failed for a reason that had nothing to do with the source, which
 * is the worst possible failure mode for a check to have. The block is read to its closing `*&#47;` instead,
 * so a header may be as long as it needs to be.
 */
function compileSteps(dir, file) {
  const lines = readFileSync(join(dir, file), 'utf8').split('\n');
  const header = [];

  for (const line of lines) {
    header.push(line);
    if (header.length > 1 && line.trim().startsWith('*/')) break;
  }

  /**
   * **A header that names a compiler but does not start a step is an error, not an absence.**
   *
   * The prefix match below is `'npx tsc '` exactly, and a check that wrote `npm exec tsc ...` - the same
   * command, spelled another way - had its compiles silently skipped and was handed whatever the previous
   * check left in a shared output directory. It then failed on a missing module, which read as a broken check
   * rather than a wrong header. That is the `slice(0, 20)` defect again in a new costume, so this time the
   * runner says so out loud instead of quietly compiling nothing.
   */
  const mentionsCompiler = (line) => /\btsc\b/.test(line) && /--outDir/.test(line);
  const isStep = (line) => /^\s*\*\s*npx tsc /.test(line);

  for (const line of header) {
    if (mentionsCompiler(line) && !isStep(line) && !line.includes('`npx tsc')) {
      throw new Error(
        `${file}: header line looks like a compile step but does not start with "npx tsc ": ${line.trim()}`,
      );
    }
  }

  return header
    .filter((line) => line.includes('npx tsc '))
    .map((line) => line.replace(/^\s*\*\s*/, '').trim())
    .filter((line) => line.startsWith('npx tsc '));
}

/**
 * A step is written `npx tsc ...`, the command a person would type, but run as the same compiler through node:
 * `npx` spends about five seconds starting up on this machine before tsc does anything (5357ms against 404ms for
 * `tsc --version`, 2026-11-03), and `npm run verify` runs 34 of these.
 */
const TSC = join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
// `--strictNullChecks` is what tsconfig.json compiles the site with. Without it a check could not compile the site's
// `if (!result.ok) result.reason` code at all, and six checks tested nothing until 2026-11-04.
const direct = (step) => `"${process.execPath}" "${TSC}" --strictNullChecks ${step.slice('npx tsc '.length)}`;

/**
 * SEVERAL CHECKS AT ONCE (`--jobs N`, card R1130-36, 2026-11-30; Luke: "cpu utilization is low"). Default 1: one check
 * after another, exactly as before (SERVER runs it so). On a machine with threads to spare (the gaming PC, the laptop)
 * `--jobs 3` runs checks side by side, EXCEPT that checks sharing any of these stay in one chain, one after another:
 *   - a compile folder (`--outDir Temp/x`: two compiles into one folder would mix their output);
 *   - a port (`localhost:NNNN`, `127.0.0.1:NNNN`, `listen(NNNN)`, `PORT = NNNN`);
 *   - the database (it reads the Supabase keys or `.env.local`, or reaches api.debaser.site);
 *   - the build output or a dev server (`.next/`, `next build|dev|start`, `npm run build|dev`);
 *   - files it writes in Temp/ outside its own compile folder;
 *   - the live database through scripts/db.cjs (`npm run db`, `--write`) or web:fetch.
 * And checks that time themselves (`ALONE` below, or `@serial` in the header) run alone, one at a time, after the rest.
 * The results are printed in name order whatever order they finish in, so the list reads the same either way.
 * DEBASER_CHECK_POOL (a folder; the gaming PC's lane sets it): up to five at once, and past two a check starts only while the machine has the
 * memory for it (scripts/checks-pool.cjs), and only one that shares nothing but a compile folder, so it can be ended and
 * started again.
 */
const jobsAt = process.argv.indexOf('--jobs');
// Only where it is asked for, and there: some checks copy this file into a folder of their own without it.
const POOL = process.env.DEBASER_CHECK_POOL && existsSync(join(__dirname, 'checks-pool.cjs')) ? require('./checks-pool.cjs') : null;
const JOBS = Math.max(1, Math.min(8, Number(jobsAt === -1 ? process.env.DEBASER_CHECK_JOBS || (POOL ? POOL.JOB_MAX : 1) : process.argv[jobsAt + 1]) || 1));

/**
 * What a check shares with others (see above). `outDirs`: every compile folder any check names; a check that so much as
 * mentions one (it may read what another check compiled there) shares it.
 */
function sharedWith(dir, name, steps, outDirs) {
  const text = readFileSync(join(dir, name), 'utf8');
  const keys = new Set();
  for (const step of steps) for (const m of step.matchAll(/--outDir\s+(\S+)/g)) keys.add(`out:${m[1].replace(/\\/g, '/').replace(/\/$/, '').replace(/^Temp\//, '')}`);
  // (Every folder looked for in every check was 90 seconds on SERVER before a fleet run could be sent, 2026-12-25: the words of the text once, then only looked up. A name with a dot in it is no word: looked for as before.)
  const words = new Set(text.match(/[\w-]+/g));
  for (const out of outDirs) if (/^[\w-]+$/.test(out) ? words.has(out) : new RegExp(`(^|[^\\w-])${out.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^\\w-]|$)`).test(text)) keys.add(`out:${out}`);
  for (const m of text.matchAll(/(?:localhost|127\.0\.0\.1):(\d{4,5})|\blisten\(\s*(\d{4,5})|\bPORT\s*=\s*(\d{4,5})/g)) keys.add(`port:${m[1] || m[2] || m[3]}`);
  if (/--env-file|\.env\.local|process\.env\.(NEXT_PUBLIC_)?SUPABASE|createClient\(|api\.debaser|\bdb\.cjs\b|npm(\.cmd)?\s+run\s+db\b|web:fetch/.test(text)) keys.add('database');
  if (/\.next[/\\'"]|\bnext\s+(build|dev|start)\b|npm(\.cmd)?\s+run\s+(build|dev)\b/.test(text)) keys.add('build');
  // Writes a file in Temp/ (the path may be built in a variable first: `join(ROOT, 'Temp', 'x.sql')` then a write).
  const writes = /\b(writeFileSync|appendFileSync|mkdirSync|rmSync|copyFileSync|renameSync|createWriteStream)\(/.test(text);
  if (/(writeFileSync|appendFileSync|mkdirSync|rmSync|copyFileSync)\([^)]*Temp/.test(text) || (writes && /['"`]Temp(['"`]|[/\\][^'"`\s]*\.\w+['"`])/.test(text))) keys.add('temp-files');
  const header = text.slice(0, text.indexOf('*/') + 2);
  if (/@serial\b/.test(header) || ALONE.has(name) || TIMING.has(name)) keys.add('alone');
  return keys;
}

/**
 * Checks that run ALONE, after the side-by-side part, one at a time: they time themselves (a step must take under N ms),
 * so a machine busy with other checks could fail them where a serial run passes (code-reviewer, 2026-11-30). `@serial`
 * in a check's header does the same.
 */
const ALONE = new Set(['check-tag-station-sweep.cjs', 'check-ipfs-pass.cjs', 'check-animate-regions.cjs', 'check-see-rewrite.cjs']);

/**
 * TIMING CLAIMS (TOOLING-1218, 2026-12-18, coordinator-1218's decision after the calibration: alone, the gaming PC is not
 * slower than SERVER (benchmark 172 ms against 203), and check-cyclical and check-starfieldplus pass alone there; what fails
 * is a check that times itself while other work runs beside it). These checks assert a time bound (a step under N ms, a
 * frame under N ms of processor time), so they run in the ALONE part of a run, one at a time after the rest, and a red in
 * one prints TIMING RED UNDER LOAD with the command that judges just those checks alone (below, in finishRun). Found by
 * Temp/tooling-1218-swap/find-timing.cjs (a clock plus an assert in ms) and the known reds; a check that gains a time
 * bound is added here by its owner, or says `@serial` in its header.
 */
const TIMING = new Set([
  'check-cyclical.cjs', 'check-cyclical-dive.cjs', 'check-cyclical-crowd-seed.cjs', 'check-cyclical-crowd-wave.cjs',
  'check-cyclical-crowd-wreckage.cjs', 'check-cyclical-edit.cjs', 'check-cyclical-great.cjs', 'check-cyclical-layout.cjs',
  'check-cyclical-scale.cjs', 'check-cyclical-throw.cjs', 'check-cyclical-tide.cjs',
  'check-omega-foresee.cjs', 'check-omega-darkmatter.cjs', 'check-omega-seats.cjs', 'check-omega-skeleton.cjs', 'check-omega-sorts.cjs',
  'check-starfieldplus.cjs', 'check-starfieldplus-dots.cjs',
]);

/** The checks as chains: checks sharing anything are in one chain (in name order); chains run side by side. */
function chains(list) {
  const parent = list.map((_, i) => i);
  const find = (i) => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const owner = new Map();
  list.forEach((check, i) => {
    for (const key of check.shared) {
      if (owner.has(key)) parent[find(i)] = find(owner.get(key));
      else owner.set(key, i);
    }
  });
  const groups = new Map();
  list.forEach((check, i) => {
    const root = find(i);
    if (!groups.has(root)) groups.set(root, []);
    groups.get(root).push(check);
  });
  // The longest chains first, so the run ends as early as it can.
  return [...groups.values()].sort((a, b) => b.length - a.length);
}

const { exec } = require('node:child_process');
const run = (command, onChild, env) => new Promise((resolve, reject) => {
  const child = exec(command, { cwd: ROOT, maxBuffer: 1024 * 1024, windowsHide: true, ...(env ? { env } : {}) }, (error, stdout, stderr) => {
    if (error) { error.stdout = stdout; error.stderr = stderr; reject(error); } else resolve(String(stdout));
  });
  if (onChild) onChild(child);
});

/** How long each check took, its compiling included, in seconds: said at the end on GitHub's computers, where scripts/fleet.cjs spreads the checks by it. */
const took = new Map();
async function runOne(check, onChild) {
  const from = Date.now();
  try {
    return await runIt(check, onChild);
  } finally {
    took.set(check.name, Math.max(1, Math.round((Date.now() - from) / 1000)));
  }
}

/**
 * A CRASH IS NOT A RED CLAIM (2026-12-25): check-cyclical-uv1a stopped on a TypeError before its first claim, and for two days everybody filed it under "red, as on main" while it tested nothing.
 * So a check whose own code broke (or was never compiled) says so in its line and on the last one: TESTED NOTHING, or after how many claims. A plain `Error` stays a red claim: several checks
 * throw one for theirs. And one that had to skip everything (no keys, not this system) is counted as skipped, not as passed.
 */
const BROKE = /^(?:Type|Reference|Range|Syntax|Eval|URI)Error\b|^Error: (?:Cannot find module|ENOENT\b)/;
/** How many claims each check asked (scripts/claims.cjs), of those that could be counted. (Some checks copy this file into a folder of their own without that one: there nothing is counted, as before.) */
const CLAIMS = existsSync(join(__dirname, 'claims.cjs')) ? require('./claims.cjs') : null;
const claims = {};
const claimsIn = (said) => said.split('\n').filter((line) => /^\s*(?:ok|pass|fail|red|holds?|held|caught|not ok|✓|\d+[.)])(?:\b|\s|$)/i.test(line)).length;
const SKIPPED = /^skip(?:ped)?\b|^[\w-]+: skipped\b|so there is nothing to check/i;

/**
 * Why a check is red, in its own words (SHIPPER, 2026-12-25): the line that begins with the error's name, not the `throw new AssertionError(obj);` that Node prints above it, which says the same of every fault. Where that
 * line only announces ("Expected values to be strictly equal:"), what comes after it as well.
 */
function whyRed(said) {
  const at = said.findIndex((line) => /^\s*(?:Uncaught )?\w*Error(?: \[[\w-]+\])?: ?/.test(line) && !/Command failed/.test(line));
  if (at === -1) {
    // (A check that tells claim by claim: the red ones and what stands indented under each, never the first four green ones. `near-ways` and `metre` were red one evening, and nobody could read in what.)
    const own = said.flatMap((line, n) => {
      if (!/^\s*(?:RED|FAIL(?:ED)?|BAD|MISS(?:ED)?|NOT SEEN|NOT HELD|not ok)\b/.test(line)) return [];
      const under = said.slice(n + 1).findIndex((next) => !/^\s{2,}\S/.test(next));
      return [[line, ...said.slice(n + 1, n + 1 + (under === -1 ? 3 : Math.min(3, under)))].map((part) => part.trim()).join(' ')];
    });
    return own.length > 0 ? own.slice(0, 3).join(' / ').slice(0, 600) : said.find((line) => /AssertionError|^\w*Error: |error TS\d/.test(line));
  }
  const more = /:\s*$/.test(said[at]) ? said.slice(at + 1).map((line) => line.trim()).filter(Boolean).slice(0, 4) : [];
  const stack = more.findIndex((line) => line.startsWith('at '));
  if (stack !== -1) more.length = stack;
  return [said[at].trim(), ...more].join(' ').slice(0, 300);
}

async function runIt({ dir, name, steps }, onChild) {
  let begun = false;
  const count = CLAIMS === null ? null : CLAIMS.counter();
  try {
    for (const step of steps) await run(direct(step), onChild);
    begun = true;
    const said = await run(`node "${join(dir, name)}"`, onChild, count?.env);
    const asked = count === null ? null : count.end(said);
    const output = (said.split('\n').find((line) => line.trim() !== '') ?? '').trim();
    if (SKIPPED.test(output) && claimsIn(said) === 0) return { name, line: `skip ${name.padEnd(34)} ${output.replace(/^skip(?:ped)?:?\s+/i, '')}`, ok: true, skipped: true };
    // It asks by `assert`, and came to its end without having asked once: green, and nothing is known.
    if (asked === 0 && /require\(['"](?:node:)?assert/.test(readFileSync(join(dir, name), 'utf8'))) return { name, line: `FAIL ${name.padEnd(34)} TESTED NOTHING: it ended without one claim: ${output}`, ok: false, crashed: 'TESTED NOTHING' };
    if (asked !== null) claims[name] = asked;
    return { name, line: `ok   ${name.padEnd(34)} ${output}`, ok: true };
  } catch (error) {
    const counted = count === null ? null : count.end(String(error.stdout ?? ''), String(error.stderr ?? ''));
    // NOT JUDGED (R1201-08, coordinator 2026-12-01): exit 3 AND the check's own "NOT JUDGED:" line (a check that merely
    // crashes with 3 is still a failure), never in a run that has just built (DEBASER_JUST_BUILT=1: there it fails).
    const marker = String(error.stdout ?? '').split('\n').find((line) => line.startsWith('NOT JUDGED:'));
    if (error.code === 3 && marker && process.env.DEBASER_JUST_BUILT !== '1') {
      const why = marker.slice('NOT JUDGED:'.length).trim().split(':')[0].trim() || 'not judged';
      return { name, line: `n/j  ${name.padEnd(34)} ${marker.trim()}`, ok: true, notJudged: why };
    }
    // A check that throws says why on stderr; without it a failure printed an empty line.
    const said = `${error.stderr ?? ''}\n${error.stdout ?? error.message}`.split('\n');
    const reason = whyRed(said);
    const detail = (reason ? [reason] : said.filter(Boolean).slice(0, 4)).join(' / ').trim();
    const broke = String(error.stderr ?? '').split('\n').find((line) => /AssertionError|^\w*Error: /.test(line));
    if (begun && !BROKE.test(broke ?? '')) return { name, line: `FAIL ${name.padEnd(34)} ${detail}`, ok: false };
    const told = !begun ? 0 : counted ?? claimsIn(String(error.stdout ?? ''));
    const crashed = told > 0 ? `after ${told} claim${told === 1 ? '' : 's'}` : 'TESTED NOTHING';
    return { name, line: `FAIL ${name.padEnd(34)} ${told > 0 ? `CRASHED ${crashed}` : `${crashed}: ${begun ? 'it crashed before it told of any claim' : 'it was not compiled'}`}: ${detail}`, ok: false, crashed };
  }
}

(async () => {
  const plan = process.argv.includes('--plan');
  // One at a time (the default) reads each check's compile steps just before it runs, exactly as before.
  if (JOBS === 1 && !plan) {
    for (const { dir, name } of files) {
      const steps = compileSteps(dir, name);
      const result = await runOne({ dir, name, steps });
      console.log(result.line);
      if (!result.ok) failures.push(result.name);
      if (result.notJudged) notJudged.push({ name: result.name, why: result.notJudged });
      if (result.crashed) crashed.push({ name: result.name, why: result.crashed });
      if (result.skipped) skipped.push(result.name);
    }
    return finishRun();
  }
  const withSteps = files.map(({ dir, name }) => ({ dir, name, steps: compileSteps(dir, name) }));
  const outDirs = new Set(withSteps.flatMap(({ steps }) => steps.flatMap((step) => [...step.matchAll(/--outDir\s+Temp[/\\]([\w.-]+)/g)].map((m) => m[1]))));
  const list = withSteps.map((check) => ({ ...check, shared: sharedWith(check.dir, check.name, check.steps, outDirs) }));
  if (plan) {
    // Shows the chains `--jobs` would run, and runs nothing.
    console.log(`alone, after the rest: ${list.filter((c) => c.shared.has('alone')).map((c) => c.name).join(', ')}`);
    for (const chain of chains(list.filter((c) => !c.shared.has('alone')))) console.log(`${String(chain.length).padStart(3)}  ${chain.map((c) => `${c.name}${c.shared.size ? ` [${[...c.shared].join(' ')}]` : ''}`).join(' -> ')}`);
    return;
  }
  const results = new Map();
  let printed = 0;
  // Printed in name order: each result as soon as every check before it has one.
  const flush = () => {
    while (printed < list.length && results.has(list[printed].name)) {
      const result = results.get(list[printed].name);
      console.log(result.line);
      if (!result.ok) failures.push(result.name);
      if (result.notJudged) notJudged.push({ name: result.name, why: result.notJudged });
      if (result.crashed) crashed.push({ name: result.name, why: result.crashed });
      if (result.skipped) skipped.push(result.name);
      printed += 1;
    }
  };
  const alone = list.filter((check) => check.shared.has('alone'));
  const queue = chains(list.filter((check) => !check.shared.has('alone')));
  console.log(`${JOBS} at once: ${list.length} checks in ${queue.length} chains (the longest ${queue[0]?.length ?? 0}, sharing a compile folder, port, the database, the build or Temp files), then ${alone.length} alone\n`);
  const pool = POOL ? POOL.openPool(process.env.DEBASER_CHECK_POOL) : null;
  const worker = async () => {
    for (let chain = queue.shift(); chain; chain = queue.shift()) {
      for (const check of chain) {
        results.set(check.name, await runOne(check));
        flush();
      }
    }
  };
  // With a pool: the job's first two run as always; the others wait for memory before each check, take only checks that
  // can be started again, and hand the rest of their chain back when there is none.
  const extras = []; // the extra checks running now, the newest last
  const plain = (check) => [...check.shared].every((key) => key.startsWith('out:'));
  const pooled = async (nth) => {
    const extra = nth > POOL.BASE;
    // The first two keep their places throughout, so another job's extras never count on the moment between two checks,
    // and stay until this job's extras are done: one ended for want of memory leaves its check to them.
    const place = extra ? null : pool.start(nth);
    while (queue.length > 0 || (!extra && extras.length > 0)) {
      if (queue.length === 0) { await new Promise((r) => setTimeout(r, 500)); continue; }
      const at = extra ? queue.findIndex((chain) => chain.every(plain)) : 0;
      if (at === -1) return; // what is left is the first two's
      const leave = extra ? pool.start(nth) : () => {};
      if (!leave) { await new Promise((r) => setTimeout(r, 2000)); continue; }
      const [chain] = queue.splice(at, 1);
      const [check] = chain;
      const mine = { ended: false, child: null };
      mine.end = () => {
        mine.ended = true;
        if (!mine.child || mine.child.exitCode !== null) return;
        if (process.platform === 'win32') exec(`taskkill /pid ${mine.child.pid} /T /F`, { windowsHide: true });
        else mine.child.kill();
      };
      if (extra) extras.push(mine);
      const result = await runOne(check, (child) => { mine.child = child; if (mine.ended) mine.end(); });
      leave();
      if (extra) extras.splice(extras.indexOf(mine), 1);
      if (mine.ended) { queue.unshift(chain); continue; } // ended for want of memory: it says nothing about the check
      results.set(check.name, result);
      flush();
      if (chain.length > 1) queue.unshift(chain.slice(1));
    }
    if (place) place();
  };
  const watch = pool && setInterval(() => {
    const newest = extras.filter((e) => !e.ended).at(-1);
    if (newest && pool.short()) newest.end();
  }, 2000);
  await Promise.all(Array.from({ length: JOBS }, (_, i) => (pool ? pooled(i + 1) : worker())));
  if (watch) clearInterval(watch);
  for (const check of alone) {
    const leave = pool ? pool.start(1) : null;
    results.set(check.name, await runOne(check));
    if (leave) leave();
    flush();
  }
  finishRun();
})().catch((error) => { console.error(error); process.exit(1); });

function finishRun() {
  if (WHOLE) {
    const stamp ={ at: new Date().toISOString(), total: files.length, failed: failures.length, failedChecks: failures, crashed: crashed.map((n) => n.name), skipped, notJudged: notJudged.map((n) => n.name), jobs: JOBS };
    writeFileSync(LAST_FULL_RUN, JSON.stringify(stamp));
  }
  // Every run, whole or not, leaves its failed names in Temp/.last-checks-run.json and on its last line, so a 27-minute
  // checks:changed whose log was cut short is never run again only to learn two names (R1201-01, 2026-12-01).
  try {
    const kind = WHOLE ? 'whole' : CHANGED ? 'changed' : BY_NAME ? 'by name' : 'only';
    writeFileSync(LAST_RUN, JSON.stringify({ at: new Date().toISOString(), kind, args: process.argv.slice(2), total: files.length, failed: failures.length, failedChecks: failures, crashed: crashed.map((n) => n.name), skipped, notJudged: notJudged.map((n) => n.name) }));
  } catch {
    // no Temp folder to write in: the last line below still names them
  }

  // A not-judged check is named on the last line every time, never folded into passed (R1201-08).
  const unjudged = notJudged.length ? `; ${notJudged.length} not judged: ${notJudged.map((n) => `${n.name} (${n.why})`).join(', ')}` : '';
  const broken = crashed.length ? `; ${crashed.length} CRASHED, no red claim: ${crashed.map((n) => `${n.name} (${n.why})`).join(', ')}` : '';
  const left = skipped.length ? `; ${skipped.length} skipped everything: ${skipped.join(', ')}` : '';
  // A red in a check that times itself is judged alone before it counts (coordinator-1218, 2026-12-18): the exit stays red,
  // so nobody misses it, and the line says what settles it. It is printed whether or not this run was alone; the alone run
  // below is the verdict. A timing red that an alone run also shows is real (a regression, not load).
  const timingReds = failures.filter((name) => TIMING.has(name));
  if (timingReds.length) {
    console.log(`\nTIMING RED UNDER LOAD: judge alone: ${timingReds.join(', ')}`);
    console.log(`  These time themselves; this run put them one at a time at its end, but other work on this machine may still have run beside them.`);
    console.log(`  The binding verdict: heavy-step <GROUP> --alone -- npm run checks -- --names ${timingReds.join(',')}`);
    console.log('  Red alone too: a real regression. Green alone: load. The run stays red either way until that alone run is green.');
  }
  if (process.env.FLEET === '1' && took.size) console.log(`\nTIMES ${[...took].map(([name, s]) => `${name} ${s}`).join(', ')}`);
  if (process.env.FLEET === '1' && Object.keys(claims).length) console.log(CLAIMS.write(claims));
  // (Compared with the last green run only where that one ran, on GitHub: elsewhere other parts are skipped.)
  const against = Object.keys(claims).length ? CLAIMS.compare(claims, process.env.FLEET === '1' ? CLAIMS.table() : {}) : null;
  const asked = against === null ? '' : `; ${against.said}${against.fewer.length ? `; FEWER CLAIMS THAN BEFORE: ${against.fewer.join(', ')}` : ''}`;
  console.log(`\n${files.length - failures.length - notJudged.length - skipped.length}/${files.length} checks passed${asked}${unjudged}${left}${broken}${failures.length ? `; failed: ${failures.join(', ')}` : ''}`);
  if (failures.length > 0) process.exitCode = 1;
}
