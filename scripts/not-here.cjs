/*
 * SERVER is for the site (2026-12-25): checks, `verify`, `lint` and `typecheck` started bare on it are done by GitHub's computers. One such run had gone on there for 200 minutes, its starter long gone.
 *
 * What is on GitHub is public and can't be called back, so nothing becomes public by itself (SHIPPER, the same day). Bare is what neither heavy-step nor the fleet started; then:
 *   nothing uncommitted, and the commit on origin already     it goes to GitHub, and says so
 *   anything else                                             NOTHING RUNS; it says which files would become public and how to go on:
 *     -- --send     to GitHub all the same: these files become public (never .env or keys: scripts/fleet.cjs refuses them)
 *     -- --here     here, on SERVER, below normal priority (NOT_HERE=off for a whole shell)
 * What takes under a minute stays, and so does what must (scripts/fleet-home.json).
 *   node scripts/not-here.cjs tsc --noEmit      what `npm run typecheck` is: the tool itself everywhere else, and with words of your own after it (`npm run lint -- app/x.tsx`)
 */
const { spawnSync } = require('node:child_process');
const { existsSync, readFileSync } = require('node:fs');
const os = require('node:os');
const { join } = require('node:path');

const SHORT = 60;
const UNKNOWN = 20;
const STOPPED = 3;

/** Started by heavy-step (either mark) or the fleet, or told to stay. */
const kept = (env) => Boolean(env.HEAVY_STEP_TURN || env.HEAVY_STEP_HERE || env.FLEET === '1' || env.CI || env.NOT_HERE === 'off');
/** (The site's host stands beside the repository there, and on no other machine.) */
const isServer = () => process.platform === 'win32' && existsSync('C:/DRIVES/G/DEBASER-HOST/self-update.cjs');

/** Here all the same: what it starts takes its priority over, and the site goes first. */
const behind = () => { try { os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL); } catch { /* as it is */ } };

/** Which checks are GitHub's. `seconds`: how long each takes, as far as known; `home`: what must stay. None: they run where they are. */
function decide({ onServer, env = {}, argv = [], names, seconds = {}, home = {} }) {
  const stay = (why) => ({ go: [], why });
  if (!onServer) return stay('not on SERVER');
  if (kept(env)) return stay('started by heavy-step or the fleet');
  if (argv.includes('--here') || argv.includes('--plan')) return stay('asked for here');
  const go = names.filter((name) => !home[name]);
  const took = go.reduce((sum, name) => sum + (seconds[name] ?? UNKNOWN), 0);
  if (took < SHORT) return stay('under a minute');
  return { go, took: Math.round(took), left: names.filter((name) => home[name]) };
}

/** Whether it may go by itself. `changed`: tracked files with uncommitted changes; `unpushed`: files of commits that are on no branch of origin; `fresh`: files of code git does not know (they never go). */
function mayGo({ argv = [], changed = [], unpushed = [], fresh = [] }) {
  const open = [...new Set([...changed, ...unpushed])];
  if (argv.includes('--send')) return { go: true, open, fresh };
  return { go: open.length === 0 && fresh.length === 0, open, fresh };
}

const some = (files) => `${files.slice(0, 8).join(', ')}${files.length > 8 ? ` and ${files.length - 8} more` : ''}`;

/** What of this worktree would become public. A git that answers nothing counts as something open, never as nothing. */
function openIn(root) {
  const git = (...words) => {
    const run = spawnSync('git', words, { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 });
    return run.status === 0 ? run.stdout.split('\n').filter(Boolean) : null;
  };
  const changed = git('diff', '--name-only', 'HEAD') ?? ['(git did not say what is uncommitted)'];
  const there = git('for-each-ref', '--count=1', '--contains', 'HEAD', '--format=%(refname)', 'refs/remotes/origin');
  const unpushed = there?.length ? [] : git('diff', '--name-only', 'origin/main...HEAD') ?? ['(git did not say what is not pushed)'];
  // (A commit that changes no file against main but isn't there is still not there.)
  if (!there?.length && unpushed.length === 0) unpushed.push('(a commit that is not on origin)');
  const fresh = (git('ls-files', '--others', '--exclude-standard') ?? []).filter((path) => /\.(ts|tsx|js|jsx|cjs|mjs|css|json)$/.test(path));
  return { changed, unpushed, fresh };
}

/** Sends it, or says why nothing ran. `how`: the words that start it again. */
function hand(what, how, root, words, argv = process.argv) {
  const said = mayGo({ argv, ...openIn(root) });
  if (!said.go) {
    console.log(`${what}: NOTHING RAN. SERVER is for the site, and GitHub's computers are public:`);
    if (said.open.length) console.log(`  these files would become public: ${some(said.open)}`);
    if (said.fresh.length) console.log(`  git does not know these, GitHub would judge without them: ${some(said.fresh)}`);
    console.log(`  to GitHub all the same: ${how} --send    here on SERVER, behind the site: ${how} --here    (or commit and push first, then it goes by itself)`);
    return STOPPED;
  }
  console.log(`${what}: SERVER is for the site: this goes to GitHub's computers now. ${said.open.length ? `These files become public: ${some(said.open)}` : 'Nothing new becomes public.'} (here all the same: ${how} --here)`);
  if (said.fresh.length) console.log(`${what}: GitHub judges WITHOUT these, git does not know them: ${some(said.fresh)}`);
  return spawnSync(process.execPath, [join(root, 'scripts', 'fleet.cjs'), ...words], { cwd: root, stdio: 'inherit' }).status ?? 2;
}

/** The checks: the exit code, or null when they are to run here. */
function sendAway(names, root) {
  const read = (file) => { try { return JSON.parse(readFileSync(join(root, 'scripts', file), 'utf8')); } catch { return {}; } };
  if (!isServer() || !existsSync(join(root, 'scripts', 'fleet.cjs'))) return null;
  const said = decide({ onServer: true, env: process.env, argv: process.argv, names, seconds: read('fleet-times.json'), home: read('fleet-home.json') });
  if (!said.go.length) {
    if (process.argv.includes('--here') && !kept(process.env)) behind();
    return null;
  }
  console.log(`checks: ${said.go.length} for GitHub's computers (about ${said.took} s)${said.left.length ? `; these must stay at home, through heavy-step: ${said.left.join(', ')}` : ''}`);
  const how = `npm run checks -- ${process.argv.slice(2).filter((word) => word !== '--here' && word !== '--send').join(' ')}`.trim();
  return hand('checks', how, root, ['BARE', '--checks', said.go.join(','), '--shards', String(Math.max(1, Math.min(16, Math.ceil(said.took / 900))))]);
}

/** Whole commands: the exit code, or null when they are to run here. */
function sendCommands(what, commands) {
  if (!isServer() || kept(process.env)) return null;
  if (process.argv.includes('--here')) { behind(); return null; }
  const root = (spawnSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).stdout || '').trim();
  if (!root || !existsSync(join(root, 'scripts', 'fleet.cjs'))) return null;
  return hand(what, `npm run ${what} --`, root, [`BARE-${what.toUpperCase()}`, '--', ...commands]);
}

module.exports = { SHORT, STOPPED, kept, decide, mayGo, openIn, hand, sendAway, sendCommands };

if (require.main === module) {
  // `npm run typecheck` and `npm run lint`.
  const words = process.argv.slice(2).filter((word) => word !== '--here' && word !== '--send');
  const what = words[0] === 'tsc' ? 'typecheck' : 'lint';
  const plain = words.join(' ') === 'tsc --noEmit' || words.join(' ') === 'eslint';
  const away = plain ? sendCommands(what, [`npm run ${what}`]) : null;
  if (away !== null) process.exit(away);
  const tool = what === 'typecheck' ? require.resolve('typescript/bin/tsc') : join(process.cwd(), 'node_modules', 'eslint', 'bin', 'eslint.js');
  process.exit(spawnSync(process.execPath, [tool, ...words.slice(1)], { stdio: 'inherit' }).status ?? 1);
}
