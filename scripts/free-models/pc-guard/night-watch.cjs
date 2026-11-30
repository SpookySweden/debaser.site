/*
 * FREE MODELS, the night shift's watch (night.mjs): runs on the gaming PC only while the night's check run does, and ends
 * that run within seconds when a Steam game (Steam's own RunningAppID) or a League match starts. Luke's yes was to a run
 * "only when it's due and no game is running".
 *
 * SERVER copies it over and starts it over SSH beside the run (pc.mjs `nightWatch`). Not part of the sign-in guard: SSH
 * jobs run with administrator rights, which the guard does not have, so it could not end them.
 *   node night-watch.cjs <commit> <most milliseconds>
 * Says "watching", then "stopped: <why>" if it ended the run. Exits when the run does.
 */
const { execFileSync } = require('node:child_process');
const { readFileSync, rmSync } = require('node:fs');
const { join } = require('node:path');

const EVERY_MS = 3000;
// The job runner's own lock, one folder up.
const LOCK = join(__dirname, '..', 'job.lock');

/** Whether the lock is the night's own run: that commit, a checks job, begun after this watch. A day job never is. Pure. */
function ours({ lock, sha, since }) {
  return Boolean(lock) && lock.kind === 'checks' && lock.sha === sha && Number.isInteger(lock.pid) && Date.parse(lock.started) >= since;
}

/**
 * One look: `stop` the run's process, `over` when it has ended, else `wait`. The lock must be missing twice running to
 * count as ended: one read that failed must not send the watch home while the run goes on. Pure.
 */
function look({ lock, sha, since, game, seen, missed }) {
  if (ours({ lock, sha, since })) return game ? { do: 'stop', pid: lock.pid } : { do: 'wait', seen: true, missed: false };
  return seen && missed ? { do: 'over' } : { do: 'wait', seen: Boolean(seen), missed: Boolean(seen) };
}

const run = (file, args) => {
  try {
    return execFileSync(file, args, { encoding: 'utf8', windowsHide: true, timeout: 20_000, stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return '';
  }
};

function game() {
  const steam = /RunningAppID\s+REG_DWORD\s+0x([0-9a-f]+)/i.exec(run('reg', ['query', 'HKCU\\Software\\Valve\\Steam', '/v', 'RunningAppID']));
  if (steam && parseInt(steam[1], 16) > 0) return `Steam game ${parseInt(steam[1], 16)}`;
  return /"League of Legends\.exe"/i.test(run('tasklist', ['/NH', '/FO', 'CSV'])) ? 'a League match' : '';
}

function lockNow() {
  try {
    return JSON.parse(readFileSync(LOCK, 'utf8'));
  } catch {
    return null;
  }
}

async function main() {
  const sha = process.argv[2];
  const until = Date.now() + Number(process.argv[3]);
  const since = Date.now() - 1000;
  let step = {};
  console.log('watching');
  while (Date.now() < until) {
    const why = game();
    step = look({ lock: lockNow(), sha, since, game: why, seen: step.seen, missed: step.missed });
    if (step.do === 'over') return;
    if (step.do === 'stop') {
      // Said first, so SERVER has it by the time its end of the run closes.
      console.log(`stopped: ${why}`);
      run('taskkill', ['/f', '/t', '/pid', String(step.pid)]);
      // A server or browser a check started may have outlived the tree: only what runs from the job runner's own copy.
      run('powershell', ['-NoProfile', '-Command', "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*debaser-worker\\repo*' -and $_.ProcessId -ne $PID } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"]);
      rmSync(LOCK, { force: true });
      return;
    }
    await new Promise((done) => setTimeout(done, EVERY_MS));
  }
}

module.exports = { ours, look };
if (require.main === module) main();
