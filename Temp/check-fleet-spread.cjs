/*
 * How the fleet spreads checks over computers (scripts/fleet-spread.cjs, 2026-12-25). Nothing is sent.
 *   node Temp/check-fleet-spread.cjs
 * Every check goes exactly once; the longest first, to where it is done soonest; those that share something count one after another, those that run alone after the rest; one nobody timed counts as long; and the
 * runner's own plan is read as it prints it.
 */
const assert = require('node:assert/strict');
const path = require('node:path');
const { SIDE, UNKNOWN, readPlan, spread } = require(path.join(process.env.FLEET_SCRIPTS ?? path.join(__dirname, '..', 'scripts'), 'fleet-spread.cjs'));

const names = Array.from({ length: 300 }, (_, i) => `check-n${i}.cjs`);
const times = Object.fromEntries(names.map((name, i) => [name, 1 + ((i * 7919) % 97) * (i % 13 === 0 ? 4 : 1)]));
const bins = spread(names, 20, { times });
assert.deepEqual(bins.flatMap((bin) => bin.names).sort(), [...names].sort(), 'every check goes, and only once');
const [longest, sum] = [Math.max(...Object.values(times)), Object.values(times).reduce((a, b) => a + b, 0)];
const last = Math.max(...bins.map((bin) => bin.seconds));
assert.ok(last <= Math.max(longest, (sum / SIDE / 20) * 1.1), `the last computer is done after ${last} s; the longest check takes ${longest}, an even share is ${Math.round(sum / SIDE / 20)}`);

const four = names.slice(0, 4);
const same = Object.fromEntries(four.map((name) => [name, 100]));
assert.equal(Math.max(...spread(four, 2, { times: same, chainOf: new Map(four.map((name, i) => [name, i < 2 ? 'a' : 'b'])) }).map((bin) => bin.seconds)), 100, 'two that share a folder go to two computers');
assert.equal(spread(four, 1, { times: same, chainOf: new Map(four.map((name) => [name, 'a'])) })[0].seconds, 400, 'on one computer they go one after another');
assert.equal(spread(four, 1, { times: same, alone: new Set([four[0]]) })[0].seconds, Math.round(300 / SIDE) + 100, 'one that runs alone comes after the rest');
assert.equal(spread(['check-new.cjs'], 5, { times })[0].seconds, UNKNOWN, 'one nobody has timed counts as long');
assert.deepEqual(spread([], 5, { times }), [], 'nothing to send, no computer');

const { chainOf, alone } = readPlan('skip check-x.cjs   needs the keys\nalone, after the rest: check-a.cjs, check-b.cjs\n  2  check-c.cjs [out:o] -> check-d.cjs [out:o]\n  1  check-e.cjs\n');
assert.deepEqual([...alone], ['check-a.cjs', 'check-b.cjs']);
assert.deepEqual([chainOf.get('check-c.cjs'), chainOf.get('check-d.cjs'), chainOf.get('check-e.cjs'), chainOf.has('check-x.cjs')], ['check-c.cjs', 'check-c.cjs', 'check-e.cjs', false]);
console.log(`the spread: 300 checks once each, the last computer done after ${last} s where the longest check takes ${longest}`);
