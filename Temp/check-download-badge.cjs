/*
 * R1204-14: the side panel's DOWNLOADS key shows a running download's figure (app/lib/downloads/download-badge.ts).
 * Nothing while nothing runs; one running: "42%", or "…" before the server knows; two or more: "2 · 42%", the slowest one's
 * figure, and one with no figure yet is the slowest ("2 · …"). Finished and refused lines never count.
 * Compiles the module on its own (the beside-panel check's way) and asks it.
 */
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { join } = require('node:path');

const OUT = join('Temp', 'download-badge-out');
execFileSync(
  process.execPath,
  [
    join('node_modules', 'typescript', 'bin', 'tsc'),
    'app/lib/downloads/download-badge.ts',
    '--outDir', OUT,
    '--module', 'commonjs', '--target', 'es2020', '--moduleResolution', 'node', '--jsx', 'react-jsx',
    '--skipLibCheck', '--strict', '--lib', 'es2020,dom,dom.iterable', '--rootDir', 'app',
  ],
  { stdio: 'inherit' },
);
const modulePath = process.env.DOWNLOAD_BADGE_MODULE ?? join(process.cwd(), OUT, 'lib', 'downloads', 'download-badge.js');
const { downloadBadge } = require(modulePath);

const line = (state, percent, n = 1) => ({ id: `l${n}`, title: 't', from: 'YOUTUBE', as: 'VIDEO', at: '2026-12-04T00:00:00Z', state, job: `j${n}`, percent, again: {} });
const cases = [
  ['no lines', [], null],
  ['only finished and refused lines', [line('sent', 100, 1), line('refused', undefined, 2)], null],
  ['one running at 42.7', [line('working', 42.7)], '42%'],
  ['one running before the server knows', [line('working', null)], '…'],
  ['one running with no figure kept', [line('working', undefined)], '…'],
  ['one running at 99.9 (never 100 before it ends)', [line('working', 99.9)], '99%'],
  ['two running, the slowest', [line('working', 80, 1), line('working', 42, 2)], '2 · 42%'],
  ['two running, one with no figure yet', [line('working', 80, 1), line('working', null, 2)], '2 · …'],
  ['three running among a finished one', [line('working', 10, 1), line('sent', 100, 2), line('working', 55, 3), line('working', 30, 4)], '3 · 10%'],
  ['a figure out of range is held to 0-100', [line('working', -5)], '0%'],
];
let passed = 0;
for (const [what, lines, expected] of cases) {
  assert.equal(downloadBadge(lines), expected, what);
  passed += 1;
}
console.log(`download badge: ${passed} cases passed`);
