// Cells darker than a brown page: in a hole's disc, or not, and what they are. node Temp/black-holes/darker.cjs <out> <universe> <minute> <zoom> [...zooms]
'use strict';
const { page, png, w, h } = require('./kit.cjs');
const [out, N, M, ...zooms] = process.argv.slice(2);
const PAGE = 0xff041430;
const parts = (c) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255];
const own0 = parts(PAGE);
for (const Z of zooms.map(Number)) for (const on of [true, false]) {
  const one = page(on, Number(N), Number(M) - 0.02);
  one.env.ground = PAGE;
  const { rails } = one.state.cosmos;
  const big = [...rails.holeMass].reduce((b, m, k) => (m > rails.holeMass[b] ? k : b), 0);
  for (let k = 3; k >= 0; k -= 1) one.go(Number(M) - k / 600, Z <= 1 ? null : { x: rails.holeX[big], y: rails.holeY[big], z: Z });
  const discs = on ? one.map.LAST.shown.flatMap((o) => o.discs) : [];
  const ask = on ? one.map.LAST.ask : null;
  const inDisc = (x, y) => discs.some((d) => [-1, 0, 1].some((a) => [-1, 0, 1].some((b) => Math.hypot(x + 0.5 - d.x - a * ask.ws, y + 0.5 - d.y - b * ask.hs) <= d.r * d.long + 0.01)));
  let [black, other, inside] = [0, 0, 0];
  const seen = new Map(), at = [];
  one.px.forEach((c, i) => {
    if (c === 0) return;
    if (!parts(c).every((v, k) => v < own0[k] * 0.45)) return;
    if (on && inDisc(i % w, Math.floor(i / w))) { inside += 1; return; }
    if ((c & 0xffffff) === 0) black += 1; else other += 1;
    seen.set(c, (seen.get(c) ?? 0) + 1);
    if (at.length < 6) at.push(`${i % w},${Math.floor(i / w)}`);
  });
  console.log(`COST darker ${N} ${M} z${Z} ${on ? 'new' : 'today'}: in a disc ${inside}; outside: ${black} black, ${other} other (${[...seen].slice(0, 5).map(([c, n]) => `${(c >>> 0).toString(16)}:${n}`).join(' ')}) at ${at.join(' ')}; holes ${discs.length}`);
  png(`${out}/dark-${N}-${M}-${Z}-${on ? 'new' : 'today'}.png`, one.px.map((c) => c || PAGE), w, h, 2);
}
