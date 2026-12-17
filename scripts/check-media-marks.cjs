/*
 * MEDIA's nine placeholder symbols (app/lib/ui/art/media-marks.ts), offline; run by `npm run checks`:
 *   - every grid is 24 wide and 18 high, `#` and `.` only, and no two are the same
 *   - the two paths cover the grid: ink where the blocks are, inside only where the blocks close a space in
 *   - every kind has its name and its art slot's file is looked for by the build (next.config.ts)
 */
const { spawnSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const assert = require('node:assert/strict');

const ROOT = join(__dirname, '..');
const OUT = join(ROOT, 'Temp', 'out-media-marks');
const tsc = spawnSync(process.execPath, [join(ROOT, 'node_modules/typescript/bin/tsc'), 'app/lib/ui/art/media-marks.ts', '--outDir', OUT, '--module', 'commonjs', '--target', 'es2022', '--skipLibCheck'], { cwd: ROOT, encoding: 'utf8' });
if (tsc.status !== 0) {
  console.error(tsc.stdout || tsc.stderr);
  process.exit(1);
}
const { MEDIA_MARKS, MEDIA_MARK_W, MEDIA_MARK_H, mediaMarkPaths } = require(join(OUT, 'media-marks.js'));

/** The cells a path covers, read back from its own commands. */
function cells(path) {
  const found = new Set();
  const runs = path.match(/M\d+ \d+h\d+v1h-\d+z/g) ?? [];
  assert.equal(runs.join(''), path, 'the path is runs and nothing else');
  for (const run of runs) {
    const [x, y, width, back] = run.match(/\d+/g).map(Number).filter((_, i) => i !== 3);
    assert.equal(width, back, 'a run closes where it began');
    for (let i = 0; i < width; i += 1) {
      assert.ok(!found.has(`${x + i},${y}`), 'no cell twice');
      found.add(`${x + i},${y}`);
    }
  }
  return found;
}

let failed = 0;
const check = (name, fn) => {
  try {
    fn();
    console.log(`  ok   ${name}`);
  } catch (error) {
    failed += 1;
    console.log(`  FAIL ${name}\n       ${String(error.message).split('\n')[0]}`);
  }
};

const ids = Object.keys(MEDIA_MARKS);
check('nine symbols, no two alike', () => {
  assert.equal(ids.length, 9);
  assert.equal(new Set(ids.map((id) => MEDIA_MARKS[id].join('\n'))).size, 9);
});
for (const id of ids) {
  check(`${id}: a ${MEDIA_MARK_W}x${MEDIA_MARK_H} grid, and paths that match it`, () => {
    const rows = MEDIA_MARKS[id];
    assert.equal(rows.length, MEDIA_MARK_H);
    for (const row of rows) assert.match(row, new RegExp(`^[#.]{${MEDIA_MARK_W}}$`));
    const { ink, inside } = mediaMarkPaths(id);
    const drawn = cells(ink);
    const blocks = rows.flatMap((row, y) => [...row].flatMap((c, x) => (c === '#' ? [`${x},${y}`] : [])));
    assert.deepEqual([...drawn].sort(), blocks.sort());
    for (const at of cells(inside)) {
      assert.ok(!drawn.has(at), 'inside is never over a block');
      const [x, y] = at.split(',').map(Number);
      assert.ok(x > 0 && y > 0 && x < MEDIA_MARK_W - 1 && y < MEDIA_MARK_H - 1, 'nothing at the edge is closed in');
    }
  });
}
check('a closed shape is backed and an open one is not', () => {
  for (const id of ['video', 'image', 'text', 'book', 'film', 'signin']) assert.notEqual(mediaMarkPaths(id).inside, '', id);
  for (const id of ['live', 'other']) assert.equal(mediaMarkPaths(id).inside, '', id);
});
check('the build looks for his drawing of each', () => {
  const config = readFileSync(join(ROOT, 'next.config.ts'), 'utf8');
  const line = config.split('\n').find((text) => text.includes('/assets/media-kinds/'));
  for (const id of ids) assert.ok(line.includes(`"${id}"`), id);
});
console.log(failed === 0 ? 'check-media-marks: all held' : `check-media-marks: ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
