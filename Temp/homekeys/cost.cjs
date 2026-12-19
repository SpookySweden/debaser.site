// What HOME's LIFE and ENTROPY keys add to a picture at Luke's grid (600 x 323), in ms: the same moments drawn with each, taken
// in turn so a slow spell falls on all three alike; the clock moving as it does live (CYCLE 10), so nothing is kept between
// pictures. And what the first press costs (HOME's worlds worked out once). It holds the machine about a minute.
//   heavy-step HOMEKEYS --alone --worker-only -- node Temp/homekeys/cost.cjs
const { O, SH, CO, e, s, v, env, px, palette, raw, scrub, g } = require('./see.cjs');
const PICTURES = 120;
const ms = (from) => Number(process.hrtime.bigint() - from) / 1e6;
const middle = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
const tail = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length * 0.95)];

const first = process.hrtime.bigint();
O.homeWorlds(g);
console.log(`the first press: HOME's worlds worked out in ${ms(first).toFixed(1)} ms, once`);
const took = { off: [], life: [], entropy: [] };
for (let n = 0; n < PICTURES + 20; n += 1) {
  scrub(CO.fOfYears(120e6 + n * 2.8e6));
  raw();
  const order = n % 2 === 0 ? ['off', 'life', 'entropy'] : ['entropy', 'life', 'off'];
  for (const show of order) {
    e.action(s, SH.showAction(show), v, env);
    const from = process.hrtime.bigint();
    e.render(s, v, px, palette, env);
    if (n >= 20) took[show].push(ms(from));
  }
}
for (const show of ['off', 'life', 'entropy']) {
  const added = took[show].map((each, k) => each - took.off[k]);
  console.log(`${show.padEnd(8)} middle ${middle(took[show]).toFixed(2)} ms, 95th ${tail(took[show]).toFixed(2)} ms${show === 'off' ? '' : `; adds ${middle(added).toFixed(2)} ms (middle of the pairs)`}`);
}
