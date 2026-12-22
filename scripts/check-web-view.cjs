/*
 * MEDIA's views and their address (MEDIA redesign phase 1), offline; run by `npm run checks:web`:
 *   - the views are LIST, GRID, LARGE, COMPACT, EDITORIAL and DENSE; GRID stays the default
 *   - `view=` in an address: a known value is read, an unknown or empty one is ignored (never an error)
 *   - a search's address keeps its words and filters when `view=` is set or changed, and the view is written once
 *   - EDITORIAL draws its rows as LIST rows and DENSE as COMPACT-sized lines; the others are themselves
 */
const { spawnSync } = require('node:child_process');
const { join } = require('node:path');
const assert = require('node:assert/strict');

const ROOT = join(__dirname, '..');
const OUT = join(ROOT, 'Temp', 'out-web-view');
const tsc = spawnSync(process.execPath, [join(ROOT, 'node_modules/typescript/bin/tsc'), 'app/lib/web/media-view.ts', '--outDir', OUT, '--rootDir', 'app', '--module', 'commonjs', '--target', 'es2022', '--lib', 'es2022,dom', '--skipLibCheck', '--esModuleInterop', '--moduleResolution', 'node', '--jsx', 'preserve'], { cwd: ROOT, encoding: 'utf8' });
if (tsc.status !== 0) {
  console.error(tsc.stdout || tsc.stderr);
  process.exit(1);
}
const view = require(join(OUT, 'lib', 'web', 'media-view.js'));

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

// Updated on purpose 2026-12-16 (MEDIA redesign piece 1, Luke's answer): COMPACT went into DENSE, five views now.
// Updated on purpose 2026-12-19 (MEDIA redesign piece 5): SHELVES joins beside GRID, six views (scripts/check-media-shelves.cjs).
check('the six views, GRID the default', () => {
  assert.deepEqual(view.MEDIA_VIEWS.map((choice) => choice.value), ['list', 'grid', 'shelves', 'large', 'editorial', 'dense']);
  assert.equal(view.DEFAULT_VIEW, 'grid');
});
check('view= is read for every view', () => {
  for (const choice of view.MEDIA_VIEWS) assert.equal(view.viewFromParam(choice.value), choice.value);
});
check('an unknown, empty or missing view= is ignored', () => {
  for (const value of ['masonry', '', 'GRID', null, undefined]) assert.equal(view.viewFromParam(value), null);
});
check('an old view=compact opens DENSE', () => {
  assert.equal(view.viewFromParam('compact'), 'dense');
});
check('density= joins an address beside view=', () => {
  assert.equal(view.addressWithView('/media?q=a&view=list', 'rich', 'density'), '/media?q=a&view=list&density=rich');
});
check('view= joins a search address and keeps the search', () => {
  const address = view.addressWithView('/media?q=jazz&in=youtube&type=audio', 'dense');
  const params = new URL(`http://x${address}`).searchParams;
  assert.equal(params.get('view'), 'dense');
  assert.equal(params.get('q'), 'jazz');
  assert.equal(params.get('in'), 'youtube');
  assert.equal(params.get('type'), 'audio');
});
check('changing the view replaces it, once', () => {
  const address = view.addressWithView(view.addressWithView('/media?q=a', 'list'), 'editorial');
  assert.deepEqual(new URL(`http://x${address}`).searchParams.getAll('view'), ['editorial']);
});
check('a bare address gets just the view', () => {
  assert.equal(view.addressWithView('/media', 'large'), '/media?view=large');
});
check('EDITORIAL rows are LIST rows, DENSE rows the small ones, the rest themselves', () => {
  assert.equal(view.layoutView('editorial'), 'list');
  assert.equal(view.layoutView('dense'), 'compact');
  for (const same of ['list', 'grid', 'large']) assert.equal(view.layoutView(same), same);
});
check('EDITORIAL lays its list out in its own columns; the rest as before', () => {
  assert.equal(view.viewListClass('editorial'), 'media-editorial');
  assert.equal(view.viewListClass('grid'), 'media-grid');
  assert.equal(view.viewListClass('dense'), '');
});

console.log(failed === 0 ? 'ok: views and view= addresses' : `FAILED: ${failed}`);
process.exit(failed === 0 ? 0 : 1);
