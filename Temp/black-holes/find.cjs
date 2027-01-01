// The live map's own meetings of two holes, universe by universe: when, how heavy each is, how well they feed, and which galaxies fall to them just before. node Temp/black-holes/find.cjs <from> <to> (8 of them: about a minute)
'use strict';
const { page } = require('./kit.cjs');
const [from, to] = process.argv.slice(2).map(Number);
for (let N = from; N < to; N += 1) {
  const p = page(true, N, 20);
  const { cycle } = p.state.cosmos;
  const { discAcross } = p.own.lib('cyclical/rim-look.ts');
  const { unions } = p.map.bodiesOf(cycle);
  const meals = p.map.mealsOf(cycle);
  for (const u of unions) {
    if (u.at < 0.3 || u.at > 0.74) continue;
    const side = (body) => {
      const { mass } = p.map.bodyAt(cycle, body, u.at, false, null, true);
      let [lately, soon] = [0, []];
      for (const k of body.holes) for (const t of meals.at[k]) {
        if (t > u.at - 0.045 && t <= u.at) lately += 1;
        // (Seconds before they begin to circle.)
        if (t > u.at - 10 / 600 && t < u.at + 4 / 600) soon.push(((t - u.at) * 600).toFixed(1));
      }
      return { mass, r: discAcross(mass), lately, soon, holes: body.holes.length };
    };
    const [a, b] = [side(u.a), side(u.b)].sort((x, y) => y.mass - x.mass);
    const say = (s) => `${s.mass.toFixed(0)} (r ${(s.r * 1000).toFixed(1)}, lately ${s.lately}, soon ${s.soon.slice(0, 8).join(' ')})`;
    console.log(`MEET ${N} ${(u.at * 60).toFixed(3)} great ${say(a)} small ${say(b)}`);
  }
}
