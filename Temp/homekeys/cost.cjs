// What HOME's LIFE and ENTROPY keys add to a picture at Luke's grid (600 x 323), in ms: the same moments drawn with each, taken
// in turn so a slow spell falls on all three alike; the clock moving as it does live (CYCLE 10), so nothing is kept between
// pictures. In HOME as it is arrived at, then from a sun followed at GALAXY scale, where the lights are widest; each says how
// many cells the key changes, so a view with nothing lit can't pass for a cheap one. And what the first press costs (HOME's
// worlds worked out once). It holds the machine about a minute.
//   heavy-step HOMEKEYS --alone --worker-only -- node Temp/homekeys/cost.cjs
const { O, SH, CO, e, s, v, env, px, palette, raw, scrub, g } = require('./see.cjs');
const PICTURES = 120;
const ms = (from) => Number(process.hrtime.bigint() - from) / 1e6;
const middle = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
const tail = (list) => [...list].sort((a, b) => a - b)[Math.floor(list.length * 0.95)];

const first = process.hrtime.bigint();
O.homeWorlds(g);
console.log(`the first press: HOME's worlds worked out in ${ms(first).toFixed(1)} ms, once`);

function measure(view) {
  const took = { off: [], life: [], entropy: [] };
  const lit = { life: 0, entropy: 0 };
  const bare = new Uint32Array(px.length);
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
  // (Counted at one late moment, apart from the timing.)
  for (const show of ['off', 'life', 'entropy']) {
    scrub(CO.fOfYears(1e9));
    e.action(s, SH.showAction(show), v, env);
    e.render(s, v, px, palette, env);
    if (show === 'off') bare.set(px);
    else lit[show] = px.reduce((sum, colour, i) => sum + (colour === bare[i] ? 0 : 1), 0);
  }
  console.log(`\n${view} (scale ${O.scaleOf(s)}):`);
  for (const show of ['off', 'life', 'entropy']) {
    const added = took[show].map((each, k) => each - took.off[k]);
    console.log(`${show.padEnd(8)} middle ${middle(took[show]).toFixed(2)} ms, 95th ${tail(took[show]).toFixed(2)} ms${show === 'off' ? '' : `; adds ${middle(added).toFixed(2)} ms (middle of the pairs), ${lit[show]} cells changed`}`);
  }
}

measure('as HOME is arrived at');
// A sun followed, then wheeled out to GALAXY scale (as check-cyclical-home-show does).
e.action(s, 'next', v, env);
for (let j = 0; j < 1500 && (g.visit === null || g.visit.heart !== undefined || g.visit.spot !== undefined || g.visit.arrive < 1); j += 1) raw();
for (let k = 0; k < 40 && O.scaleOf(s) !== 1; k += 1) {
  e.action(s, 'wheel-out', v, env);
  for (let j = 0; j < 20; j += 1) raw();
}
for (let j = 0; j < 60; j += 1) raw();
measure('from a sun followed');
