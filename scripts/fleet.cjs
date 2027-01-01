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
 *            --learn   writes how long each check took into scripts/fleet-times.json, by which the checks are spread
 *
 * What goes: HEAD plus the changes to files git already tracks. A new file goes only when --also names it, because THE REPO
 * AND ITS LOGS ARE PUBLIC. Never a key: .env* is refused, and so is a change that looks like one.
 * Checks named in fleet-windows.json need Windows: they go together on one Windows computer, one of the --shards.
 * What must stay at home: the database, the live site, .env, Luke's own programs, and a verdict on speed.
 * Exit: 0 all passed, 1 something failed, 2 refused or not run.
 */
const { execFileSync, spawnSync } = require('node:child_process');
const { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { join, resolve, relative } = require('node:path');
const { github, waitForRun } = require('./fleet-wait.cjs');

const args = process.argv.slice(2);
const dash = args.indexOf('--');
const flags = dash === -1 ? args : args.slice(0, dash);
const commands = dash === -1 ? [] : args.slice(dash + 1);
const opt = (name, fallback) => { const at = flags.indexOf(name); return at === -1 ? fallback : flags[at + 1]; };
const group = String(flags[0] || '').replace(/[^\w-]/g, '');
const refuse = (why) => { console.error(`fleet: NOT RUN: ${why}`); process.exit(2); };
if (!group || group.startsWith('-')) refuse('say who is asking: node scripts/fleet.cjs <GROUP> -- "npm run typecheck"');

const git = (list, extra = {}) => execFileSync('git', list, { encoding: 'utf8', maxBuffer: 1 << 28, ...extra }).trim();
const ROOT = git(['rev-parse', '--show-toplevel']);
process.chdir(ROOT);
const REPO = git(['remote', 'get-url', 'origin']).replace(/^.*github\.com[:/]/, '').replace(/\.git$/, '');
const os = opt('--os', 'linux') === 'windows' ? 'windows-latest' : 'ubuntu-latest';
const minutes = Math.min(120, Number(opt('--minutes', 25)) || 25);
const keep = opt('--keep', '');
// (This branch only: --take <run>: what an earlier run of ours kept is laid in /tmp/taken first; --days: how long this one's is kept.)
const take = String(opt('--take', '')).replace(/\D/g, '');
const more = String(opt('--more', '')).replace(/\D/g, '');      // (a second such run: in /tmp/more)
const days = Math.min(14, Number(opt('--days', 1)) || 1);
const also = String(opt('--also', '')).split(',').map((s) => s.trim()).filter(Boolean);

/** Checks too long for one computer, that can run in parts (`--shard 1/4`): a computer to each part. */
const PARTS = { 'check-omega-laws.cjs': 4 };
/** Checks that were asked for but stay at home (scripts/fleet-home.json says why): named at the end, never counted as passed. */
let atHome = [];

/** The checks, spread so that each computer gets about the same seconds (times from earlier runs where we have them). */
function shards(want, count) {
  const all = [...new Set(git(['ls-files', 'Temp', 'scripts']).split('\n').map((p) => p.split('/')).filter((p) => p.length === 2 && /^check-.*\.cjs$/.test(p[1])).map((p) => p[1]))];
  let asked = all;
  if (want === 'changed') {
    // The runner's own pick, asked here (it reads git and runs nothing), so that it can be spread out.
    const said = spawnSync(process.execPath, ['scripts/run-checks.cjs', '--changed', '--jobs', '3', '--plan'], { encoding: 'utf8', maxBuffer: 1 << 28 }).stdout || '';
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
  const bins = Array.from({ length: Math.min(count, names.length) }, () => ({ s: 0, names: [] }));
  for (const name of names.sort((a, b) => (times[b] ?? 5) - (times[a] ?? 5))) {
    const bin = bins.reduce((a, b) => (b.s < a.s ? b : a));
    bin.s += times[name] ?? 5;
    bin.names.push(name);
  }
  const run = (list) => `npm run -s checks -- --jobs 3 --names ${list.join(',')}`;
  const spread = bins.map((bin, i) => ({ name: `checks ${i + 1} of ${bins.length}`, command: run(bin.names) }));
  if (onWindows.length) spread.push({ name: `checks on Windows (${onWindows.length})`, os: 'windows-latest', command: run(onWindows) });
  for (const name of inParts) for (let n = 1; n <= PARTS[name]; n += 1) spread.push({ name: `${name.slice(6, -4)} ${n} of ${PARTS[name]}`, command: `node Temp/${name} --shard ${n}/${PARTS[name]}` });
  return spread;
}

const jobs = commands.map((command) => ({ name: command.slice(0, 90), command }));
const wantChecks = opt('--checks', null);
if (wantChecks) jobs.push(...shards(wantChecks, Math.max(1, Math.min(36, Number(opt('--shards', wantChecks === 'all' ? 24 : 4))))));
const sayHome = () => { if (atHome.length) console.log(`fleet: NOT JUDGED HERE, run at home through heavy-step (${atHome.length}): ${atHome.join(',')}`); };
if (jobs.length === 0 && wantChecks) { sayHome(); console.log('fleet: no check to send'); process.exit(0); }
if (jobs.length === 0) refuse('no command after -- and no --checks');
if (jobs.length > 60) refuse(`${jobs.length} jobs in one call: 60 at most`);
const plan = jobs.map((job, i) => ({ id: `job-${i}`, os, minutes, keep, take, more, days, ...job }));

// Read once, kept in memory, never printed (scripts/fleet-wait.cjs asks with it).
const signIn = spawnSync('gh', ['auth', 'token'], { encoding: 'utf8' });
const token = signIn.status === 0 ? signIn.stdout.trim() : '';
if (!token) refuse('gh is not signed in here (gh auth token gave nothing)');

// The commit that goes: HEAD, tracked changes, and the files --also names. Your own index and branch are not touched.
const index = join(git(['rev-parse', '--absolute-git-dir']), `fleet-index-${process.pid}`);
const env = { ...process.env, GIT_INDEX_FILE: index };
const branch = `fleet/${group}-${Date.now().toString(36)}`;
let sha;
try {
  git(['read-tree', 'HEAD'], { env });
  git(['add', '-u'], { env });
  for (const file of also) {
    const rel = relative(ROOT, resolve(ROOT, file)).replace(/\\/g, '/');
    if (rel.startsWith('..') || /(^|\/)\.env/.test(rel)) refuse(`${file} may not go to a public place`);
    git(['add', '-f', '--', rel], { env });
  }
  const added = git(['diff', '--cached', '--unified=0', 'HEAD'], { env });
  if (/^\+.*(sk-ant-|sk-or-v1-|-----BEGIN [A-Z ]*PRIVATE KEY|eyJhbGciOi[\w-]{20,}|SERVICE_ROLE_KEY\s*=\s*\S{20,}|POSTGRES_PASSWORD\s*=\s*\S{6,})/m.test(added)) refuse('a change looks like it holds a key');
  if (git(['diff', '--cached', '--name-only', 'HEAD'], { env }).split('\n').some((p) => /(^|\/)\.env/.test(p))) refuse('a .env file changed: it stays at home');
  const blob = git(['hash-object', '-w', '--stdin'], { env, input: JSON.stringify(plan) });
  git(['update-index', '--add', '--cacheinfo', `100644,${blob},.github/fleet.json`], { env });
  sha = git(['commit-tree', git(['write-tree'], { env }), '-p', 'HEAD', '-m', `fleet run for ${group} (throwaway)`]);
} finally {
  rmSync(index, { force: true });
}
const pushed = spawnSync('git', ['push', '-q', 'origin', `${sha}:refs/heads/${branch}`], { encoding: 'utf8' });
if (pushed.status !== 0) refuse(`the push was refused: ${pushed.stderr.trim().slice(0, 400)}`);

const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const giveUp = (why) => { console.error(`fleet: NOT RUN: ${why}`); process.exitCode = 2; };
const gh = github({ repo: REPO, token, sleep });

(async () => {
const began = Date.now();
console.log(`fleet: ${plan.length} job(s) on ${os} for ${group} (${git(['rev-parse', '--short', 'HEAD'])} + changes)`);
const { run, list, reached, lost, denied } = await waitForRun({ gh, branch, minutes, sleep });
spawnSync('git', ['push', '-q', 'origin', `:refs/heads/${branch}`], { encoding: 'utf8' });
// From here on no process.exit: after a fetch it can crash Node on Windows, with a code of its own. Not red either:
// nothing is known about the run.
if (denied) return giveUp(`GitHub refused the sign-in (gh auth status says why): what the run did is not known  ${run?.html_url ?? ''}`);
if (!run) return giveUp(reached ? 'GitHub never started the run (see the Actions page)' : 'GitHub could not be reached: what the run did is not known (see the Actions page)');
if (lost) return giveUp(`GitHub could not be reached: what the run did is not known  ${run.html_url}`);

const out = join(ROOT, 'Temp', 'fleet', branch.slice(6));
mkdirSync(out, { recursive: true });
const secs = (job) => Math.round((Date.parse(job.completed_at) - Date.parse(job.started_at)) / 1000);
const real = list.filter((job) => job.name !== 'plan');
let bad = plan.length - real.length;
const took = {};
for (const job of real) {
  const text = (await gh.ask(`actions/jobs/${job.id}/logs`, { text: true }) || '').replace(/^\d{4}-\d\d-\d\dT[\d:.]+Z /gm, '').replace(/\u001b\[[\d;]*m/g, '');
  const file = join(out, `${job.name.replace(/[^\w-]+/g, '-').slice(0, 60)}.log`);
  writeFileSync(file, text);
  for (const [, name, s] of (text.match(/^TIMES .*$/m)?.[0] ?? '').matchAll(/(check-[\w-]+\.cjs) (\d+)/g)) took[name] = Number(s);
  const ok = job.conclusion === 'success';
  if (!ok) bad += 1;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${job.name} (${secs(job)} s${ok ? '' : `, ${job.conclusion}`})${ok ? '' : `  log: ${relative(ROOT, file).replace(/\\/g, '/')}`}`);
  if (!ok) {
    const at = text.lastIndexOf('##[error]Process completed');
    const lines = text.slice(0, at === -1 ? undefined : at).trimEnd().split('\n');
    const red = lines.filter((line) => /^(FAIL|RED|not ok|\s+FAIL)|error TS|✖ \d+ problem|checks passed|did not pass|failed:/i.test(line));
    for (const line of (red.length ? red.slice(-25) : lines.slice(-15))) console.log(`     ${line.slice(0, 220)}`);
  }
}
if (existsSync(out)) writeFileSync(join(out, 'run.json'), JSON.stringify({ url: run.html_url, sha, jobs: real.map((job) => ({ name: job.name, conclusion: job.conclusion, seconds: secs(job) })) }, null, 1));
if (flags.includes('--learn') && Object.keys(took).length) {
  const file = join(__dirname, 'fleet-times.json');
  let known = {};
  try { known = JSON.parse(readFileSync(file, 'utf8')); } catch { /* the first time */ }
  const now = Object.entries({ ...known, ...took }).sort(([a], [b]) => (a < b ? -1 : 1));
  writeFileSync(file, `${JSON.stringify(Object.fromEntries(now), null, 1)}\n`);
  console.log(`fleet: learned the seconds of ${Object.keys(took).length} checks (scripts/fleet-times.json)`);
}
sayHome();
console.log(`fleet: ${real.length - bad >= 0 ? plan.length - bad : 0} of ${plan.length} passed in ${Math.round((Date.now() - began) / 1000)} s  ${run.html_url}`);
process.exitCode = bad === 0 ? 0 : 1;
})().catch((error) => giveUp(`the waiting failed: ${error.message}`));
