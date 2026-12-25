/** What a picture costs from the arms to the near sky (600 x 323, plain node, all of it in one thread): the arms with the near ways, and the near ways alone.   node Temp/the-sky/over-time.cjs [young|middle|old] [WxH] */
const { stand } = require('./kit.cjs');
const cast = process.argv[2] ?? 'young', [w, h] = (process.argv[3] ?? '600x323').split('x').map(Number);
for (const arms of [true, false]) {
  const T = stand(cast, { w, h }), { K, g, who } = T;
  K.at('starfieldplus/arms').ARMS.on = K.at('starfieldplus/posts').POSTS.on = arms;
  T.atSun(who.sun);
  const R = g.portrait.radius, off = () => { const s = g.systems[who.sun], c = K.at('starfieldplus/whereabouts').galaxyCameraOf(g); return (Math.hypot(s.x - c.x, s.y - c.y, s.z - c.z) / R) * 50_000; };
  const got = {};
  for (let round = 0; round < 3; round += 1) for (const way of ['wheel-out', 'wheel-in']) {
    T.point(way === 'wheel-in' ? { x: w / 2, y: h / 2 } : null);
    for (let n = 0; n < 60 && (way === 'wheel-out' ? off() < 9000 : off() > 60) && T.state.rung === 'galaxy'; n += 1) {
      T.act(way);
      for (let k = 0; k < 10; k += 1) { T.go(1, 99, null); const t = performance.now(); T.draw(); const ms = performance.now() - t, d = off(); if (round > 0) (got[d > 2500 ? '1: over 2,500 ly, the arms alone' : d > 1000 ? '2: 1,000 to 2,500' : d > 125 ? '3: 125 to 1,000, both' : '4: under 125, the near sky'] ??= []).push(ms); }
    }
  }
  for (const [k, l] of Object.entries(got).sort()) { l.sort((a, b) => a - b); console.log(`${cast} ${w}x${h} ${arms ? 'arms + near' : 'near alone '} ${k}: ${l[l.length >> 1].toFixed(1)} / ${l[Math.floor(l.length * 0.95)].toFixed(1)} ms (${l.length} pictures)`); }
}
