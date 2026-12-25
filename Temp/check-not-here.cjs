/*
 * Checks started bare on SERVER go to GitHub (scripts/not-here.cjs, 2026-12-25). Nothing is sent.
 *   node Temp/check-not-here.cjs
 * They go only there, only when neither heavy-step nor the fleet started them, only when they take a minute or more; what must stay stays, and is named.
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const { decide, decideCommands } = require(path.join(__dirname, '..', 'scripts', 'not-here.cjs'));
const names = ['check-a.cjs', 'check-b.cjs', 'check-c.cjs'];
const ask = (over = {}) => decide({ onServer: true, names, seconds: { 'check-a.cjs': 50, 'check-b.cjs': 40, 'check-c.cjs': 300 }, home: { 'check-c.cjs': 'the live site' }, known: new Set(names), ...over });
assert.deepEqual([ask().go, ask().took, ask().left], [['check-a.cjs', 'check-b.cjs'], 90, ['check-c.cjs']], 'they go, but for the one that must stay, which is named');
for (const [why, over] of [['on any other machine', { onServer: false }], ['under heavy-step\'s turn', { env: { HEAVY_STEP_TURN: 'X:1' } }], ['on GitHub', { env: { FLEET: '1' } }], ['with --here', { argv: ['--here'] }], ['in a shell told so', { env: { NOT_HERE: 'off' } }], ['with --plan', { argv: ['--changed', '--plan'] }], ['under a minute', { names: ['check-a.cjs'] }], ['only what must stay', { names: ['check-c.cjs'] }], ['no checks at all', { names: [] }]])
  assert.deepEqual(ask(over).go, [], `${why}: they run where they are`);
const fresh = ask({ names: [...names, 'check-new.cjs'] });
assert.ok(fresh.go.length === 0 && /does not know check-new\.cjs/.test(fresh.why), 'one that git does not know could not go: it runs here, and it is said how it can');
assert.ok(ask({ names: ['check-x1.cjs', 'check-x2.cjs', 'check-x3.cjs'], known: null }).go.length === 3, 'three nobody has timed count as a minute');
const whole = (over = {}) => decideCommands({ onServer: true, ...over });
assert.equal(whole().go, true, 'verify, lint and typecheck started bare on SERVER go');
for (const over of [{ onServer: false }, { env: { HEAVY_STEP_TURN: 'X:1' } }, { env: { FLEET: '1' } }, { argv: ['--here'] }, { env: { NOT_HERE: 'off' } }]) assert.equal(whole(over).go, false, `they stay with ${JSON.stringify(over)}`);
const unsaid = whole({ unknown: ['app/lib/new.ts'] });
assert.ok(!unsaid.go && /does not know app\/lib\/new\.ts/.test(unsaid.why), 'a file git does not know would be missing there: it stays, and says so');
console.log('bare on SERVER, a minute or more: to GitHub; everything else stays where it is (20 cases)');
