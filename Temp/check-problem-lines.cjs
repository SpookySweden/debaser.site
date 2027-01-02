/*
 * The lines under a MEDIA search that say which sources did not answer (app/lib/web/problem-lines.ts), offline:
 *   npx tsc app/lib/web/problem-lines.ts --rootDir app/lib --outDir Temp/problem-lines-out --module commonjs --target es2022 --moduleResolution node --skipLibCheck
 *   node Temp/check-problem-lines.cjs
 */
const assert = require('node:assert/strict');
const { withProblems } = require('./problem-lines-out/web/problem-lines.js');

const line = (platform, problem) => ({ platform, label: platform.toUpperCase(), problem });
const once = withProblems([], [line('commons', 'COULD NOT READ')]);
assert.deepEqual(once, [line('commons', 'COULD NOT READ')]);
assert.deepEqual(withProblems(once, [line('commons', 'COULD NOT READ')]), once, 'the next page fails too: said once');
assert.equal(withProblems([], [line('commons', 'NO ANSWER'), line('commons', 'NO ANSWER')]).length, 1, 'twice in one answer: said once');
assert.equal(withProblems(once, [line('commons', 'NO ANSWER'), line('youtube', 'COULD NOT READ')]).length, 3, 'another trouble, or another source, is its own line');
assert.equal(once.length, 1, 'the lines given are not changed');
console.log('check-problem-lines: every source\'s trouble is said once');
