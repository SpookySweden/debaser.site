/* What each film shows: `go` to the place, `at` second s (called every picture) what a hand does, `words` under it. */
const { framed } = require('./system.cjs');
const every = (f, from, to, each) => f >= from * 30 && f < to * 30 && (f - from * 30) % each === 0;
module.exports = {
  1: { on: ['trails'],
    go: (p) => { const k = framed(p, { nth: 5, open: 0.55, zoom: 0.95 }); p.act('none'); for (let n = 0; n < 9; n += 1) { p.act('wheel-out'); p.skip(8); } p.skip(60); return { k }; },
    at: (p, s, f) => {
      const g = p.sky;
      if (every(f, 1, 5.5, 14)) p.act('wheel-in');
      // The pointer goes to one world, then another.
      const on = s >= 8 && s < 11 ? 3 : s >= 11 && s < 14 ? 1 : -1;
      p.env.pointer = on < 0 ? null : { x: g.pickX[on], y: g.pickY[on], down: false };
      if (f === 14.5 * 30) p.P.goTo(g, g.visit.system, p.gv(), 3);
    },
    words: (s) => (s < 6.5 ? 'ROLLING IN: EACH WORLD LEAVES A TRAIL' : s < 8 ? 'BRIGHTEST AT THE WORLD, THINNING BEHIND IT' : s < 14.5 ? 'POINTED AT: ITS TRAIL IS A STEP BRIGHTER' : 'GOING TO A WORLD: ITS TRAIL FADES AS IT GROWS') },
};
/* A world gone to by a click, looked at, and out again by the wheel. */
module.exports[2] = { on: ['trails', 'bodies'],
  go: (p) => { const { arrive } = require('./world.cjs'), it = arrive(p), g = p.sky; p.P.goTo(g, it.k, p.gv(), -1); p.skip(420); g.visit.zoom = g.visit.shown = 1; g.visit.pitch = -0.8; p.skip(30); return it; },
  at: (p, s, f, it) => {
    const g = p.sky;
    if (f === 30) p.P.goTo(g, it.k, p.gv(), it.n);
    if (every(f, 10, 19, 8)) p.act('wheel-out');
  },
  words: (s) => (s < 1 ? 'A CLICK ON A WORLD' : s < 4.5 ? 'NEARER, EVENLY: FIRST IT IS A SPARK' : s < 10 ? 'THEN IT GROWS, AS LARGE AS TODAY' : 'OUT AGAIN BY THE WHEEL, THE SAME STEPS') };
/* From high over a world down through its clouds by the wheel, along under them, and up again. */
module.exports[3] = { on: ['deck'],
  go: (p) => { const { over } = require('./low.cjs'), it = over(p, { nth: 4 }); p.v.time = 0.2; if (p.st.phase) p.st.phase.own = null; it.to(0.0035, 0.75, 0, 0.6); it.to(0.03, 0.75); p.skip(20); return it; }, // (TIME at a fifth: at its own pace the place turns into the night in ten seconds.)
  at: (p, s, f) => {
    // (Before, the wheel ends at its old floor.)
    if (every(f, 4, 10, 13)) p.act('wheel-in');
    if (every(f, 15.5, 20, 11)) p.act('wheel-out');
    if (s >= 11 && s < 15 && f % 24 === 0) p.act('up');
  },
  words: (s) => (s < 4 ? 'HIGH UP: THE CLOUDS LIE BELOW, WITH THEIR SHADOWS' : s < 8.6 ? 'COMING DOWN TO THEM' : s < 11 ? 'THROUGH THE CLOUDS, THEN THE LAND' : s < 15.5 ? 'ONLY NOW ARE THEY OVERHEAD' : 'AND UP AGAIN') };
