'use strict';
/*
 * KEEP THE OLD PIECES (TOOLING-1218, 2026-12-19; coordinator-1218's card after the live site answered 404 for 6 files that only the
 * previous build had). A tab opened before a switch loads its later pieces (/_next/static/...) from the NEW site, which has not got them.
 * self-update.cjs calls carryStatic() after the build succeeded and before the switch: every file the copy now serving has under
 * .next/static and the new copy lacks is copied into the new copy's .next/static. File names carry a hash, so nothing clashes, and a
 * clash is never overwritten (COPYFILE_EXCL).
 *
 *   - each file keeps its ORIGINAL modified time (utimes), so the 48 hours count from the file's own build, not from each carry
 *     (a copy's own time is "now": without this a piece carried from build to build would look fresh for ever);
 *   - a file whose modified time is older than 48 hours is not carried (it falls out of the chain);
 *   - at most `maxBytes` (400 MB) in all, newest first; the rest is named as left;
 *   - each file is its own try: a failed copy is logged and skipped; the whole call never throws;
 *   - it writes only under `to` (the new copy's .next/static), reads `from`, and deletes nothing anywhere.
 * The log line says how many files and MB were carried, so a silent failure shows.
 * Not covered, known: server actions and _next/data from an older build, and APIs whose shape changed (the other half of the switch).
 */
const { constants, copyFileSync, existsSync, mkdirSync, readdirSync, statSync, utimesSync } = require('node:fs');
const { dirname, join, relative } = require('node:path');

const HOUR = 3600 * 1000;
const MAX_AGE_MS = 48 * HOUR;
const MAX_BYTES = 400 * 1024 * 1024;

/** Every file under `dir` as { path, size, mtimeMs, atimeMs }; unreadable entries are skipped. */
function listFiles(dir) {
  const out = [];
  const walk = (d) => {
    let entries;
    try { entries = readdirSync(d, { withFileTypes: true }); } catch { return; }
    for (const entry of entries) {
      const full = join(d, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) {
        try { const s = statSync(full); out.push({ path: full, size: s.size, mtimeMs: s.mtimeMs, atimeMs: s.atimeMs }); } catch { /* gone */ }
      }
    }
  };
  walk(dir);
  return out;
}

/**
 * `{ carried, bytes, tooOld, left, failed, present }`; never throws. `from` and `to` are the two .next/static folders.
 */
function carryStatic({ from, to, now = Date.now(), maxAgeMs = MAX_AGE_MS, maxBytes = MAX_BYTES, log = () => {} } = {}) {
  const result = { carried: 0, bytes: 0, tooOld: 0, left: 0, failed: 0, present: 0 };
  try {
    if (!from || !to) { log('carry-static: skipped (no folders given)'); return result; }
    if (!existsSync(from)) { log(`carry-static: nothing carried, ${from} does not exist`); return result; }
    const candidates = [];
    for (const file of listFiles(from)) {
      const rel = relative(from, file.path);
      if (existsSync(join(to, rel))) { result.present += 1; continue; }
      if (now - file.mtimeMs > maxAgeMs) { result.tooOld += 1; continue; }
      candidates.push({ ...file, rel });
    }
    candidates.sort((a, b) => b.mtimeMs - a.mtimeMs); // newest first, so the cap leaves the oldest
    for (const file of candidates) {
      if (result.bytes + file.size > maxBytes) { result.left += 1; continue; }
      const target = join(to, file.rel);
      try {
        mkdirSync(dirname(target), { recursive: true });
        copyFileSync(file.path, target, constants.COPYFILE_EXCL);
        try { utimesSync(target, new Date(file.atimeMs), new Date(file.mtimeMs)); } catch (error) { log(`carry-static: kept the copy of ${file.rel} but could not restore its time (${error.code ?? error.message})`); }
        result.carried += 1;
        result.bytes += file.size;
      } catch (error) {
        if (error && error.code === 'EEXIST' && existsSync(target)) { result.present += 1; continue; } // it appeared meanwhile: never overwritten
        result.failed += 1;
        log(`carry-static: ${file.rel} not carried (${error && (error.code ?? error.message)})`);
      }
    }
    log(`carry-static: carried ${result.carried} file(s), ${(result.bytes / 1048576).toFixed(1)} MB, from ${from} to ${to}; ${result.present} already there, ${result.tooOld} over ${Math.round(maxAgeMs / HOUR)} h old${result.left ? `, ${result.left} left for the ${Math.round(maxBytes / 1048576)} MB limit` : ''}${result.failed ? `, ${result.failed} FAILED` : ''}`);
  } catch (error) {
    try { log(`carry-static: stopped (${error && (error.message ?? error)}); the switch goes on`); } catch { /* the log itself failed */ }
  }
  return result;
}

module.exports = { carryStatic, listFiles, MAX_AGE_MS, MAX_BYTES };
