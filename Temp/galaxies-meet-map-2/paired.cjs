/**
 * GALAXIES MEET 2, the time beside `main`: node paired.cjs <main> [frames]. The live sky of each tree over the same meeting, 480 x 270 cells, by turns of 30 pictures
 * (two steps and a picture, the page's own second); the middle picture and the slow one (1 in 20), ms. Alone on the machine: flock -x /tmp/quiet.lock.
 */
const { open } = require('./kit.cjs');
const path = require('node:path');
const O = [open(path.join(__dirname, '..', '..'), [480, 270]), open(path.resolve(process.argv[2]), [480, 270])];
const frames = Number(process.argv[3] ?? 240);
const mid = (a, q) => [...a].sort((x, y) => x - y)[Math.floor(a.length * q)];
for (const [name, hour, k, f, z, ride] of [['spirals far', 414, 5, 0.33, 5, 0], ['spirals near', 414, 5, 0.33, 38, 0], ['giant near, first touch', 416, 10, 0.05, 38, 0], ['giant near, falling', 416, 10, 0.7, 38, 0], ['spirals ridden, falling', 414, 5, 0.7, 30, 1], ['giant ridden, tails', 416, 10, 0.4, 30, 1], ['giant ridden, falling', 416, 10, 0.7, 30, 1], ['giant left, near', 416, 10, 1.5, 38, 0]]) {
  const both = O.map((T) => {
    const s = T.sky(hour);
    const meet = s.list()[k];
    s.at(s.when(meet, f));
    s.look(meet.host, z);
    if (ride) s.ride(meet);
    for (let q = 0; q < 12; q += 1) s.full();
    s.env.still = false;
    let at = f;
    const took = [];
    const picture = (keep) => { const t = performance.now(); for (let q = 0; q < 2; q += 1) { at += 1 / 120 / 3600 / meet.m.len; s.at(s.when(meet, at)); } s.full(); if (keep) took.push(performance.now() - t); };
    for (let q = 0; q < 60; q += 1) picture(false);
    return { picture, took };
  });
  for (let n = 0, turn = 0; n < frames * 2; n += 30, turn += 1) for (let q = 0; q < 30; q += 1) both[turn % 2].picture(q > 1);
  console.log(`${name}: new ${mid(both[0].took, 0.5).toFixed(1)} (${mid(both[0].took, 0.95).toFixed(1)}), main ${mid(both[1].took, 0.5).toFixed(1)} (${mid(both[1].took, 0.95).toFixed(1)})`);
}
