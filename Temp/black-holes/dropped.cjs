// A hole somebody drops: how many cells it changes as it grows, over empty sky and in the web; stills. node Temp/black-holes/dropped.cjs <out> <universe> <minute> <zoom>
'use strict';
const { page, png, w, h } = require('./kit.cjs');
const [out, N, M, Z] = process.argv.slice(2);
const AGES = [0.3, 1, 3, 6, 12, 20, 60, 120, 170];
const sheet = new Uint32Array(w * (h + 4) * 2).fill(0xff505050);
for (const on of [false, true]) {
  const one = page(on, Number(N), Number(M) - 0.02);
  const { state, env, values, own, px, map } = one;
  const S = own.S;
  const { root } = state.cosmos;
  for (let k = 3; k >= 0; k -= 1) one.go(Number(M) - k / 600, Number(Z) <= 1 ? null : { x: 0.31, y: 0.2, z: Number(Z) });
  const draw = () => { px.fill(0); own.V.surveyEngine.render(state, values, px, own.palette, env); return px.slice(); };
  draw();
  const bare = draw();
  const real = own.clock.now;
  const spots = AGES.map((_, n) => ({ x: root.cam.x + (((n % 5) - 2) * 0.18) / root.cam.z, y: root.cam.y + ((n < 5 ? -1 : 1) * 0.11) / root.cam.z }));
  const said = AGES.map((age, n) => {
    root.pokes.push({ kind: 'hole', ...spots[n], at: real - age * 1000 });
    const a = draw();
    root.pokes.length = 0;
    let d = 0, lit = 0;
    a.forEach((c, i) => { if (c !== bare[i]) { d += 1; if ((c & 0xffffff) !== 0) lit += 1; } });
    const last = on ? map.LAST.shown.find((o) => o.id === -1) : null;
    return `${age} s: ${d} (${lit} lit)${last ? ` r ${last.discs[0].r.toFixed(2)} at ${last.discs[0].x.toFixed(0)},${last.discs[0].y.toFixed(0)}` : ''}`;
  });
  console.log(`COST dropped ${N} ${M} z${Z} ${on ? 'new' : 'today'}: ${said.join(' | ')}`);
  AGES.forEach((age, n) => root.pokes.push({ kind: 'hole', ...spots[n], at: real - age * 1000 - n }));
  const all = draw();
  all.forEach((c, i) => { sheet[(on ? w * (h + 4) : 0) + i] = c || one.ground; });
}
png(`${out}/dropped-${N}-${M}-${Z}.png`, sheet, w, h * 2 + 8, 2);
