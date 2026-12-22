// One of the paused game's own checks, brought over with its rules: it claims what it claimed there. Run by
// Temp/check-life-core.cjs on the compiled app/lib/life/core/viewer/compare.ts.
const LIFE = require('node:path').resolve(process.env.LIFE_CORE_OUT || 'Temp/life-core-out');
// (Temp/check-life-core.cjs): when a viewer's own world still agrees with the server's (src/viewer/compare.ts, step 40).
const compare_1 = require(`${LIFE}/core/viewer/compare.js`);
const limits = { heartShare: 0.5, placePx: 256, offMs: 300000, stalestMs: 1800000 };
const at = { serverTick: 1000, pageTick: 1000, tickMs: 100, realMs: 0 };
const one = { id: 'a', x: 0, y: 0, life: 10 };
const mine = { ...one, max: 20, speed: 30 };
let failed = 0;
const expect = (name, got, wrong) => {
    if ((got !== null) !== wrong) {
        failed++;
        console.error(`FAILED: ${name}: ${got}`);
    }
};
expect('the same world agrees', (0, compare_1.disagreement)([one], [mine], at, limits), false);
expect('nobody at all agrees', (0, compare_1.disagreement)([], [], at, limits), false);
expect('someone missing', (0, compare_1.disagreement)([one], [], at, limits), true);
expect('someone extra', (0, compare_1.disagreement)([], [mine], at, limits), true);
expect('someone else entirely', (0, compare_1.disagreement)([one], [{ ...mine, id: 'b' }], at, limits), true);
expect('a small walk', (0, compare_1.disagreement)([one], [{ ...mine, x: 200 }], at, limits), false);
expect('further than it could walk', (0, compare_1.disagreement)([one], [{ ...mine, x: 300 }], at, limits), true);
expect('as far as its speed takes it in the gap', (0, compare_1.disagreement)([one], [{ ...mine, x: 300 + 200 }], { ...at, pageTick: 1100 }, limits), false);
expect('further than its speed takes it in the gap', (0, compare_1.disagreement)([one], [{ ...mine, x: 256 + 300 + 1 }], { ...at, pageTick: 1100 }, limits), true);
expect('the server ahead counts the same', (0, compare_1.disagreement)([one], [{ ...mine, x: 300 + 200 }], { ...at, serverTick: 1100 }, limits), false);
expect('a heart a little off', (0, compare_1.disagreement)([one], [{ ...mine, life: 19 }], at, limits), false);
expect('a heart emptied', (0, compare_1.disagreement)([{ ...one, life: 15 }], [{ ...mine, life: 1 }], at, limits), true);
expect('the two clocks close', (0, compare_1.disagreement)([one], [mine], { ...at, pageTick: 1000 + 600 }, limits), false);
expect('sped up', (0, compare_1.disagreement)([one], [mine], { ...at, pageTick: 1000 + 4000 }, limits), true);
expect('left behind (a hidden tab)', (0, compare_1.disagreement)([one], [mine], { ...at, serverTick: 1000 + 4000 }, limits), true);
expect('too long since loading', (0, compare_1.disagreement)([one], [mine], { ...at, realMs: 1800000 }, limits), true);
// (step 58: the server's world standing still, as with the desktop worker between rounds or the desktop off)
const still = { ...at, pageTick: 1000 + 36000, behindMs: 3600e3 + 5000, loadBehindMs: 5000, serverMoved: false };
expect('an hour of the server standing still, the page running on', (0, compare_1.disagreement)([one], [{ ...mine, x: 5000, life: 1 }], still, limits), false);
expect('nor someone the page lost meanwhile', (0, compare_1.disagreement)([one], [], still, limits), false);
expect('standing still past stalestMs: nothing newer to load', (0, compare_1.disagreement)([one], [mine], { ...still, realMs: 3600e3 }, limits), false);
expect('standing still, the page sped up', (0, compare_1.disagreement)([one], [mine], { ...still, pageTick: 1000 + 36000 + 4000 }, limits), true);
expect('loaded behind, then caught up: the clocks agree', (0, compare_1.disagreement)([one], [mine], { ...at, serverTick: 1000 + 600 + 36000, pageTick: 1000 + 600, behindMs: 0, loadBehindMs: 3600e3 }, limits), false);
expect('still, tampered with soon after loading', (0, compare_1.disagreement)([one], [{ ...mine, x: 100000 }], { ...at, pageTick: 1000 + 300, behindMs: 30000, serverMoved: false }, limits), true);
if (failed)
    process.exit(1);
console.log('viewer comparison: all fine');
