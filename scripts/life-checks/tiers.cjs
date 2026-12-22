// One of the paused game's own checks, brought over with its rules: it claims what it claimed there. Run by
// Temp/check-life-core.cjs on the compiled app/lib/life/core/sim/tierMath.ts.
const LIFE = require('node:path').resolve(process.env.LIFE_CORE_OUT || 'Temp/life-core-out');
// Checks the sums of simulation tiers (src/sim/tierMath.ts, with the real tiers.json): the square round a watched point,
// who's in which tier, and that a long catch-up can't overshoot or break its death and birth clamps.
// Run with:  npm run checks -- --names check-life-core.cjs
const node_fs_1 = require("node:fs");
const tierMath_1 = require(`${LIFE}/core/sim/tierMath.js`);
const data = JSON.parse((0, node_fs_1.readFileSync)('app/lib/life/data/tiers.json', 'utf8'));
const problems = [];
const expect = (ok, msg) => ok || problems.push(msg);
expect(data.squareChunks === 3, 'the watched square is 3x3 chunks (decided: SYNTHESIS section 8)');
expect(data.demoteAfterMs >= 30000 && data.demoteAfterMs <= 300000, 'demotion waits 30-300 seconds');
expect((0, tierMath_1.chunksApart)({ x: 0, y: 0 }, { x: 511, y: 511 }) === 0, 'the same chunk');
expect((0, tierMath_1.chunksApart)({ x: -1, y: 0 }, { x: 0, y: 0 }) === 1, 'negative places have their own chunks');
expect((0, tierMath_1.inSquare)({ x: 1100, y: 100 }, [{ x: 1024, y: 112 }], 3), 'inside the square');
expect((0, tierMath_1.inSquare)({ x: 1535, y: 600 }, [{ x: 1024, y: 112 }], 3), 'in a neighbouring chunk');
expect(!(0, tierMath_1.inSquare)({ x: 2048, y: 100 }, [{ x: 1024, y: 112 }], 3), 'two chunks off is outside it');
expect(!(0, tierMath_1.inSquare)({ x: 0, y: 0 }, [], 3), 'no watched points: nothing is inside');
const tier = (watchedNow, near, sinceWatched) => (0, tierMath_1.tierFor)({ watchedNow, near, sinceWatched, demoteAfterMs: data.demoteAfterMs, nearbyForMs: data.nearbyForMs });
expect(tier(true, false, null) === 0, 'watched = T0');
expect(tier(false, false, data.demoteAfterMs) === 0, 'just left: still T0 (the demotion waits)');
expect(tier(false, false, data.demoteAfterMs + 1) === 1, 'then T1');
expect(tier(false, true, null) === 1, 'near a watched point = T1');
expect(tier(false, false, data.nearbyForMs + 1) === 2, 'long unwatched = T2');
expect(tier(false, false, null) === 2, 'never watched = T2');
for (const people of [0, 1, 2, 5, 20, 120, 2000])
    for (const room of [0, 1, 8, 30, 500])
        for (const days of [0, 1, 31, 200, 3650, 36500]) {
            const c = (0, tierMath_1.closedForm)(people, room, days, data.catchUp);
            const what = `${people} people, room ${room}, ${days} days`;
            expect(Number.isFinite(c.target) && c.target >= 0, `${what}: a real target`);
            if (people > 0 && room > 0)
                expect(c.target <= Math.max(people, room) + 1e-9 && c.target >= Math.min(people, room) - 1e-9, `${what}: the curve overshot (${c.target})`);
            expect(Number.isInteger(c.deaths) && Number.isInteger(c.births), `${what}: whole people`);
            expect(c.deaths === 0 || c.births === 0, `${what}: not both`);
            expect(c.deaths <= people * data.catchUp.deathMost + 1e-9, `${what}: ${c.deaths} deaths break the clamp`);
            expect(c.deaths <= people * data.catchUp.deathPerDay * days + 1e-9, `${what}: ${c.deaths} deaths break the daily clamp`);
            expect(c.births <= (people * data.catchUp.birthPerYear * days) / 365 + 1e-9, `${what}: ${c.births} births break the clamp`);
            expect(people - c.deaths + c.births >= 0, `${what}: fewer than nobody`);
        }
expect((0, tierMath_1.logistic)(0, 10, 0.02, 100) === 0, 'nobody stays nobody');
expect(Math.abs((0, tierMath_1.logistic)(5, 10, 0.02, 1e6) - 10) < 1e-6, 'in the end it reaches the room');
if (problems.length) {
    console.error(problems.slice(0, 20).join('\n'));
    console.error(`check-tiers: ${problems.length} problems`);
    process.exit(1);
}
console.log('check-tiers: the watched square, the tiers and the closed form with its clamps all hold');
