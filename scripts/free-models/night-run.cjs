/*
 * FREE MODELS, the night shift's run (night.mjs starts it): the whole check suite on the gaming PC, through heavy-step's
 * own lane to it (`remote-lane.cjs`, the same one a session's `npm run checks` takes), and nowhere else. Called here
 * rather than through heavy-step.cjs because that falls back to SERVER, and Luke's yes was for the gaming PC.
 *   node night-run.cjs <remote-lane.cjs> <repository> <commit>        exit 0 passed, 1 failed, 100 the PC did not run it
 *
 * The suite includes the database checks, and two copies of those at once wipe each other's set-up (a false red). So,
 * like a whole run heavy-step sends there, it first takes the database-checks lock (db-lock.cjs beside the lane, which
 * says the rules; R1201-04, 2026-12-01) and waits while SERVER's turn or light lane runs the checks, while a SERVER
 * checks step that gave way is next, or while someone else holds the lock. Past MOST_WAIT_MS it does not run (exit 100).
 * No db-lock.cjs there: it runs as it did before.
 */
const fs = require('fs');
const path = require('path');

const [lanePath, root, sha] = process.argv.slice(2);
const LANE = path.dirname(lanePath);
const EVERY_MS = Number(process.env.NIGHT_LOCK_EVERY_MS) || 20_000;
// The run itself takes about 30 minutes and night.mjs ends it all at 90.
const MOST_WAIT_MS = Number(process.env.NIGHT_LOCK_MOST_MS) || 40 * 60_000;

let dbLock = null;
try { dbLock = require(path.join(LANE, 'db-lock.cjs')); } catch { /* not installed */ }

const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (error) { return error.code === 'EPERM'; } };
const readJson = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return null; } };

/** heavy-step's checksRunning(), read from its files in the lane folder: why the night run must not go yet, or null. */
function serverRunsChecks() {
  for (const [file, place] of [['heavy-step.lock', "SERVER's turn is running the checks"], ['heavy-step.light.lock', "SERVER's light lane is running checks"]]) {
    const h = readJson(path.join(LANE, file));
    if (h && h.pid && alive(h.pid) && dbLock.CHECKS.test(String(h.what || ''))) return `${place} (${h.who}: ${h.what})`;
  }
  const wait = path.join(LANE, 'heavy-step.lock.dbwait');
  let names = [];
  try { names = fs.readdirSync(wait).filter((n) => /^\d+\.json$/.test(n)); } catch { /* none */ }
  for (const name of names) {
    const g = readJson(path.join(wait, name));
    if (g && g.pid && alive(g.pid)) return `a SERVER checks step that already gave way is next (${g.who})`;
  }
  return null;
}

async function takeLock() {
  if (!dbLock) return true;
  const until = Date.now() + MOST_WAIT_MS;
  let said = '';
  for (;;) {
    const got = dbLock.take({ who: 'NIGHT SHIFT', what: 'npm run checks (night shift)', where: 'the GAMING PC' }, serverRunsChecks);
    if (got.ok) return true;
    if (got.why !== said) { console.log(`night shift: waiting: ${got.why}`); said = got.why; }
    if (Date.now() >= until) {
      console.log(`night shift: not run: the database checks elsewhere did not end within ${Math.round(MOST_WAIT_MS / 60_000)} min`);
      return false;
    }
    await new Promise((resolve) => setTimeout(resolve, EVERY_MS));
  }
}

takeLock()
  .then((go) => (go ? require(lanePath).runOnPc({ kind: 'checks', sha }, root) : null))
  // The lock goes with this process ('exit', db-lock.cjs).
  .then((code) => process.exit(code === null ? 100 : code))
  .catch((error) => {
    // The message too: on 2026-12-01 "(TypeError)" alone took a session to trace (R1201-02).
    console.log(`night shift: the run could not start (${error.name}: ${String(error.message).slice(0, 300)})`);
    process.exit(100);
  });
