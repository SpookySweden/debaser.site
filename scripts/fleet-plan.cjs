// ONE PLAN AT A TIME, ITS ANSWER SHARED (2027-01-02: four plans begun within four minutes loaded SERVER while a match was
// on). A sender with the same files takes the answer kept for them; any other waits its turn. A holder that is gone is
// passed over, and nobody waits more than five minutes before making its own.
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const DIR = path.join(os.tmpdir(), 'debaser-fleet-plan');
const KEPT_MS = 30 * 60_000;
const alive = (pid) => { if (!(pid > 0)) return false; try { process.kill(pid, 0); return true; } catch (error) { return error.code === 'EPERM'; } };
const sleepSync = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

/** The plan for \`key\` (what it depends on): the kept one, or made now by \`make()\`, one maker at a time. */
function planOnce({ key, make, dir = DIR, waitMs = 5 * 60_000, sleep = sleepSync, now = Date.now }) {
  const file = path.join(dir, `${key}.txt`);
  const lock = path.join(dir, 'lock');
  const kept = () => { try { return now() - fs.statSync(file).mtimeMs < KEPT_MS ? fs.readFileSync(file, 'utf8') : null; } catch { return null; } };
  try { fs.mkdirSync(dir, { recursive: true }); } catch { return make(); }
  const until = now() + waitMs;
  for (;;) {
    const ready = kept();
    if (ready !== null) return ready;
    try { fs.writeFileSync(lock, String(process.pid), { flag: 'wx' }); break; } catch (error) { if (error.code !== 'EEXIST') return make(); }
    try {
      const holder = Number(fs.readFileSync(lock, 'utf8'));
      if (!alive(holder) && now() - fs.statSync(lock).mtimeMs > 2000) { fs.rmSync(lock, { force: true }); continue; }
    } catch { continue; }
    if (now() > until) return make();
    sleep(500);
  }
  try {
    const ready = kept();
    if (ready !== null) return ready;
    const made = make();
    if (made) fs.writeFileSync(file, made);
    return made;
  } finally {
    try { fs.rmSync(lock, { force: true }); } catch { /* gone */ }
  }
}

module.exports = { planOnce };
