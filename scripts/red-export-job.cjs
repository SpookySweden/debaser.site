// Red proof for scripts/check-export-job.cjs (SPEC-download-my-things.md push 2): each plant, in a copy of the compiled
// modules, takes out one guard, and the check must fail on it.
//   (compile as the check's header says, then)   node scripts/red-export-job.cjs
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const WT = path.join(__dirname, '..');
const SRC = path.join(WT, 'Temp/out-export-job');
const RED = path.join(WT, 'Temp/out-export-job-red');
const plants = [
  ['A: the gather without the owner filter', 'lib/export/contents.js', [['(query) => query.eq(owner, me)', '(query) => query'], ['withoutOwner(part, ownRows(part, rows, me))', 'withoutOwner(part, rows)']]],
  ['A: a file in someone else\'s folder fetched', 'lib/export/export-files.js', [["if (path.split('/')[0] !== ownFolder(member))", 'if (false)']]],
  ['B: a query string let through', 'lib/export/export-files.js', [["url.search !== '' || ", '']]],
  ['B: the plain-path test dropped (an encoded .. let through)', 'lib/export/export-files.js', [['!PLAIN_PATH.test(path)', 'false']]],
  ['C: writeZip without its name guard', 'lib/playlists/zip-file.js', [['for (const entry of entries)\n        checkZipName(entry.name, seen);', '']]],
  ['D: the day counted at the finish, not the last byte (add 1)', 'lib/export/export-job.js', [['if (full)\n                delivered.set(userId, now());', 'delivered.set(userId, now());']]],
  ['D: no hourly limit', 'lib/export/export-job.js', [['>= exports.EXPORT_BUILDS_PER_HOUR', '>= 99']]],
  ['E: only under 10 GB now, not once a full zip is built (add 3)', 'lib/export/export-job.js', [['free < minFree || free - zipMax < minFree', 'free < minFree']]],
  ['E: free space not checked while building', 'lib/export/export-job.js', [['if (freeBytes(dir) - Math.max(0, zipMax - zip.written()) < minFree)\n                    throw new ShortOfRoom();', '']]],
  ['E: mid-build, only under 10 GB now (not once the zip is built)', 'lib/export/export-job.js', [['freeBytes(dir) - Math.max(0, zipMax - zip.written()) < minFree', 'freeBytes(dir) < minFree']]],
  ['F: the desk sweeping a ready file it still holds', 'lib/export/export-job.js', [['sweepExportFolder(dir, at, keepMs, (id) => jobs.has(id));', 'sweepExportFolder(dir, at, keepMs, () => false);']]],
  ['E: the cap not counting the export folder', 'lib/export/export-job.js', [['let held = flatBytes(dir);', 'let held = 0;']]],
  ['F: the start-up sweep removing nothing', 'lib/export/export-job.js', [['if (now - (0, node_fs_1.statSync)(file).mtimeMs > keepMs)', 'if (false)']]],
  ['G: the token kept on the job', 'lib/export/export-job.js', [['jobs.set(id, job);', 'jobs.set(id, Object.assign(job, { token }));']]],
  ['H: the transfer deadline doing nothing', 'lib/export/export-job.js', [["end(false);\n                stream?.error(new Error('transfer deadline'));", '']]],
  ['H: no orphan stop', 'lib/export/export-job.js', [['if (now() - job.seenAt > orphanMs && ', 'if (false && ']]],
  ['F: register() awaiting the sweep (the site waits)', 'ROOT:instrumentation.ts', [['export function register(): void {', 'export async function register(): Promise<void> {'], ['void import(', 'await import(']]],
  ['F: register() without its catch', 'ROOT:instrumentation.ts', [[".catch(() => console.error('[export] start-up sweep skipped: it could not run'));", ';']]],
  ['F: register() without its Node-only gate', 'ROOT:instrumentation.ts', [["if (process.env.NEXT_RUNTIME !== 'nodejs') return;", '']]],
  ['I: the claim cookie on every path', 'lib/export/export-route.js', [['Path=/api/account/export', 'Path=/']]],
  ['I: the zip answer without its no-store headers', 'lib/export/export-route.js', [["'Set-Cookie': claimCookie(ticket, '', 0),\n            ...NEVER_KEPT,", "'Set-Cookie': claimCookie(ticket, '', 0),"]]],
  ['I: a start body without its length read whole', 'lib/export/export-route.js', [['if (size > max) {', 'if (false) {']]],
  ['J: every piece held in memory', 'lib/export/zip-stream.js', [['crc = (0, node_zlib_1.crc32)(chunk, crc);', 'crc = (0, node_zlib_1.crc32)(chunk, crc); (globalThis.__held ??= []).push(Buffer.from(chunk));']]],
];
let red = 0;
for (const [what, tail, swaps] of plants) {
  fs.rmSync(RED, { recursive: true, force: true });
  fs.cpSync(SRC, RED, { recursive: true });
  // `ROOT:` plants a copy of a source file at the repo's root (instrumentation.ts), handed to the check by its env name.
  const fromRoot = tail.startsWith('ROOT:');
  const target = fromRoot ? path.join(RED, path.basename(tail.slice(5))) : path.join(RED, tail);
  let text = fs.readFileSync(fromRoot ? path.join(WT, tail.slice(5)) : target, 'utf8');
  let missing = null;
  for (const [from, to] of swaps) {
    // Compiled output keeps its own line breaks and indents: match across them.
    const pattern = new RegExp(from.split('\n').map((line) => line.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s*'));
    if (!pattern.test(text)) {
      missing = from;
      break;
    }
    text = text.replace(pattern, to);
  }
  if (missing !== null) {
    console.log(`PLANT NOT FOUND: ${what} (${missing.slice(0, 80)})`);
    process.exitCode = 1;
    continue;
  }
  fs.writeFileSync(target, text);
  const run = spawnSync(process.execPath, [path.join(WT, 'scripts/check-export-job.cjs')], { env: { ...process.env, EXPORT_JOB_OUT: RED, ...(fromRoot ? { EXPORT_INSTRUMENTATION: target } : {}) }, encoding: 'utf8', timeout: 300_000 });
  const failed = run.status !== 0;
  if (failed) red += 1;
  const why = ((run.stdout || '').match(/FAIL [^\n]*/) || [''])[0].slice(0, 150);
  console.log(`${failed ? 'RED  ' : 'GREEN'} ${what} | ${why}`);
}
fs.rmSync(RED, { recursive: true, force: true });
console.log(`red ${red}/${plants.length}`);
if (red !== plants.length) process.exitCode = 1;
