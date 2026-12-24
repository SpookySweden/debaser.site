// WHO LIVES WHERE's places (written again 2026-12-23, BRIEF-2: the first one never left its machine): where on a world to look. Picked by the lie of
// the land, its water and `climateAt`'s warmth and rain alone, NEVER by what lives there: that is the check's to ask.

/** A river worth looking at: a great one, still running through dry warm land, fed by rain it brought with it. */
const RIVER = { flow: 12, rain: 0.1, warm: [7, 38], fed: 0.12, apart: 0.08 };
/** A range: ground this high (heights), at least `drop` over the land `reach` radians to both sides of it. */
const RANGE = { high: 0.15, drop: 0.1, reach: 0.12, every: 3 };

/**
 * `net`: the world's river net, baked. `rivers`: [{ p, flow }], greatest first, none within `apart` of a greater one. `ranges`: [{ p, dry, gap, t }]:
 * a place on a range, the place on its drier side (the wetter side is as far the other way), how much more rain falls on the wetter, the colder side's warmth.
 */
function places(L, w) {
  const net = L.T.makeRivers(w);
  L.T.bakeRiversSome(net, Infinity);
  const { P } = net;
  const spot = (c) => [P[c * 3], P[c * 3 + 1], P[c * 3 + 2]];
  const climate = (p, h) => { L.T.climateAt(w, ...p, Math.max(0, h)); return [L.T.CLIMATE[0], L.T.CLIMATE[1]]; };

  // (Rain a piece of land drained, worked out here and not taken from the net's own `fed`.)
  const land = Float64Array.from(net.area);
  for (let n = net.orderN - 1; n >= 0; n -= 1) if (net.down[net.order[n]] >= 0) land[net.down[net.order[n]]] += land[net.order[n]];
  const found = [];
  for (let c = 0; c < net.cells; c += 1) {
    if (net.down[c] < 0 || net.height[c] < 0 || net.lake[c] || net.flow[c] < RIVER.flow || net.flow[c] / land[c] < RIVER.fed) continue;
    const p = spot(c);
    const [t, rain] = climate(p, net.height[c]);
    if (rain < RIVER.rain && t > RIVER.warm[0] && t < RIVER.warm[1]) found.push({ p, flow: net.flow[c] });
  }
  const rivers = [];
  for (const r of found.sort((a, b) => b.flow - a.flow)) if (rivers.every((o) => Math.hypot(...o.p.map((v, i) => v - r.p[i])) > RIVER.apart)) rivers.push(r);

  const ranges = [];
  for (let c = 0; c < net.cells; c += RANGE.every) {
    if (net.height[c] < RANGE.high) continue;
    const p = spot(c);
    const l = Math.hypot(p[0], p[2]);
    if (l < 0.05) continue;
    const east = [p[2] / l, 0, -p[0] / l];
    const north = [p[1] * east[2], p[2] * east[0] - p[0] * east[2], -p[1] * east[0]]; // (p x east)
    let best = null;
    for (let a = 0; a < 4; a += 1) {
      const [ca, sa] = [Math.cos((a * Math.PI) / 4), Math.sin((a * Math.PI) / 4)];
      const sides = [-1, 1].map((s) => {
        const q = p.map((v, i) => v + s * RANGE.reach * (east[i] * ca + north[i] * sa));
        const m = Math.hypot(...q);
        const at = q.map((v) => v / m);
        const h = net.height[L.R.cellAt(net, ...at)];
        return h < 0 || h > net.height[c] - RANGE.drop ? null : [at, ...climate(at, h)];
      });
      if (sides[0] === null || sides[1] === null) continue;
      const [dry, wet] = sides[0][2] < sides[1][2] ? sides : [sides[1], sides[0]];
      const gap = wet[2] - dry[2];
      if (best === null || gap > best.gap) best = { p, dry: dry[0], gap, t: Math.min(dry[1], wet[1]) };
    }
    if (best !== null) ranges.push(best);
  }
  return { net, rivers, ranges };
}

module.exports = { places };
