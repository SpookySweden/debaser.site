/*
 * A test browser can be closed by the pid it was started as (scripts/browser.cjs). Started from Git Bash, Edge used to
 * start itself again under a new pid (the shell's __COMPAT_LAYER), so closing the first closed nothing. Node only.
 *   node Temp/check-browser-leak.cjs
 */
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');

process.env.__COMPAT_LAYER = 'DetectorsAppHealth';
require('../scripts/browser.cjs');
const got = execFileSync(process.execPath, ['-p', 'process.env.__COMPAT_LAYER'], { encoding: 'utf8' }).trim();
assert.equal(got, 'undefined', 'what a tool starts still gets __COMPAT_LAYER from the shell');
console.log('ok   what a tool starts no longer gets __COMPAT_LAYER from the shell');
console.log('1 passed, 0 failed');
