/**
 * `npm run db:sweep:review` (scripts/sweep-throwaways.cjs): lists, and can do nothing else. Runs nothing against any
 * database - the call to the runner is caught before it leaves and written down instead.
 *   node Temp/check-db-sweep.cjs
 *
 * Why: the review file holds two questions, and the database on SERVER takes one at a time, so the review failed with
 * "cannot insert multiple commands into a prepared statement" (2026-11-29).
 */
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { mkdtempSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');

const root = path.join(__dirname, '..');
const { isRead } = require(path.join(root, 'scripts', 'db.cjs'));

const dir = mkdtempSync(path.join(tmpdir(), 'sweep-check-'));
const log = path.join(dir, 'calls.jsonl');
const stub = path.join(dir, 'stub.cjs');

writeFileSync(
  stub,
  `const child = require('node:child_process');
const { appendFileSync, readFileSync } = require('node:fs');
child.execFileSync = (file, args) => {
  const at = args.indexOf('--file');
  appendFileSync(${JSON.stringify(log)}, JSON.stringify({ args, sql: at === -1 ? null : readFileSync(args[at + 1], 'utf8') }) + '\\n');
  return '';
};
`,
);

try {
  const run = spawnSync(process.execPath, ['-r', stub, path.join(root, 'scripts', 'sweep-throwaways.cjs'), '--review'], { encoding: 'utf8', cwd: root });
  assert.equal(run.status, 0, run.stderr);

  const calls = readFileSync(log, 'utf8').trim().split('\n').map((line) => JSON.parse(line));
  const plain = (sql) => sql.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/--[^\n]*/g, ' ').replace(/'(?:[^']|'')*'/g, "''");

  for (const call of calls) {
    const statements = plain(call.sql).split(';').filter((piece) => piece.trim() !== '');
    assert.equal(statements.length, 1, `one statement to a run, got ${statements.length}`);
    assert.ok(!call.args.includes('--write'), 'the review asked for a write');
    assert.ok(!call.args.includes('--destructive'), 'the review asked to destroy');
    assert.ok(call.args.includes('--read-only'), 'the review does not hold the runner to reading');
    assert.ok(isRead(call.sql), 'not a read');
    assert.doesNotMatch(plain(call.sql), /\b(delete|update|insert|drop|truncate|alter|create)\b/i);
  }
  console.log('  ok    every run of the review is one read');

  assert.equal(calls.length, 2, 'both questions are asked');
  assert.match(calls[0].sql, /where_it_shows/);
  assert.match(calls[1].sql, /accounts_left_after_a_sweep/);
  console.log('  ok    the list first, then what would be left');
  console.log('db sweep checks passed');
} finally {
  rmSync(dir, { recursive: true, force: true });
}
