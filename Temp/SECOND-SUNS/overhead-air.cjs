/* THE LIGHT STRAIGHT OVERHEAD AS THE SUN GOES DOWN, by cause: every layer of the air over one's head, thinner the higher, scatters down what sunlight still reaches it. That light has come slantwise through the air on its way (the blue scattered out
 * of it, least for the high layers) and through the ozone, which takes the orange and red; and under the edge of the world's shadow there is none. (One scattering; what is scattered twice makes a real dusk a little brighter and bluer still.)
 *   node Temp/SECOND-SUNS/overhead-air.cjs        the table, for thin, usual and deep air
 * Usual air (0.7 deep) is taken as ours: 8.4 km to a third of it, its Rayleigh depth, 300 Dobson units of ozone round 22 km, a little haze low down. Another depth is so much more or less of the same air. */
'use strict';
const R = 6371, H = 8.4, LOW = 1.5, [RAY, OZONE, HAZE] = [[0.063, 0.097, 0.19], [0.038, 0.027, 0.003], [0.045, 0.05, 0.06]]; // red, green and blue light: 610, 550, 465 nm
const OZ = (h) => Math.exp(-(((h - 22) / 7) ** 2)) / (7 * Math.sqrt(Math.PI));
/** How much air (each kind, as shares of a whole one overhead) lies on the sun's way to a place `h` up, the sun `e` over level there; null: the world is before it. */
function way(h, e) {
  const r0 = R + h, s = Math.sin(e), c = Math.cos(e), sums = [0, 0, 0];
  if (s < 0 && r0 * c < R) return null;
  let x = 0;
  while (x < 3000) { const step = x < 400 ? 2 : 10, m = x + step / 2, z = Math.sqrt(r0 * r0 + m * m + 2 * r0 * m * s) - R; if (z < 0) return null; if (z < 120) { sums[0] += (Math.exp(-z / H) / H) * step; sums[1] += OZ(z) * step; sums[2] += (Math.exp(-z / LOW) / LOW) * step; } else if (s >= 0 || m > r0 * -s) break; x += step; }
  return sums;
}
/** The light overhead with the sun `up` degrees up under air `depth` deep: red, green and blue; and from how high up the middle of it comes, in kilometres. */
function overhead(up, depth) {
  const e = (up * Math.PI) / 180, much = depth / 0.7, light = [0, 0, 0], by = [];
  for (let h = 0.25; h < 90; h += 0.5) {
    const w = way(h, e); if (w === null) continue;
    let all = 0;
    for (let i = 0; i < 3; i += 1) {
      const sun = Math.exp(-much * (RAY[i] * w[0] + OZONE[i] * w[1] + HAZE[i] * w[2]));
      const under = Math.exp(-much * (RAY[i] * (1 - Math.exp(-h / H)) + HAZE[i] * (1 - Math.exp(-h / LOW))));
      const part = much * RAY[i] * (Math.exp(-h / H) / H) * 0.5 * sun * under; light[i] += part; all += [0.21, 0.72, 0.07][i] * part;
    }
    by.push([h, all]);
  }
  const sum = by.reduce((n, [, l]) => n + l, 0); let run = 0, middle = NaN; for (const [h, l] of by) { run += l; if (run >= sum / 2) { middle = h; break; } }
  return { light, sum: 0.21 * light[0] + 0.72 * light[1] + 0.07 * light[2], middle };
}
/** How high over one's head the world's own shadow stands, the sun `up` degrees up (0 while it is up), in kilometres. */
const shadow = (up) => (up >= 0 ? 0 : R / Math.cos((up * Math.PI) / 180) - R);
module.exports = { overhead, shadow };
if (require.main === module) for (const depth of [0.4, 0.7, 1]) {
  const noon = overhead(25, depth);
  for (const up of [25, 15, 10, 5, 2, 1, 0, -1, -2, -4, -6, -8, -10, -12]) { const o = overhead(up, depth), top = Math.max(...o.light); console.log(`OVERHEAD air ${depth} sun ${String(up).padStart(3)}: ${(o.sum / noon.sum).toPrecision(3).padStart(9)} of the light at 25; blue over red ${(o.light[2] / o.light[0]).toFixed(2)}, r g b ${o.light.map((v) => (v / top).toFixed(2)).join(' ')}; shadow ${shadow(up).toFixed(0)} km up, the middle of it from ${o.middle.toFixed(0)} km; to the eye ${((o.sum / noon.sum) ** (1 / 3)).toFixed(2)}`); }
}
