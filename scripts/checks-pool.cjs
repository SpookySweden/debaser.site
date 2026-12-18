/**
 * HOW MANY CHECKS AT ONCE, BY FREE MEMORY (coordinator-1211, 2026-12-11). Five at once for every job took the gaming PC to
 * 1.2 GB free when three jobs ran together. So a job runs two checks at once, and starts a third, fourth or fifth only
 * while the machine has 5 GB free at that moment and runs under 8 checks in all; if the free memory falls under 3 GB
 * afterwards, the newest extra check is ended and goes back in the queue.
 *
 * Used by scripts/run-checks.cjs where DEBASER_CHECK_POOL names a folder that every job on that machine shares (the gaming
 * PC's lane sets it). One small file there for each check running; a file whose process has gone does not count.
 */
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const BASE = 2; // this many a job always runs
const JOB_MAX = 5; // and at most this many
const START_GB = 5;
const STOP_GB = 3;
const MACHINE_MAX = 8;
// A check just started has not taken its memory yet: for this long, 1 GB counts as taken for it.
const SETTLE_MS = 15_000;
const SETTLE_GB = 1;
const OLD_MS = 60 * 60 * 1000; // no check takes an hour: its process number belongs to something else by now

/** The memory free now, in GB. A check of this file names a file to read it from instead. */
function machineFreeGB() {
  const fake = process.env.DEBASER_CHECK_POOL_FREE_FILE;
  return fake ? Number(fs.readFileSync(fake, 'utf8')) : os.freemem() / 1024 ** 3;
}

const alive = (pid) => { try { process.kill(pid, 0); return true; } catch (error) { return error.code === 'EPERM'; } };

/** May a job's `nth` check (1, 2, 3 ...) start now? `running`: the checks on the machine, `fresh`: those just started. */
function mayStart({ nth, freeGB, running, fresh }) {
  if (nth <= BASE) return true;
  return running < MACHINE_MAX && freeGB - fresh * SETTLE_GB >= START_GB;
}

function openPool(folder, { freeGB = machineFreeGB, now = Date.now } = {}) {
  fs.mkdirSync(folder, { recursive: true });
  let made = 0;
  /** Every check running on this machine: { file, at }. Files left by a process that has gone are removed. */
  const all = () => {
    const out = [];
    for (const file of fs.readdirSync(folder)) {
      const m = /^(\d+)-(\d+)-(\d+)\.run$/.exec(file);
      if (!m) continue;
      if (alive(Number(m[1])) && now() - Number(m[2]) < OLD_MS) out.push({ file, at: Number(m[2]) });
      else try { fs.unlinkSync(path.join(folder, file)); } catch { /* another job removed it first */ }
    }
    return out;
  };
  return {
    /** A function that ends this check's place, or null when it may not start now. */
    start(nth) {
      const others = all();
      const fresh = others.filter((c) => now() - c.at < SETTLE_MS).length;
      if (!mayStart({ nth, freeGB: freeGB(), running: others.length, fresh })) return null;
      made += 1;
      const file = `${process.pid}-${now()}-${made}.run`;
      fs.writeFileSync(path.join(folder, file), '');
      // Two jobs may ask at the same instant: whoever's file is past the machine's limit gives way.
      if (nth > BASE && all().map((c) => c.file).sort(byStart).indexOf(file) >= MACHINE_MAX) { remove(file); return null; }
      return () => remove(file);
    },
    /** True while the machine is so short that an extra check must end. */
    short: () => freeGB() < STOP_GB,
  };
  function remove(file) { try { fs.unlinkSync(path.join(folder, file)); } catch { /* gone already */ } }
}

/** The files by when their check started. */
function byStart(a, b) {
  const [pa, ta, na] = a.split(/[-.]/).map(Number);
  const [pb, tb, nb] = b.split(/[-.]/).map(Number);
  return ta - tb || pa - pb || na - nb;
}

module.exports = { openPool, mayStart, BASE, JOB_MAX, START_GB, STOP_GB, MACHINE_MAX };
