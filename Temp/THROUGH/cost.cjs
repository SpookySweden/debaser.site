/* What a picture of THE CROSSING costs, at 600 x 323 cells, rolled through as a hand would: on the way out by its distance from the ball, standing still with the ball in sight, and once the ball has closed. node Temp/THROUGH/cost.cjs */
'use strict';
const { crossing } = require('./kit.cjs');
const ms = () => Number(process.hrtime.bigint()) / 1e6;
const c = crossing({}), took = [], tell = (what, list) => { const s = list.slice().sort((a, b) => a - b); if (s.length > 0) console.log(what.padEnd(34), 'middle', s[s.length >> 1].toFixed(1), ' one in twenty', s[Math.floor(s.length * 0.95)].toFixed(1), ' worst', s[s.length - 1].toFixed(1), ' of', s.length); };
const timed = () => { const t = ms(); c.draw(); return ms() - t; };
const many = (n) => Array.from({ length: n }, () => { c.step(1); return timed(); });
// (Once through for nothing: the machine's compiler has then seen every part.)
c.step(5);
c.rest(40);
let still = null;
for (let k = 0; k < 34 && c.way().at !== 'past'; k += 1) {
  c.act('wheel-out');
  for (let j = 0; j < 10 && c.way().at !== 'past'; j += 1) { c.step(1); took.push([c.way().q, timed()]); }
  if (still === null && c.way().q > 11.5) { c.step(40); many(10); still = many(60); }
}
for (const [a, b, what] of [[0, 4, 'the round of light, small'], [4, 8, 'the round of light, wide'], [8, 10, 'the edge goes by'], [10, 12, 'the ball, large'], [12, 30, 'the ball, small']]) tell(what, took.filter(([q]) => q >= a && q < b).map(([, t]) => t));
tell('standing still, the ball in sight', still ?? []);
many(20);
tell('the ball has closed', many(60));
