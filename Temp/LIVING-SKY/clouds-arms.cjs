/**
 * LIVING SKY part 2: where a spiral's clouds lie on its arms, against its field (`cyclical/field.ts`). Shared by
 * `Temp/check-omega-clouds.cjs` and the tries. `armsOfClouds(C, F, L, seed)`: for each lit cloud, its arm and the fifth of that
 * arm's length it is in; for each arm, how rich in gas each fifth is (the mean of the field's young gas along the arm's line);
 * for each dark one, whether it is inward of its arm's line.
 */
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

function armsOfClouds(C, F, L, seed, clouds = C.makeClouds('spiral', seed, L.RADIUS.spiral, 10)) {
  const R = L.RADIUS.spiral;
  const arms = L.armsOf('spiral', seed);
  const field = F.fieldFor('spiral', seed, R, 'young');
  const out = { stars: 0, gas: 0, dust: 0, young: 0, arm: 0 };
  const lines = [];
  for (let k = 0; k < arms.arms; k += 1) {
    const each = arms.each[k];
    const pitch = ((each?.pitch ?? arms.pitch) * Math.PI) / 180;
    const from = arms.bar > 0 ? arms.bar * R : 400;
    const to = (each?.reach ?? 1) * R;
    // How rich each fifth is: the field's gas along the arm's own line.
    const rich = [0, 0, 0, 0, 0].map((_, f) => {
      let sum = 0;
      for (let n = 0; n < 16; n += 1) {
        const r = from + ((f + (n + 0.5) / 16) / 5) * (to - from);
        const a = L.armAngle(arms, k, r, 1);
        sum += field.at(Math.cos(a) * r, 0, Math.sin(a) * r, out).gas;
      }
      return sum / 16;
    });
    lines.push({ k, pitch, from, to, rich, lit: [0, 0, 0, 0, 0] });
  }
  /** The arm a point is nearest (its line), how far to its side (positive: inward, where the dust is), and the fifth. */
  const onArm = (x, z) => {
    const r = Math.hypot(x, z);
    let best = null;
    for (const l of lines) {
      if (r < l.from * 0.85 || r > l.to + 0.1 * R) continue;
      const side = r * Math.sin(l.pitch) * wrap(Math.atan2(z, x) - L.armAngle(arms, l.k, r, 1));
      if (best === null || Math.abs(side) < Math.abs(best.side)) best = { l, side, fifth: Math.max(0, Math.min(4, Math.floor(((r - l.from) / (l.to - l.from)) * 5))) };
    }
    return best;
  };
  let [lit, onArms, darks, inward, poorGas] = [0, 0, 0, 0, 0];
  for (const c of clouds) {
    if (c.kind === 'lit') {
      lit += 1;
      if (field.at(c.x, c.y, c.z, out).gas < 0.2) poorGas += 1;
      const at = onArm(c.x, c.z);
      if (at !== null && Math.abs(at.side) < 0.08 * R) {
        at.l.lit[at.fifth] += 1;
        onArms += 1;
      }
    } else if (c.kind === 'dark') {
      darks += 1;
      const at = onArm(c.x, c.z);
      if (at !== null && at.side > 0) inward += 1;
    }
  }
  let [inRichest, inPoorest] = [0, 0];
  for (const l of lines) {
    const order = l.rich.map((v, f) => [v, f]).sort((a, b) => b[0] - a[0]);
    inRichest += l.lit[order[0][1]];
    inPoorest += l.lit[order[4][1]];
  }
  return { lit, onArms, inRichest, inPoorest, darks, inward, poorGas, strengths: clouds.map((c) => c.strength) };
}

module.exports = { armsOfClouds };
