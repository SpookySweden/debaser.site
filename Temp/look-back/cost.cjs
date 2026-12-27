/*
 * LOOK BACK, what a picture takes: three skies in one process by turns (off, on, and main's own code out of git), at a world, 600 x 323, the same minute, the clock going on at CYCLE 10. The order changes with every picture.
 *   node Temp/look-back/cost.cjs <main's commit> <minute> [pictures]      off against main says how much of a difference is chance
 */
const K = require('./kit.cjs'), [, , main, minute, many] = process.argv, n = Number(many ?? 700);
const now = performance.now.bind(performance), turn = [...Array(5).fill('up'), ...Array(32).fill('left')];
const sides = [['main', main, null], ['off', undefined, false], ['on', undefined, true]].map(([name, root, on]) => ({ name, me: K.stand(on, { turn, plain: true, ...(root === undefined ? {} : { root }) }), took: [], first: 0 }));
const pic = (me) => { me.now += 1000 / 60; me.engine.step(me.state, me.v, me.env); const t = now(); me.engine.render(me.state, me.v, me.px, me.palette, me.env); return now() - t; };
for (const s of sides) { s.me.engine = s.me.L('cyclical/survey.ts').surveyEngine; s.me.minute(Number(minute)); for (let k = 0; k < 60; k += 1) pic(s.me); }
const ORDER = [[0, 1, 2], [2, 1, 0], [1, 2, 0], [0, 2, 1], [2, 0, 1], [1, 0, 2]];
for (let k = 0; k < n; k += 1) for (const q of ORDER[k % 6]) sides[q].took.push(pic(sides[q].me));
const at = (list, p) => [...list].sort((a, b) => a - b)[Math.floor(p * (list.length - 1))], ms = (v) => v.toFixed(2);
for (const s of sides) console.log(`cost ${minute} ${s.name.padEnd(4)} middle ${ms(at(s.took, 0.5))} ms, one in twenty over ${ms(at(s.took, 0.95))}, mean ${ms(s.took.reduce((a, b) => a + b) / n)}, far galaxies ${s.me.specks ?? '-'}`);
const gap = (a, b) => at(sides[a].took.map((v, k) => v - sides[b].took[k]), 0.5);
console.log(`cost ${minute} picture by picture: on - off ${ms(gap(2, 1))} ms, off - main ${ms(gap(1, 0))} ms, on - main ${ms(gap(2, 0))} ms`);
// The work itself: the list made anew (1,200 times a cycle: every half second at CYCLE 10), and all of it the first time.
const L = sides[2].me.L, [N, LB, S] = ['cyclical/nightmap.ts', 'cyclical/looking-back.ts', 'cyclical/sim.ts'].map(L), st = sides[2].me.state, anew = [];
for (let k = 0; k < 200; k += 1) { const f = Number(minute) / 60 + k / 1200, t = now(); N.withBehind([], st.cosmos.cycle, st.galaxy.portrait.field.seed, f, () => (a, b, c) => S.lifeInk(st.cosmos, a, b, c), sides[2].me.palette, 0); anew.push(now() - t); }
const t0 = now(); LB.behindOf(st.cosmos.cycle, 999); console.log(`cost ${minute} the list anew ${ms(at(anew, 0.5))} ms (one in twenty over ${ms(at(anew, 0.95))}); a new galaxy's sky dealt ${ms(now() - t0)} ms`);
