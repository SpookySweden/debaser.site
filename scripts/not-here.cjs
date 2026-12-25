/*
 * SERVER is for the site (2026-12-25): checks, `verify`, `lint` and `typecheck` started bare on it go to GitHub's computers by themselves, with a line that says so. One such run had gone on there for 200 minutes, its
 * starter long gone.
 *
 * Bare is what neither heavy-step nor the fleet started. What takes under a minute stays, and so does what must (scripts/fleet-home.json), and what GitHub could not have: a check git doesn't know yet.
 * `--here` runs it here all the same (NOT_HERE=off for a whole shell).
 *   node scripts/not-here.cjs tsc --noEmit      what `npm run typecheck` is: the tool itself everywhere else, and with words of your own after it (`npm run lint -- app/x.tsx`)
 */
const { spawnSync } = require('node:child_process');
const { existsSync, readFileSync } = require('node:fs');
const { join } = require('node:path');

const SHORT = 60;
const UNKNOWN = 20;

/** Started by heavy-step or the fleet, or told to stay. */
const kept = (env) => Boolean(env.HEAVY_STEP_TURN || env.FLEET === '1' || env.CI || env.NOT_HERE === 'off');
/** (The site's host stands beside the repository there, and on no other machine.) */
const isServer = () => process.platform === 'win32' && existsSync('C:/DRIVES/G/DEBASER-HOST/self-update.cjs');

/** What goes and what stays. `seconds`: how long each check takes, as far as known; `home`: what must stay; `known`: the checks git has. */
function decide({ onServer, env = {}, argv = [], names, seconds = {}, home = {}, known = null }) {
  const stay = (why) => ({ go: [], why });
  if (!onServer) return stay('not on SERVER');
  if (kept(env)) return stay('started by heavy-step or the fleet');
  if (argv.includes('--here') || argv.includes('--plan')) return stay('asked for here');
  const fresh = known === null ? [] : names.filter((name) => !known.has(name));
  if (fresh.length) return stay(`git does not know ${fresh.slice(0, 3).join(', ')} yet: node scripts/fleet.cjs <GROUP> --also Temp/${fresh[0]} -- ... sends it`);
  const go = names.filter((name) => !home[name]);
  const took = go.reduce((sum, name) => sum + (seconds[name] ?? UNKNOWN), 0);
  if (took < SHORT) return stay('under a minute');
  return { go, took: Math.round(took), left: names.filter((name) => home[name]) };
}

/** Sends the run away if it is to go: its exit code, or null when it is to run here. */
function sendAway(names, root) {
  const read = (file) => { try { return JSON.parse(readFileSync(join(root, 'scripts', file), 'utf8')); } catch { return {}; } };
  const onServer = isServer();
  if (!onServer || !existsSync(join(root, 'scripts', 'fleet.cjs'))) return null;
  const listed = spawnSync('git', ['ls-files', 'Temp', 'scripts'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 });
  const known = listed.status === 0 ? new Set(listed.stdout.split('\n').map((path) => path.split('/').pop())) : null;
  const said = decide({ onServer, env: process.env, argv: process.argv, names, seconds: read('fleet-times.json'), home: read('fleet-home.json'), known });
  if (!said.go.length) {
    if (/git does not know/.test(said.why)) console.log(`checks: SERVER is for the site. ${said.why}`);
    return null;
  }
  console.log(`checks: SERVER is for the site: these ${said.go.length} checks (about ${said.took} s) go to GitHub's computers now. Only what git has, and your changes to it, goes along. (--here: run them here all the same)`);
  if (said.left.length) console.log(`checks: NOT RUN, these must stay at home and want heavy-step: ${said.left.join(', ')}`);
  const shards = Math.max(1, Math.min(16, Math.ceil(said.took / 900)));
  const run = spawnSync(process.execPath, [join(root, 'scripts', 'fleet.cjs'), 'BARE', '--checks', said.go.join(','), '--shards', String(shards)], { cwd: root, stdio: 'inherit' });
  return run.status ?? 2;
}

/** Whether whole commands go. `unknown`: files of code that git does not know: GitHub would judge without them, so the run stays, and says why. */
function decideCommands({ onServer, env = {}, argv = [], unknown = [] }) {
  if (!onServer || kept(env) || argv.includes('--here')) return { go: false };
  if (unknown.length) return { go: false, why: `git does not know ${unknown.slice(0, 3).join(', ')}${unknown.length > 3 ? ` and ${unknown.length - 3} more` : ''} yet, so it runs here: commit first, then it goes to GitHub` };
  return { go: true };
}

/** Sends whole commands away if they are to go: the exit code, or null when they are to run here. */
function sendCommands(what, commands) {
  if (!isServer() || kept(process.env)) return null;
  const git = (...words) => spawnSync('git', words, { encoding: 'utf8', maxBuffer: 1 << 28 }).stdout || '';
  const root = git('rev-parse', '--show-toplevel').trim();
  if (!root || !existsSync(join(root, 'scripts', 'fleet.cjs'))) return null;
  const unknown = git('ls-files', '--others', '--exclude-standard').split('\n').filter((path) => /\.(ts|tsx|js|jsx|cjs|mjs|css|json)$/.test(path));
  const said = decideCommands({ onServer: true, env: process.env, argv: process.argv, unknown });
  if (!said.go) {
    if (said.why) console.log(`${what}: SERVER is for the site. ${said.why}`);
    return null;
  }
  console.log(`${what}: SERVER is for the site: this goes to GitHub's computers now, with your changes to what git has. (npm run ${what} -- --here: run it here all the same)`);
  return spawnSync(process.execPath, [join(root, 'scripts', 'fleet.cjs'), `BARE-${what.toUpperCase()}`, '--', ...commands], { cwd: root, stdio: 'inherit' }).status ?? 2;
}

module.exports = { SHORT, decide, decideCommands, sendAway, sendCommands };

if (require.main === module) {
  // `npm run typecheck` and `npm run lint`: npm says which one it is.
  const words = process.argv.slice(2).filter((word) => word !== '--here');
  const plain = words.join(' ') === 'tsc --noEmit' || words.join(' ') === 'eslint';
  const what = words[0] === 'tsc' ? 'typecheck' : 'lint';
  const away = plain ? sendCommands(what, [`npm run ${what}`]) : null;
  if (away !== null) process.exit(away);
  const { status } = spawnSync(process.execPath, [require.resolve(words[0] === 'tsc' ? 'typescript/bin/tsc' : join(process.cwd(), 'node_modules', 'eslint', 'bin', 'eslint.js')), ...words.slice(1)], { stdio: 'inherit' });
  process.exit(status ?? 1);
}
