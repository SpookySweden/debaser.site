// One of the paused game's own checks, brought over with its rules: it claims what it claimed there. Run by
// Temp/check-life-core.cjs on the compiled app/lib/life/core/sim/inkMath.ts.
const LIFE = require('node:path').resolve(process.env.LIFE_CORE_OUT || 'Temp/life-core-out');
// Checks Ink's sums and its ledger (src/sim/inkMath.ts, with the real ink.json): double entry, nothing paid twice,
// nothing below zero but the mint, starter Ink pays any hue only after the hue's own pot, no hue pays for another, a
// price that can't be paid charges nothing, and whole units always add up.
// Run with:  npm run checks -- --names check-life-core.cjs
const node_fs_1 = require("node:fs");
const inkMath_1 = require(`${LIFE}/core/sim/inkMath.js`);
const data = JSON.parse((0, node_fs_1.readFileSync)('app/lib/life/data/ink.json', 'utf8'));
const problems = [];
const expect = (ok, msg) => ok || problems.push(msg);
const HUES = Object.keys(data.text.names);
const DENOMS = [...HUES, inkMath_1.STARTER];
function balanced(l, what) {
    for (const d of DENOMS) {
        const sum = Object.values(l.balances).reduce((a, b) => a + (b[d] ?? 0), 0);
        expect(Math.abs(sum) < 1e-9, `${what}: ${d} sums to ${sum}, not 0`);
    }
    for (const [a, b] of Object.entries(l.balances))
        if (a !== inkMath_1.MINT)
            for (const d of DENOMS)
                expect((b[d] ?? 0) >= 0, `${what}: ${a} is below zero in ${d}`);
}
expect(HUES.length === 7, 'ink.json names seven hues');
expect(data.start.starter === 21, 'the grant is 21 starter Ink');
// The grant: once.
const l = new inkMath_1.InkLedger();
const u = (0, inkMath_1.accountOf)('a');
expect(l.transfer('start:a:starter', inkMath_1.MINT, u, inkMath_1.STARTER, 21), 'the grant is paid');
expect(!l.transfer('start:a:starter', inkMath_1.MINT, u, inkMath_1.STARTER, 21), 'the grant is not paid twice');
expect(l.balance(u, inkMath_1.STARTER) === 21, 'the user holds 21 starter');
expect(!l.transfer('x', u, inkMath_1.SPENT, inkMath_1.STARTER, 22), 'an account can not go below zero');
expect(!l.transfer('y', inkMath_1.MINT, u, 'red', 0), 'nothing moves for nothing');
// Paying: own pot first, then starter; nothing charged when it can't be paid; the key says which hue it paid for.
l.transfer('mint:f:a:green', inkMath_1.MINT, u, 'green', 2, 'f');
expect(l.pay('a', 'r1', { green: 3 }) === null, 'a price of 3 green with 2 green and starter is paid');
expect(l.balance(u, 'green') === 0 && l.balance(u, inkMath_1.STARTER) === 20, 'it took the green pot, then 1 starter');
expect(l.has('spend:a:r1:green') && l.has('starter:a:r1:green'), 'the entries are keyed spend: and starter:');
const before = JSON.stringify(l.balances);
const lacks = l.pay('a', 'r2', { red: 15, blue: 15 });
expect(lacks?.lacks === 'blue', `a price it can't cover names the hue it lacks (${JSON.stringify(lacks)})`);
expect(JSON.stringify(l.balances) === before && !l.has('starter:a:r2:red'), 'a price it can not cover charges nothing at all');
balanced(l, 'after paying');
// No hue pays for another once the starter is gone.
const m = new inkMath_1.InkLedger();
const v = (0, inkMath_1.accountOf)('b');
m.transfer('dev:b:r:red', inkMath_1.MINT, v, 'red', 100);
expect(m.pay('b', 'r3', { green: 1 })?.lacks === 'green', 'red can not pay for green (seven pots, no swapping)');
balanced(m, 'no swapping');
// Loading gives the same balances, and keys still can't be used twice.
const copy = new inkMath_1.InkLedger();
copy.load(JSON.parse(JSON.stringify(l.entries)));
expect(JSON.stringify(Object.entries(copy.balances).sort()) === JSON.stringify(Object.entries(l.balances).sort()), 'a ledger read back has the same balances');
expect(!copy.transfer('start:a:starter', inkMath_1.MINT, u, inkMath_1.STARTER, 21), 'a ledger read back still knows its keys');
// Whole units add up, for every total and a spread of shares, and the biggest share gets the most.
for (let total = 0; total <= 60; total++)
    for (const shares of [{ green: 1 }, { green: 0.7, red: 0.3 }, { red: 1, blue: 1, violet: 1 }, { red: 3, orange: 2, yellow: 2, green: 1, blue: 1, indigo: 1, violet: 1 }]) {
        const s = (0, inkMath_1.splitWhole)(total, shares, HUES);
        const sum = Object.values(s).reduce((a, b) => a + b, 0);
        expect(sum === total, `splitWhole(${total}, ${JSON.stringify(shares)}) adds up to ${sum}`);
        expect(Object.keys(s).every((h) => shares[h] > 0), 'nothing goes to a hue with no share');
    }
expect(Object.keys((0, inkMath_1.splitWhole)(4, {}, HUES)).length === 0, 'no shares, nothing split');
// The amount: score x satiation, halves up; each repeat halves.
expect((0, inkMath_1.mintedBy)(4, (0, inkMath_1.satiationOf)(0)) === 4 && (0, inkMath_1.mintedBy)(4, (0, inkMath_1.satiationOf)(1)) === 2 && (0, inkMath_1.mintedBy)(4, (0, inkMath_1.satiationOf)(2)) === 1 && (0, inkMath_1.mintedBy)(4, (0, inkMath_1.satiationOf)(3)) === 1 && (0, inkMath_1.mintedBy)(4, (0, inkMath_1.satiationOf)(4)) === 0, 'score 4 pays 4, 2, 1, 1 (a half rounds up), 0');
expect((0, inkMath_1.mintedBy)(2.5, 1) === 3 && (0, inkMath_1.mintedBy)(0.49, 1) === 0, 'rounded to the nearest whole unit, halves up');
expect((0, inkMath_1.seenFactor)(0, 0.25, 1.75) === 0 && (0, inkMath_1.seenFactor)(1, 0.25, 1.75) === 1 && (0, inkMath_1.seenFactor)(20, 0.25, 1.75) === 1.75, 'nobody saw it: nothing; more witnesses count more, up to a limit');
expect((0, inkMath_1.noveltyOf)(0, 0.02, 0.25) === 1 && (0, inkMath_1.noveltyOf)(1000, 0.02, 0.25) === 0.25, 'novelty runs from 1 down to its floor');
expect((0, inkMath_1.faded)(8, 1000, 1000) === 4 && (0, inkMath_1.faded)(8, 0, 1000) === 8, 'a count fades by half every half-life');
// Repeats: within the window only, per user and per pair of users, the larger counting.
expect((0, inkMath_1.repeatsSince)(100, [10, 50, 150, 160], []) === 2, 'only repeats within the window count');
expect((0, inkMath_1.repeatsSince)(100, undefined, []) === 0, 'never paid: no repeats');
expect((0, inkMath_1.repeatsSince)(100, [150], [[120, 130, 140], undefined]) === 3, 'paid together with another user more often than alone: the pair counts');
expect((0, inkMath_1.repeatsSince)(100, [150, 151], [[140]]) === 2, 'paid alone more often than together: its own count');
// Readings: the first that fits, by the values; every list in the data ends with one for anyone.
const readings = data.readings['gave-food'];
expect((0, inkMath_1.readingFor)(readings, { LOYALTY: 80, LIFE: 90 }) === readings[0], 'a loyal witness reads food given by the first reading');
expect((0, inkMath_1.readingFor)(readings, { LOYALTY: 0, LIFE: 90 }) === readings[1], 'one who values life, by the second');
expect((0, inkMath_1.readingFor)(readings, {}) === readings[2], 'anyone else, by the last');
expect((0, inkMath_1.readingFor)(data.readings['refused-food'], { SHARING: -60 }) === data.readings['refused-food'][0], 'a number below 0 means at or below it');
for (const [k, list] of Object.entries(data.readings)) {
    expect(!list[list.length - 1].if, `${k}: its last reading is for anyone`);
    for (const r of list)
        for (const h of Object.keys(r.hues))
            expect(HUES.includes(h), `${k}: ${h} is not one of the seven hues`);
}
for (const k of Object.keys(data.score.notable))
    expect(k in data.readings, `${k} has a reading of its own`);
// A third repeat never pays more than half the first, however many came to see it: the witness factor stays under 2.
expect(data.score.seen.most < 2, 'the witness factor stays under 2');
if (problems.length) {
    console.error(`INK: ${problems.length} problems:\n  ${problems.join('\n  ')}`);
    process.exit(1);
}
console.log('INK: the ledger, paying and the sums all fine.');
