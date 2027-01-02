#!/usr/bin/env node
/*
 * THE FLEET: sends test steps to GitHub's own computers (public repo: free, 40 at once since Luke took GitHub Pro on 2026-12-24, 4 processors and 16 GB each), so
 * they never wait for SERVER or the gaming PC, and no game pauses them. One call, one answer: it waits by itself and prints
 * only what matters, so the session that asked spends nothing while it waits.
 *
 *   node scripts/fleet.cjs <GROUP> -- "npm run typecheck" "npm run lint"            one job each, side by side
 *   node scripts/fleet.cjs <GROUP> --checks all [--shards 24]                       every check, spread over 24 computers
 *   node scripts/fleet.cjs <GROUP> --checks changed [--shards 4]                    the ones your change can affect
 *   node scripts/fleet.cjs <GROUP> --checks check-a.cjs,check-b.cjs [--shards 4]    these checks
 *   Both together in one call: --checks changed --shards 6 -- "npm run typecheck" "npm run lint" "npm run build"
 *   Browser drives: --os windows -- "node Temp/run-mock-drive.cjs scripts/drive-x.cjs"  (Chrome is there; no graphics card)
 *   options: --os windows | linux (linux)   --minutes 25   --also Temp/x.cjs,app/new.ts   --keep Temp/shots
 *            --result <file>   what ran, job by job (command, how it ended, its log), as one JSON file, for a program that reads it (the night shift)
 *            --learn   writes how long each check took into scripts/fleet-times.json, by which the checks are spread
 *   node scripts/fleet.cjs --adopt <branch | run number | run address> [--result <file>]
 *            takes over a run whose waiter is gone (a restarted app, a closed chat): the same waiting and answer. It is held 45 minutes for this.
 * A second place (scripts/fleet-places.cjs): with a git remote `fleet2` a run goes there when this repository has others
 * waiting and more is free there. --where origin|fleet2 says which; --dry-run says what would be sent where and sends nothing;
 *   node scripts/fleet.cjs --count      the jobs running now in each place
 *
 * What goes: HEAD plus the changes to files git already tracks. A new file goes only when --also names it, because THE REPO
 * AND ITS LOGS ARE PUBLIC. Never a key: .env* is refused, and so is a change that looks like one.
 * Checks named in fleet-windows.json need Windows: they go together on one Windows computer, one of the --shards.
 * What must stay at home: the database, the live site, .env, Luke's own programs, and a verdict on speed.
 * A check that is red is asked of main as well, at the commit you started from, by itself: RED ON MAIN TOO names those that are not yours (--no-main: don't ask). On 25 December one red of main's stopped 11 of 15 whole runs.
 * Types, lint and plants go three to a computer, each in a copy of the tree of its own (scripts/fleet-pack.cjs); --pack does so with every step that can share: for steps that say yes or no, never for one that
 * times something. --single: one step a computer, as before. A run has at most 16 computers at a time, so that a short one gets through.
 * An older send of the same (this worktree, this GROUP, the same steps, a state this one is built on) is let go (--beside: leave the older one running).
 * So is one whose waiter has been gone 45 minutes and that nobody adopted; one stopped by Ctrl+C goes at the next send.
 * Exit: 0 all passed, 1 something failed, 2 refused or not run.
 */
const { execFileSync, spawnSync } = require('node:child_process');
const { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { join, resolve, relative } = require('node:path');
const { github, waitForRun } = require('./fleet-wait.cjs');
const { signIn } = require('./fleet-token.cjs');
const { jobsRunning, loadAt, places, share } = require('./fleet-places.cjs');
const { markOf, notes, ownGroup, replaced } = require('./fleet-forgotten.cjs');
const { apart, order, pack } = require('./fleet-pack.cjs');
const { testedNothing, whose, why } = require('./fleet-main.cjs');
const CLAIMS = require('./claims.cjs');
const { readPlan, spreadWithin } = require('./fleet-spread.cjs');
const { fill } = require('./fleet-index.cjs');
const { planOnce } = require('./fleet-plan.cjs');

const args = process.argv.slice(2);
const dash = args.indexOf('--');
const flags = dash === -1 ? args : args.slice(0, dash);
const commands = dash === -1 ? [] : args.slice(dash + 1);
const opt = (name, fallback) => { const at = flags.indexOf(name); return at === -1 ? fallback : flags[at + 1]; };
let group = String(flags[0] || '').replace(/[^\w-]/g, '');
const refuse = (why) => { console.error(`fleet: NOT RUN: ${why}`); process.exit(2); };
/** The run to take over instead of sending one (--adopt). */
const adopt = flags.includes('--adopt') ? String(opt('--adopt', '') ?? '') : null;
const count = flags.includes('--count');
const dry = flags.includes('--dry-run');
if (adopt === null && !count && (!group || group.startsWith('-'))) refuse('say who is asking: node scripts/fleet.cjs <GROUP> -- "npm run typecheck"');

const git = (list, extra = {}) => execFileSync('git', list, { encoding: 'utf8', maxBuffer: 1 << 28, ...extra }).trim();
const ROOT = git(['rev-parse', '--show-toplevel']);
process.chdir(ROOT);
let os = opt('--os', 'linux') === 'windows' ? 'windows-latest' : 'ubuntu-latest';
let minutes = Math.min(120, Number(opt('--minutes', 25)) || 25);
const keep = opt('--keep', '');
const also = String(opt('--also', '')).split(',').map((s) => s.trim()).filter(Boolean);

/** Checks too long for one computer, that can run in parts (`--shard 1/4`): a computer to each part. */
const PARTS = { 'check-omega-laws.cjs': 4 };
/** Checks that were asked for but stay at home (scripts/fleet-home.json says why): named at the end, never counted as passed. */
let atHome = [];
/** The checks the runner really runs (its own plan): it leaves some out of every suite, whoever names them. */
let suite = [];

/** The checks, spread so that each computer gets about the same seconds (times from earlier runs where we have them). */
function shards(want, count) {
  const all = [...new Set(git(['ls-files', 'Temp', 'scripts']).split('\n').map((p) => p.split('/')).filter((p) => p.length === 2 && /^check-.*\.cjs$/.test(p[1])).map((p) => p[1]))];
  let asked = all;
  // The runner's own pick, and who shares what with whom, asked here (it reads files and git and runs nothing), so that it can be spread out.
  const key = require('node:crypto').createHash('sha1').update([want === 'changed', git(['rev-parse', 'HEAD']), git(['diff', 'HEAD', '--binary']), spawnSync('git', ['rev-parse', '--verify', '-q', 'origin/main'], { encoding: 'utf8' }).stdout, also.join()].join('\0')).digest('hex');
  const said = planOnce({ key, make: () => spawnSync(process.execPath, ['scripts/run-checks.cjs', ...(want === 'changed' ? ['--changed'] : []), '--jobs', '3', '--plan'], { encoding: 'utf8', maxBuffer: 1 << 28 }).stdout || '' });
  suite = [...new Set(said.match(/check-[\w.-]+\.cjs/g) || [])];
  if (want === 'changed') {
    const from = said.indexOf('alone, after the rest:');
    asked = from === -1 ? [] : [...new Set(said.slice(from).match(/check-[\w-]+\.cjs/g) || [])];
    console.log(`fleet: ${(said.match(/^.*checks can be affected\./m) || ['the runner named no checks'])[0]}`);
  } else if (want !== 'all') asked = want.split(',').map((s) => s.trim()).filter(Boolean);
  const home = JSON.parse(readFileSync(join(__dirname, 'fleet-home.json'), 'utf8'));
  const windows = JSON.parse(readFileSync(join(__dirname, 'fleet-windows.json'), 'utf8'));
  // A list that has gone wrong stops the call: a check must never drop out of the run without saying so.
  const known = new Set([...all, ...also.map((file) => file.replace(/^.*[\\/]/, ''))]);
  const both = Object.keys(windows).filter((name) => home[name]);
  const gone = [...Object.keys(home), ...Object.keys(windows)].filter((name) => !known.has(name));
  if (both.length) refuse(`named in both fleet-home.json and fleet-windows.json: ${both.join(', ')}`);
  if (gone.length) refuse(`named in fleet-home.json or fleet-windows.json, but not in the repo: ${gone.join(', ')}`);
  atHome = asked.filter((name) => home[name]);
  // With --os windows every computer is a Windows one, so nothing needs setting apart.
  const onWindows = os === 'windows-latest' ? [] : asked.filter((name) => windows[name]);
  const inParts = asked.filter((name) => PARTS[name] && !home[name] && !onWindows.includes(name));
  const names = asked.filter((name) => !home[name] && !onWindows.includes(name) && !inParts.includes(name));
  if (onWindows.length && names.length) count = Math.max(1, count - 1);
  for (const name of inParts) if (names.length) count = Math.max(1, count - PARTS[name]);
  let times = {};
  try { times = JSON.parse(readFileSync(join(__dirname, 'fleet-times.json'), 'utf8')); } catch { /* none yet: all weigh the same */ }
  // (Three times what it should take: a computer that hangs is let go, and doesn't hold the rest for the whole of --minutes.)
  const most = (seconds) => Math.min(minutes, Math.max(12, Math.ceil((3 * seconds) / 60) + 5));
  // (Two thirds of the limit: the rest is for getting ready, and for a slow computer.)
  const bins = spreadWithin(names, count, { times, ...readPlan(said) }, minutes * 40);
  if (bins.length > count) console.log(`fleet: ${bins.length} computers for the checks, not ${count}: on fewer they would not be done within ${minutes} minutes`);
  if (bins.length) console.log(`fleet: ${names.length} checks over ${bins.length} computers, the last done after about ${Math.max(...bins.map((bin) => bin.seconds))} s of checks`);
  const run = (list) => `npm run -s checks -- --jobs 3 --names ${list.join(',')}`;
  const jobs = bins.map((bin, i) => ({ name: `checks ${i + 1} of ${bins.length}`, minutes: most(bin.seconds), command: run(bin.names) }));
  if (onWindows.length) jobs.push({ name: `checks on Windows (${onWindows.length})`, os: 'windows-latest', command: run(onWindows) });
  for (const name of inParts) for (let n = 1; n <= PARTS[name]; n += 1) jobs.push({ name: `${name.slice(6, -4)} ${n} of ${PARTS[name]}`, command: `node Temp/${name} --shard ${n}/${PARTS[name]}` });
  return jobs;
}

/** What is sent (or, adopted, was sent): the jobs, and what the waiter's note keeps for whoever takes it over. */
let plan = [];
/** What was asked for, by the name of its job: several where they go together. */
let stepsOf = new Map();
let sha;
let branch;
/** The tracked files that went changed from HEAD (and what --also named). */
let changed = [];
/** The commit the work stands on. */
let head = '';
const sayHome = () => { if (atHome.length) console.log(`fleet: NOT JUDGED HERE, run at home through heavy-step (${atHome.length}): ${atHome.join(',')}`); };

if (adopt === null && !count) {
  // (With --keep each has its own computer, but for --pack: there what the second and third made comes back too, in step-2 and step-3 of the folder.)
  // (The runner has to go along: a branch that took these tools without committing them has none yet, and all its steps ended in 'Cannot find module', 2026-12-25.)
  const runnerGoes = spawnSync('git', ['cat-file', '-e', 'HEAD:scripts/fleet-pack.cjs']).status === 0;
  const packed = flags.includes('--single') || (keep && !flags.includes('--pack')) || !runnerGoes || os !== 'ubuntu-latest' ? commands.map((_, i) => [i]) : pack(commands, { all: flags.includes('--pack') });
  const jobs = packed.map((list) => (list.length === 1 ? { name: commands[list[0]].slice(0, 90), command: commands[list[0]] } : { name: `${list.length} together: ${commands[list[0]].slice(0, 60)}`, command: order(list.map((i) => commands[i]), keep) }));
  if (packed.length < commands.length) console.log(`fleet: ${commands.length} steps on ${packed.length} computers (three side by side where they can share; --single: one each)`);
  stepsOf = new Map(jobs.map((job, k) => [job.name, packed[k].map((i) => commands[i])]));
  const wantChecks = opt('--checks', null);
  if (wantChecks) jobs.push(...shards(wantChecks, Math.max(1, Math.min(36, Number(opt('--shards', wantChecks === 'all' ? 24 : 4))))));
  if (jobs.length === 0 && wantChecks) { sayHome(); console.log('fleet: no check to send'); process.exit(0); }
  if (jobs.length === 0) refuse('no command after -- and no --checks');
  if (jobs.length > 60) refuse(`${jobs.length} jobs in one call: 60 at most`);
  plan = jobs.map((job, i) => ({ id: `job-${i}`, os, minutes, keep, ...job }));
  // (--slice a-b: this sender's part of a run that went to two places. The other part's sender makes the same plan.)
  const slice = String(opt('--slice', '')).match(/^(\d+)-(\d+)$/);
  if (slice) plan = plan.slice(Number(slice[1]), Number(slice[2]));
}

// Read once, kept in memory, never printed (scripts/fleet-wait.cjs asks with it).
// (scripts/fleet-token.cjs: once, with a time limit, then by git's own credential helper.)
const token = signIn();
if (!token) refuse('no sign-in for GitHub came in time: TRY AGAIN (neither gh nor git\'s credential helper answered)');

if (adopt === null && !count) {
  // The commit that goes: HEAD, tracked changes, and the files --also names. Your own index and branch are not touched.
  const index = join(git(['rev-parse', '--absolute-git-dir']), `fleet-index-${process.pid}`);
  branch = `fleet/${group}-${Date.now().toString(36)}`;
  try {
    // (From your own index's copy, so that only touched files are read: scripts/fleet-index.cjs. FLEET_INDEX=slow reads the whole worktree, as before 2026-12-25.)
    const { env, why } = fill(git, index, { slow: process.env.FLEET_INDEX === 'slow' });
    if (why) console.log(`fleet: the whole worktree is read (${why})`);
    for (const file of also) {
      const rel = relative(ROOT, resolve(ROOT, file)).replace(/\\/g, '/');
      if (rel.startsWith('..') || /(^|\/)\.env/.test(rel)) refuse(`${file} may not go to a public place`);
      git(['add', '-f', '--', rel], { env });
    }
    const added = git(['diff', '--cached', '--unified=0', 'HEAD'], { env });
    if (/^\+.*(sk-ant-|sk-or-v1-|-----BEGIN [A-Z ]*PRIVATE KEY|eyJhbGciOi[\w-]{20,}|SERVICE_ROLE_KEY\s*=\s*\S{20,}|POSTGRES_PASSWORD\s*=\s*\S{6,})/m.test(added)) refuse('a change looks like it holds a key');
    changed = git(['diff', '--cached', '--name-only', 'HEAD'], { env }).split('\n').filter(Boolean);
    if (changed.some((p) => /(^|\/)\.env/.test(p))) refuse('a .env file changed: it stays at home');
    const blob = git(['hash-object', '-w', '--stdin'], { env, input: JSON.stringify(plan) });
    git(['update-index', '--add', '--cacheinfo', `100644,${blob},.github/fleet.json`], { env });
    sha = git(['commit-tree', git(['write-tree'], { env }), '-p', 'HEAD', '-m', `fleet run for ${group} (throwaway)\n\nfrom ${markOf(ROOT)}`]);
  } finally {
    rmSync(index, { force: true });
  }
  head = git(['rev-parse', 'HEAD']);
}

/** What this send takes the place of, and what nobody waits for: read from git alone, no request. */
async function toLetGo() {
  if (flags.includes('--beside')) return [];
  const mark = markOf(ROOT);
  const sent = [];
  const there = [];
  for (const p of PLACES) for (const [at, name] of await branches(`fleet/${group}-`, p)) there.push([at, name]);
  for (const [at, name] of there) {
    if (name === branch || !ownGroup(name, group)) continue;
    // (Only what was sent from here is in this repository: anybody else's is not looked at.)
    const said = spawnSync('git', ['log', '-1', '--format=%P%n%B', at], { encoding: 'utf8' });
    if (said.status !== 0) continue;
    const [parent, ...words] = said.stdout.split('\n');
    try {
      const names = JSON.parse(git(['show', `${at}:.github/fleet.json`])).map((job) => job.name);
      sent.push({ branch: name, mark: words.join('\n').match(/^from ([0-9a-f]{12})$/m)?.[1] ?? '', names, before: spawnSync('git', ['merge-base', '--is-ancestor', parent, 'HEAD']).status === 0 });
    } catch { /* not one of these */ }
  }
  return replaced(sent, { mark, names: plan.map((job) => job.name) });
}

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const giveUp = (why) => { console.error(`fleet: NOT RUN: ${why}`); process.exitCode = 2; };
const PLACES = places((list) => git(list, { stdio: ['ignore', 'pipe', 'ignore'] }));
const hubs = new Map(PLACES.map((p) => [p.remote, github({ repo: p.repo, token, sleep })]));
/** Where this run is (or goes): this repository, unless a second place is set and has more room. */
let place = PLACES[0];
let gh = hubs.get(place.remote);
const goTo = (p) => { place = p; gh = hubs.get(p.remote); };
/** The fleet's branches there as GitHub lists them, [sha, name]; by git when GitHub's answer could not be had. */
const branches = async (prefix, p = place) => (await hubs.get(p.remote).refs(prefix)) ?? [...(spawnSync('git', ['ls-remote', p.remote, `refs/heads/${prefix}*`], { encoding: 'utf8' }).stdout || '').matchAll(/^([0-9a-f]{40})\trefs\/heads\/([\w/-]+)$/gm)].map(([, sha, name]) => [sha, name]);
const drop = async (name, p = place) => { if (!(await hubs.get(p.remote).remove(name))) spawnSync('git', ['push', '-q', p.remote, `:refs/heads/${name}`]); };
/** The places that hold this branch (with one place, that one, unasked). */
async function holding(name) {
  if (PLACES.length === 1) return PLACES;
  const out = [];
  for (const p of PLACES) if ((await branches(name, p)).some(([, found]) => found === name)) out.push(p);
  return out;
}
/** Sends the commit: to --where, or to the place with more room; back here if the second place refuses. False: not sent. */
async function send() {
  const asked = opt('--where', '');
  if (asked) {
    const named = PLACES.find((p) => p.remote === asked);
    if (!named) return `--where ${asked}: there is no such place (git remote add ${asked} …)`;
    goTo(named);
  } else if (PLACES.length > 1) {
    const found = [];
    const SEEN = require('node:path').join(require('node:os').tmpdir(), 'debaser-fleet-seen.json');
    let seen = {};
    try { seen = JSON.parse(require('node:fs').readFileSync(SEEN, 'utf8')); } catch { /* none kept yet */ }
    for (const p of PLACES) found.push({ ...p, load: await loadAt((path) => hubs.get(p.remote).ask(path), Date.now, (seen[p.repo] ||= [])) });
    for (const p of found) console.log(`fleet: ${p.repo}: ${p.load ? `${p.load.jobs} job(s) there, ${p.limit} computers${p.load.stale ? ', and something has stood over ten minutes' : ''}` : 'could not be asked'}`);
    const parts = share(found, plan.length);
    // (What is sent now counts for the next sender, who may be handed the same reading.)
    for (const part of parts) { const kept = seen[part.place.repo]; if (kept?.length) kept[kept.length - 1].jobs += part.count; }
    try { require('node:fs').writeFileSync(SEEN, JSON.stringify(seen)); } catch { /* the next one asks for itself */ }
    if (parts.length > 1) { twoParts = parts; return 'two'; }
    goTo(PLACES.find((p) => p.remote === parts[0].place.remote));
  }
  if (dry) return '';
  const push = () => spawnSync('git', ['push', '-q', place.remote, `${sha}:refs/heads/${branch}`], { encoding: 'utf8' });
  let pushed = push();
  if (pushed.status !== 0 && place !== PLACES[0]) {
    console.log(`fleet: ${place.repo} refused the send (${pushed.stderr.trim().split('\n')[0].slice(0, 160)}): sending here instead`);
    goTo(PLACES[0]);
    pushed = push();
  }
  return pushed.status === 0 ? '' : `the push was refused: ${pushed.stderr.trim().slice(0, 400)}`;
}

let twoParts = null;
/**
 * A run too large for what is free in one place: a sender of this same tool for each part, with its own run and waiter.
 * Red anywhere is red; else not run anywhere is not run. Their --result files are put together into the one asked for.
 */
async function inTwo(resultTo) {
  if (dry) return console.log(`fleet: DRY RUN, nothing sent: ${twoParts.map((p) => `${p.count} job(s) would go to ${p.place.repo}`).join(', ')}`);
  const own = flags.filter((flag, i) => flag !== '--result' && flags[i - 1] !== '--result');
  let from = 0;
  const ends = await Promise.all(twoParts.map(({ place: p, count }, n) => {
    const range = `${from}-${from += count}`;
    const file = resultTo ? `${resultTo}.part${n + 1}` : '';
    console.log(`fleet: ${count} job(s) of ${plan.length} go to ${p.repo} (more is free than in one place)`);
    const argv = [__filename, ...own, '--where', p.remote, '--slice', range, ...(file ? ['--result', file] : []), ...(dash === -1 ? [] : ['--', ...commands])];
    return new Promise((done) => require('node:child_process').spawn(process.execPath, argv, { stdio: 'inherit', windowsHide: true }).on('exit', (code) => done({ code: code ?? 2, file })));
  }));
  if (resultTo) {
    const got = ends.map((end) => { try { return JSON.parse(readFileSync(end.file, 'utf8')); } catch { return null; } }).filter(Boolean);
    if (got.length === ends.length) writeFileSync(resultTo, JSON.stringify({ ...got[0], jobs: got.flatMap((one) => one.jobs) }, null, 1));
    for (const end of ends) rmSync(end.file, { force: true });
  }
  process.exitCode = ends.some((end) => end.code === 1) ? 1 : Math.max(...ends.map((end) => end.code));
  console.log(`fleet: both parts are in: ${process.exitCode === 0 ? 'all green' : process.exitCode === 1 ? 'RED' : 'NOT RUN in part'}`);
}

/** The run named by --adopt, made this waiter's own: what the sender knew comes from its note, the jobs from what was sent. */
async function takeOver(waiting) {
  const number = adopt.match(/actions\/runs\/(\d+)/)?.[1] ?? adopt.match(/^\d+$/)?.[0];
  let name = number ? '' : adopt.replace(/^refs\/heads\//, '');
  if (number) for (const p of PLACES) name ||= (await hubs.get(p.remote).ask(`actions/runs/${number}`))?.head_branch ?? '';
  if (name && !name.startsWith('fleet/')) name = `fleet/${name}`;
  if (!/^fleet\/[\w-]+$/.test(name)) return { no: `--adopt: no run of the fleet is named by "${adopt}"` };
  let at;
  for (const p of PLACES) {
    at = (await branches(name, p)).find(([, found]) => found === name)?.[0];
    if (at) { goTo(p); break; }
  }
  if (!at) return { no: `--adopt: ${name} is not there any more (its answer was read, or it was let go): see the Actions page` };
  if (spawnSync('git', ['cat-file', '-e', at]).status !== 0) git(['fetch', '-q', place.remote, name]);
  const taken = waiting.adopt(name);
  if (taken.waiter) return { no: `--adopt: ${name} still has its waiter (process ${taken.waiter}): it needs no taking over` };
  const note = taken.note ?? {};
  branch = name;
  sha = at;
  group = name.slice(6).replace(/-[0-9a-z]+$/, '');
  plan = JSON.parse(git(['show', `${sha}:.github/fleet.json`]));
  stepsOf = new Map(note.steps ?? []);
  changed = note.changed ?? [];
  atHome = note.atHome ?? [];
  suite = note.suite ?? [];
  head = note.head || git(['rev-parse', `${sha}^`]);
  os = plan[0].os;
  minutes = Math.max(...plan.map((job) => job.minutes));
  return { note };
}

let bad = 0;
/** Jobs that are red by their checks. */
let redJobs = 0;
/** The red checks at the commit this work started from: red there too, they are main's and not this work's. */
async function askMain(reds) {
  const names = [...reds.keys()];
  const base = git(['merge-base', head, 'origin/main']);
  const there = names.filter((name) => spawnSync('git', ['cat-file', '-e', `${base}:Temp/${name}`]).status === 0);
  if (there.length === 0) return console.log('fleet: main has none of the red checks yet: they are yours');
  if (there.length > 12) return console.log(`fleet: ${there.length} red checks are too many to ask of main: look at the first`);
  const jobs = there.map((name, i) => ({ id: `job-${i}`, os, minutes: 20, keep: '', name, command: `npm run -s checks -- --names ${name}` }));
  const own = join(git(['rev-parse', '--absolute-git-dir']), `fleet-main-index-${process.pid}`);
  const asked = `fleet/${group}-main-${Date.now().toString(36)}`;
  try {
    const env = { ...process.env, GIT_INDEX_FILE: own };
    git(['read-tree', base], { env });
    git(['update-index', '--add', '--cacheinfo', `100644,${git(['hash-object', '-w', '--stdin'], { env, input: JSON.stringify(jobs) })},.github/fleet.json`], { env });
    const at = git(['commit-tree', git(['write-tree'], { env }), '-p', base, '-m', `fleet asks main for ${group} (throwaway)`]);
    if (spawnSync('git', ['push', '-q', place.remote, `${at}:refs/heads/${asked}`]).status !== 0) return console.log('fleet: main could not be asked about the red checks (the push was refused)');
  } finally {
    rmSync(own, { force: true });
  }
  console.log(`fleet: asking main (${base.slice(0, 9)}) about ${there.join(', ')}`);
  const { run, list, lost, denied } = await waitForRun({ gh, branch: asked, minutes: 20, sleep });
  await drop(asked);
  if (!run || lost || denied) return console.log('fleet: no answer about main: judge the red checks yourself');
  const said = new Map();
  for (const name of there) {
    const job = list.find((one) => one.name === name);
    // (A computer that never came to it says nothing.)
    if (job?.conclusion === 'success') said.set(name, { ok: true });
    else if (job?.conclusion === 'failure') said.set(name, { ok: false, text: (await gh.ask(`actions/jobs/${job.id}/logs`, { text: true }) || '').replace(/^\d{4}-\d\d-\d\dT[\d:.]+Z /gm, '').replace(/\u001b\[[\d;]*m/g, '') });
  }
  const { main, mine, other, unsure, nothing: broke, nothingThere } = whose(new Map([...reds].filter(([name]) => there.includes(name))), said);
  mine.push(...names.filter((name) => !there.includes(name) && !testedNothing(reds.get(name))));
  if (broke.length) console.log(`fleet: TESTED NOTHING HERE, on main it does: this work broke the test itself: ${broke.join(', ')}`);
  if (nothingThere.length) console.log(`fleet: TESTED NOTHING, HERE AND ON MAIN: not "red as on main" but a broken test that somebody must mend: ${nothingThere.join(', ')}  ${run.html_url}`);
  if (main.length) console.log(`fleet: RED ON MAIN TOO, in the same words, not yours: ${main.join(', ')}  ${run.html_url}`);
  if (mine.length) console.log(`fleet: RED ONLY HERE, yours (or by chance: run it once more alone): ${mine.join(', ')}`);
  if (other.length) console.log(`fleet: RED ON MAIN AS WELL, BUT FOR ANOTHER REASON, OR ITS LINE NAMES NONE: compare the logs yourself: ${other.join(', ')}  ${run.html_url}`);
  if (unsure.length) console.log(`fleet: main did not get to: ${unsure.join(', ')}`);
  if (main.length && !mine.length && !other.length && !unsure.length && !broke.length && !nothingThere.length && bad === redJobs) console.log('fleet: NONE OF THE RED CHECKS IS YOURS');
}

(async () => {
const began = Date.now();
if (count) {
  for (const p of PLACES) console.log(`fleet: ${p.repo}: ${await jobsRunning((path) => hubs.get(p.remote).ask(path)) ?? '?'} job(s) running now (${p.limit} at most)`);
  return;
}
const waiting = notes();
const taken = adopt === null ? null : await takeOver(waiting);
if (taken?.no) return giveUp(taken.no);
const before = taken?.note;
const resultTo = opt('--result', '') ? resolve(opt('--result')) : before?.result ?? '';
const learn = flags.includes('--learn') || Boolean(before?.learn);
const noMain = flags.includes('--no-main') || Boolean(before?.noMain);
/** What the note keeps for whoever takes the run over. */
const kept = { head, steps: [...stepsOf], changed, atHome, suite, result: resultTo, learn, noMain };
if (adopt === null) {
  const no = await send();
  if (no === 'two') return inTwo(resultTo);
  if (no) return giveUp(no);
  if (dry) return console.log(`fleet: DRY RUN, nothing sent: ${plan.length} job(s) would go to ${place.repo} (${place.remote}) as refs/heads/${branch}; ${changed.length} changed file(s) with HEAD ${head.slice(0, 9)}`);
}
waiting.put(branch, process.pid, kept);
setInterval(() => waiting.beat(branch), 60000).unref();
// Stopped on purpose (Ctrl+C): the run is nobody's, the next send lets it go. A waiter that is ended from outside says nothing and is held.
for (const signal of ['SIGINT', 'SIGBREAK']) process.once(signal, () => { waiting.stopped(branch); process.kill(process.pid, signal); });
if (adopt === null) {
  for (const old of new Set([...await toLetGo(), ...waiting.forgotten()])) {
    for (const p of await holding(old)) {
      if (await hubs.get(p.remote).letGo(old)) console.log(`fleet: ${old} is let go: nobody waits for it any more`);
      await drop(old, p);
    }
  }
  console.log(`fleet: ${plan.length} job(s) on ${os} for ${group} (${git(['rev-parse', '--short', 'HEAD'])} + changes)`);
  console.log(`fleet: if this waiter is ended, within 45 minutes: node scripts/fleet.cjs --adopt ${branch}`);
  if (place !== PLACES[0]) console.log(`fleet: this run is at ${place.repo} (more room there); what --keep saved: gh run download <number> -R ${place.repo}`);
} else console.log(`fleet: taken over: ${branch}, ${plan.length} job(s) on ${os} (${head.slice(0, 9)} + changes)`);
const out = join(ROOT, 'Temp', 'fleet', branch.slice(6));
mkdirSync(out, { recursive: true });
const secs = (job) => Math.round((Date.parse(job.completed_at) - Date.parse(job.started_at)) / 1000);
const took = {};
/** Test -> how many claims it asked (scripts/claims.cjs), of the green ones. */
const claims = {};
const claimsBefore = CLAIMS.table();
const reds = new Map();
let asked = 0;
const heard = new Set();
/** Job name -> where its log was kept. */
const logOf = new Map();
/** One job that has ended: its log kept, its steps told. */
async function hear(job, last = false) {
  if (job.name === 'plan' || heard.has(job.id)) return;
  const text = (await gh.ask(`actions/jobs/${job.id}/logs`, { text: true }) || '').replace(/^\d{4}-\d\d-\d\dT[\d:.]+Z /gm, '').replace(/\u001b\[[\d;]*m/g, '');
  // (GitHub has a log only some moments after its job: asked again at the end. None then either: the job's own word stands.)
  if (text === '' && !last) return;
  heard.add(job.id);
  const together = stepsOf.get(job.name) ?? [];
  const parts = together.length > 1 && text !== '' ? apart(text, together).map((part, n) => ({ ...part, name: together[n].slice(0, 90) })) : [{ name: job.name, text, ok: job.conclusion === 'success', seconds: secs(job) }];
  if (parts.length > 1) bad += parts.filter((part) => !part.ok).length;
  else if (!parts[0].ok) bad += 1;
  asked += parts.length;
  for (const part of parts) tell(part, job);
}
function tell({ name: called, text, ok, seconds }, job) {
  let file = join(out, `${called.replace(/[^\w-]+/g, '-').slice(0, 60)}.log`);
  // (Two steps may begin alike: neither writes over the other.)
  for (let n = 2; existsSync(file); n += 1) file = file.replace(/(-\d+)?\.log$/, `-${n}.log`);
  writeFileSync(file, text);
  logOf.set(called, file);
  for (const [, name, s] of (text.match(/^TIMES .*$/m)?.[0] ?? '').matchAll(/(check-[\w-]+\.cjs) (\d+)/g)) took[name] = Number(s);
  Object.assign(claims, CLAIMS.read(text));
  if (!ok && /^FAIL check-/m.test(text)) redJobs += 1;
  if (!ok) for (const [, name] of text.matchAll(/^FAIL (check-[\w-]+\.cjs)/gm)) reds.set(name, why(text, name));
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${called} (${seconds} s${ok ? '' : `, ${job.conclusion}`})${ok ? '' : `  log: ${relative(ROOT, file).replace(/\\/g, '/')}`}`);
  if (!ok && job.conclusion !== 'cancelled') {
    const at = text.lastIndexOf('##[error]Process completed');
    const lines = text.slice(0, at === -1 ? undefined : at).trimEnd().split('\n');
    const red = lines.filter((line) => /^(FAIL|RED|not ok|\s+FAIL)|error TS|✖ \d+ problem|checks passed|did not pass|failed:/i.test(line));
    for (const line of (red.length ? red.slice(-25) : lines.slice(-15))) console.log(`     ${line.slice(0, 220)}`);
  }
}
const { run, list, reached, lost, denied } = await waitForRun({ gh, branch, minutes, sleep, ended: hear });
waiting.take(branch);
await drop(branch);
// From here on no process.exit: after a fetch it can crash Node on Windows, with a code of its own. Not red either:
// nothing is known about the run.
if (denied) return giveUp(`GitHub refused the sign-in (gh auth status says why): what the run did is not known  ${run?.html_url ?? ''}`);
if (!run) return giveUp(reached ? 'GitHub never started the run (see the Actions page)' : 'GitHub could not be reached: what the run did is not known (see the Actions page)');
if (lost) return giveUp(`GitHub could not be reached: what the run did is not known  ${run.html_url}`);

const real = list.filter((job) => job.name !== 'plan');
for (const job of real) await hear(job, true);
bad += plan.length - real.length;
asked += plan.length - real.length;
const told = JSON.stringify({ url: run.html_url, sha, head, changed, atHome, suite, jobs: plan.map((asked) => { const job = real.find((one) => one.name === asked.name); return { name: asked.name, command: asked.command, conclusion: job?.conclusion ?? 'none', seconds: job ? secs(job) : 0, log: logOf.get(asked.name) ?? null }; }) }, null, 1);
if (existsSync(out)) writeFileSync(join(out, 'run.json'), told);
if (resultTo) writeFileSync(resultTo, told);
if (learn && Object.keys(took).length) {
  const file = join(__dirname, 'fleet-times.json');
  let known = {};
  try { known = JSON.parse(readFileSync(file, 'utf8')); } catch { /* the first time */ }
  const now = Object.entries({ ...known, ...took }).sort(([a], [b]) => (a < b ? -1 : 1));
  writeFileSync(file, `${JSON.stringify(Object.fromEntries(now), null, 1)}\n`);
  if (Object.keys(claims).length) writeFileSync(join(__dirname, 'fleet-claims.json'), `${JSON.stringify(CLAIMS.learn(CLAIMS.table(), claims, flags.includes('--fewer-ok')), null, 1)}\n`);
  console.log(`fleet: learned the seconds of ${Object.keys(took).length} checks (scripts/fleet-times.json)`);
}
if (real.some((job) => job.conclusion === 'cancelled')) console.log('fleet: CANCELLED jobs say nothing: a newer send of the same took its place, or they took too long');
sayHome();
if (flags.includes('--pack')) console.log('fleet: steps shared their computers: times in these logs do not count');
const against = Object.keys(claims).length ? CLAIMS.compare(claims, claimsBefore) : null;
const empty = [...reds].filter(([, reason]) => testedNothing(reason)).map(([name]) => name);
if (empty.length) console.log(`fleet: TESTED NOTHING (not compiled, a file not found, or no claim asked): ${empty.join(', ')}`);
if (against?.fewer.length) console.log(`fleet: FEWER CLAIMS THAN IN THE LAST GREEN RUN: ${against.fewer.join(', ')}`);
console.log(`fleet: ${asked - bad} of ${asked} passed in ${Math.round((Date.now() - began) / 1000)} s${against ? `; ${against.said}${against.fewer.length ? `, ${against.fewer.length} FEWER THAN BEFORE` : ''}` : ''}  ${run.html_url}`);
process.exitCode = bad === 0 ? 0 : 1;
if (reds.size && !noMain) await askMain(reds);
})().catch((error) => giveUp(`the waiting failed: ${error.message}`));
