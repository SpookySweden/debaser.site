/*
 * Which runs of the fleet are let go (scripts/fleet-forgotten.cjs, 2026-12-25). Nothing is sent; the waiters' notes go into a folder of its own.
 *   node Temp/check-fleet-forgotten.cjs
 * Only an older send of the same from the same worktree, never anybody else's; only a waiter that is gone; and the mark says neither the folder nor the machine.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { markOf, notes, replaced } = require(path.join(__dirname, '..', 'scripts', 'fleet-forgotten.cjs'));

const mine = { mark: markOf('/a/tree', 'here'), names: ['checks 1 of 2', 'checks 2 of 2'] };
const one = (over) => ({ branch: 'fleet/X-1', before: true, ...mine, ...over });
assert.deepEqual(replaced([one({})], mine), ['fleet/X-1'], 'an older send of the same is let go');
for (const [why, over] of [['of another worktree', { mark: markOf('/b/tree', 'here') }], ['of another machine', { mark: markOf('/a/tree', 'there') }], ['from before there were marks', { mark: '' }], ['of other steps', { names: ['checks 1 of 2'] }], ['in another order of steps', { names: [...mine.names].reverse() }], ['of a state this one is not built on', { before: false }]])
  assert.deepEqual(replaced([one(over)], mine), [], `one ${why} is left alone`);
assert.match(mine.mark, /^[0-9a-f]{12}$/);

const folder = fs.mkdtempSync(path.join(os.tmpdir(), 'fleet-forgotten-'));
let time = 1e12;
const book = notes(folder, { alive: (pid) => pid === 1, now: () => time });
assert.deepEqual(notes(path.join(folder, 'none')).forgotten(), [], 'no folder yet, nothing forgotten');
book.put('fleet/WAITS-1', 1);
book.put('fleet/GONE-1', 2);
book.put('fleet/DONE-1', 3);
book.take('fleet/DONE-1');
fs.writeFileSync(path.join(folder, 'half.json'), '{"branch":');
fs.writeFileSync(path.join(folder, 'main.json'), JSON.stringify({ branch: 'main', pid: 2, at: time }));
assert.deepEqual(book.forgotten(), ['fleet/GONE-1'], 'only the one whose waiter is gone, and never a branch that is no fleet run');
assert.deepEqual(book.forgotten(), [], 'and once');
book.put('fleet/OLD-1', 2);
time += 4 * 3600e3;
assert.deepEqual(book.forgotten(), [], 'four hours old: over long since');
fs.rmSync(folder, { recursive: true, force: true });
console.log('runs nobody waits for: only the same worktree\'s older sends of the same, and those whose waiter is gone');
