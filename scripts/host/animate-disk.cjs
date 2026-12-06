// Run every 5 minutes by the scheduled task "DebaserAnimateDisk" (through animate-disk-hidden.vbs, no window, priority 7).
// Writes the big drive's free space into public.animate_disk, one row, so ANIMATE's uploads can tell the drive has room
// (PIXEL push 5, SPEC-pixel-mode.md "The server plan", migration 20261206185736_animate_server.sql; Luke 2026-12-06 ~19:55Z,
// relayed by coordinator-1206: "A: OK all of it").
//
// - The reading is taken only while I:\DEBASER\files (the folder Supabase Storage keeps its files in) is there. If I: is
//   missing, nothing is written: the last reading goes stale, and animate_upload_allowed() refuses uploads after 30 minutes.
// - The row is written as the database's own user through `docker exec supabase-db psql`, the way backup.cjs reaches it.
//   The password is read at run time from G:\DEBASER-HOST\supabase\.env (what scripts/db.cjs reads) and handed to docker
//   only through the environment (`-e PGPASSWORD` with no value), never on a command line, in a file or in the log.
// - Log: G:\DEBASER-HOST\logs\animate-disk.log, one line a run (time, GB free, written or why not); past 256 KB the old
//   log becomes animate-disk.log.1.
// - The task runs only while Luke is signed in to SERVER; signed out, the reading goes stale and uploads turn off (safe).
// Exit: 0 written, 2 drive missing (nothing written), 1 failed.

const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const DRIVE = 'I:\\';
const MARKER = 'I:\\DEBASER\\files';
const SETTINGS = 'G:\\DEBASER-HOST\\supabase\\.env';
const DOCKER = 'C:\\Program Files\\Docker\\Docker\\resources\\bin\\docker.exe';
const LOG = 'G:\\DEBASER-HOST\\logs\\animate-disk.log';
const LOG_MAX = 256 * 1024;

/** The drive's free bytes (what this user may still write), or null when the storage folder is not there. */
function readFree(deps) {
  if (!deps.exists(MARKER)) return null;
  const s = deps.statfs(DRIVE);
  return BigInt(s.bavail) * BigInt(s.bsize);
}

/** The one statement: the single row, put in or replaced. The number is a BigInt we made, so it goes in as digits. */
function upsertSql(freeBytes) {
  if (typeof freeBytes !== 'bigint' || freeBytes < 0n) throw new Error('free bytes must be a non-negative BigInt');
  return 'insert into public.animate_disk (id, free_bytes, read_at) values (true, ' + freeBytes.toString() + ', now()) '
    + 'on conflict (id) do update set free_bytes = excluded.free_bytes, read_at = excluded.read_at';
}

function readPassword(deps) {
  const text = deps.readFile(SETTINGS);
  const m = /^POSTGRES_PASSWORD=(.*)$/m.exec(text);
  const pw = m && m[1].trim();
  if (!pw) throw new Error('no POSTGRES_PASSWORD in ' + SETTINGS);
  return pw;
}

/** psql inside the database container; the password only in the child's environment. */
function runPsql(sql, password) {
  const r = spawnSync(DOCKER, ['exec', '-e', 'PGPASSWORD', 'supabase-db', 'psql', '-h', 'localhost', '-U', 'postgres',
    '-d', 'postgres', '-v', 'ON_ERROR_STOP=1', '-At', '-c', sql], {
    encoding: 'utf8', windowsHide: true, timeout: 60000, env: { ...process.env, PGPASSWORD: password },
  });
  return { status: r.status, out: String(r.stdout || ''), err: String(r.stderr || (r.error ? r.error.message : '')) };
}

function scrub(text, secret) {
  let t = String(text);
  if (secret) t = t.split(secret).join('***').split(encodeURIComponent(secret)).join('***');
  return t.replace(/\s+/g, ' ').trim().slice(0, 300);
}

function writeLog(line, deps) {
  try {
    const st = deps.statLog(LOG);
    if (st && st.size > LOG_MAX) deps.rename(LOG, LOG + '.1');
  } catch { /* a log that can't turn over is not worth failing the reading */ }
  deps.append(LOG, new Date().toISOString() + ' ' + line + '\n');
}

function main(deps = realDeps()) {
  let free;
  try {
    free = readFree(deps);
  } catch (e) {
    writeLog('failed: could not read I: (' + scrub(e.message) + '); nothing written', deps);
    return 1;
  }
  if (free === null) {
    writeLog('I: missing (no ' + MARKER + '); nothing written, the reading goes stale', deps);
    return 2;
  }
  const gb = (Number(free) / 1e9).toFixed(1);
  let password;
  try {
    password = readPassword(deps);
  } catch (e) {
    writeLog('failed: ' + scrub(e.message) + '; ' + gb + ' GB free not written', deps);
    return 1;
  }
  const r = deps.psql(upsertSql(free), password);
  if (r.status !== 0) {
    writeLog('failed: psql exit ' + r.status + ' (' + scrub(r.err || r.out, password) + '); ' + gb + ' GB free not written', deps);
    return 1;
  }
  writeLog('written: ' + gb + ' GB free (' + free.toString() + ' bytes)', deps);
  return 0;
}

function realDeps() {
  return {
    exists: (p) => fs.existsSync(p),
    statfs: (p) => fs.statfsSync(p, { bigint: true }),
    readFile: (p) => fs.readFileSync(p, 'utf8'),
    psql: runPsql,
    statLog: (p) => (fs.existsSync(p) ? fs.statSync(p) : null),
    rename: (a, b) => fs.renameSync(a, b),
    append: (p, s) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.appendFileSync(p, s); },
  };
}

module.exports = { readFree, upsertSql, readPassword, runPsql, scrub, main, DRIVE, MARKER, SETTINGS, LOG };

if (require.main === module) process.exitCode = main();
