/*
 * TRUE SIZES 3, LOW OVER A WORLD (`starfieldplus/terrain/deck.ts`): node Temp/check-omega-true-deck.cjs. The switch on; a planted fault for each claim.
 *   1. from 240 km up no cloud is in the sky but at the horizon's line, and there are clouds below;   2. from the lowest they are overhead, and none is between one and the ground;
 *   3. each cloud lays a shadow on land and on sea, as far from under it as the sun is low;   4. its edge toward the sun is the brighter;   5. down through the deck by the wheel: pale for
 *   a few pictures, and then not; one who stays there is not left in white;   6. down to 7 km of an Earth in the wheel's own steps, and up again;   7. over a storm one is out of its rain.
 */
process.env.TS_W = '320'; process.env.TS_H = '180';
const D = 'starfieldplus/terrain/deck.ts', G = 'starfieldplus/terrain/globe.ts';
require('./TRUE-SIZES/claims-kit.cjs')(__filename, {
  'as high as it was': [D, 'high: 0.022 / 11,', 'high: 0.022,', 1],
  'none overhead': [G, 'const t = D < R ? Math.sqrt(out) - b : -b - Math.sqrt(out);', 'const t = D < R ? -1 : -b - Math.sqrt(out);', 2],
  'no shadow': [G, 'if (shut > 0.02) sTv[s] -= DECK_SHADE', 'if (shut > 9) sTv[s] -= DECK_SHADE', 3],
  'as long at any hour': [D, 'TRUE_DECK.high / (Math.max(SUN_LEAST, mu) * step)', 'TRUE_DECK.high / step', 3],
  'edges turned about': [G, '-(ax * tx + ay * ty) / Math.sqrt(steep * long)', '(ax * tx + ay * ty) / Math.sqrt(steep * long)', 4],
  'no pale moment': [D, 'const WHITEST = 0.94;', 'const WHITEST = 0;', 5],
  'left in white': [D, 'const RESTING = 0.45;', 'const RESTING = 1;', 5],
  'no lower than it went': ['starfieldplus/step-visit.ts', 'c.low = TRUE_DECK.low;', 'c.low = undefined;', 6],
  'storms as tall as they were': [D, 'storms: 1 / 11,', 'storms: 1,', 7],
}, (tree, claim, only) => {
  const B = require('./TRUE-SIZES/bench.cjs'), { over } = require('./TRUE-SIZES/low.cjs');
  const want = (n) => only === undefined || only === String(n);
  const lum = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
  const p = B.start(tree, { on: ['deck'] }).open(24), g = p.sky, { W, H } = p, of = p.L.of;
  const it = over(p, { nth: 4 }), sky = p.sky;
  void g;
  const rest = (n = 24) => { p.st.passage = undefined; for (let k = 0; k < n; k += 1) { p.skip(1); p.draw(); } };
  const grid = () => [...sky.weather.grids].find(([k]) => k === it.k * 16 + it.n)[1];
  /** The picture with its clouds and with none, of one moment. */
  const both = () => { sky.glow = null; p.draw(); const on = Uint32Array.from(p.px), w = grid(), [c, s] = [w.cloud.slice(), w.storm.slice()]; w.cloud.fill(0); w.storm.fill(0); sky.glow = null; p.draw(); const off = Uint32Array.from(p.px); w.cloud.set(c); w.storm.set(s); return { on, off }; };
  /** Each column's first row of ground: where a ray from the camera meets the ball. */
  const line = () => { const c = sky.visit.terrain.basis, h = Math.hypot(c.px, c.py, c.pz), k = sky.camera.focal, out = []; for (let x = 0; x < W; x += 1) { let y = 0; for (; y < H; y += 1) { const [u, v] = [(x + 0.5 - W / 2) / k, (y + 0.5 - H / 2) / k], d = ['x', 'y', 'z'].map((a) => c['f' + a] + u * c['r' + a] + v * c['d' + a]), l = Math.hypot(...d), b = (c.px * d[0] + c.py * d[1] + c.pz * d[2]) / l; if (b < 0 && b * b - h * h + 1 > 0) break; } out.push(y); } return out; };
  const count = ({ on, off }, from, to) => { let [bright, dark, n] = [0, 0, 0]; const at = line(); for (let x = 0; x < W; x += 1) for (let y = Math.max(0, from(at[x])); y < Math.min(H, to(at[x])); y += 1) { n += 1; const d = lum(on[y * W + x]) - lum(off[y * W + x]); if (d > 12) bright += 1; else if (d < -8) dark += 1; } return { bright: bright / n, dark: dark / n }; };
  if (want(1) || want(3) || want(4)) {
    it.to(0.0157, 0.82, 0, 0.45); rest();
    const pic = both(), above = count(pic, () => 0, (y) => y - 10), below = count(pic, (y) => y + 2, () => H);
    if (want(1)) claim(1, 'from 240 km up the clouds are below, none in the sky', above.bright + above.dark < 0.002 && below.bright > 0.08, `${(above.bright * 100).toFixed(2)}% of the sky, ${(below.bright * 100).toFixed(0)}% of the land and sea`);
    if (want(3)) {
      const { thrown } = of(D), at = line(); let [sea, land] = [0, 0];
      for (let x = 0; x < W; x += 1) for (let y = at[x] + 2; y < H; y += 1) { const i = y * W + x, was = pic.off[i]; if (lum(pic.on[i]) - lum(was) < -8) { if (((was >>> 16) & 255) > ((was >>> 8) & 255) + 10) sea += 1; else land += 1; } }
      const far = thrown(0.2, 1) / thrown(0.8, 1);
      claim(3, 'their shadows lie on land and sea, four times as long with the sun a quarter as high', sea > 40 && land > 40 && Math.abs(far - 4) < 1e-9 && Math.abs(thrown(0.5, 1) - 0.004) < 1e-9, `${sea} cells of sea, ${land} of land; ${far.toFixed(1)} times as long`);
    }
    if (want(4)) {
      // Along each row, a cloud's one end and its other: which is toward the sun is the camera's to say.
      const sun = of('starfieldplus/step-ground.ts').sunOver(sky, sky.visit.terrain), c = sky.visit.terrain.basis, right = sun[0] * c.rx + sun[1] * c.ry + sun[2] * c.rz, at = line(); const ends = [0, 0]; let n = 0;
      for (let y = 0; y < H; y += 1) { let from = -1; for (let x = 0; x <= W; x += 1) { const i = y * W + x, cloud = x < W && y > at[Math.min(x, W - 1)] + 6 && lum(pic.on[i]) - lum(pic.off[i]) > 12; if (cloud && from < 0) from = x; else if (!cloud && from >= 0) { if (x - from >= 10) { for (let k = 0; k < 3; k += 1) { ends[0] += lum(pic.on[y * W + from + k]); ends[1] += lum(pic.on[y * W + x - 1 - k]); } n += 3; } from = -1; } } }
      const [toward, away] = right > 0 ? [ends[1] / n, ends[0] / n] : [ends[0] / n, ends[1] / n];
      claim(4, 'a cloud is brighter at its end toward the sun', n > 100 && toward > away + 3, `${toward.toFixed(0)} against ${away.toFixed(0)}, ${n / 3} clouds' ends`);
    }
  }
  if (want(2)) { it.to(0.0012, 0.82, 0, 0.6); rest(40); const pic = both(), above = count(pic, () => 0, (y) => y - 2), below = count(pic, (y) => y + 4, () => H); claim(2, 'from the lowest they are overhead, and none under one', above.bright > 0.08 && below.bright < 0.01, `${(above.bright * 100).toFixed(0)}% of the sky, ${(below.bright * 100).toFixed(1)}% of the ground`); }
  if (want(5)) {
    // (The very middle of a cloud, straight down through it; then stopped in it.)
    const { paleAt, TRUE_DECK } = of(D), run = []; for (let h = 0.004; h > 0.0012; h *= 0.982) run.push(paleAt(h, 0.2));
    const pale = run.filter((x) => x > 0.15).length, clear = run[0] === 0 && run[run.length - 1] === 0; let left = 1; for (let k = 0; k < 200; k += 1) left = paleAt(TRUE_DECK.high, 0.2);
    // (And as drawn: how far apart the picture's lights stand, over it, in it and under it.)
    const spread = (h) => { it.to(h * 1.02, 0.82, 0, 0.6); rest(3); it.to(h, 0.82, 0, 0.6); p.skip(1); p.draw(); let [m, q, n] = [0, 0, 0]; for (let i = 0; i < W * H; i += 7) { const l = lum(p.px[i]); m += l; q += l * l; n += 1; } return Math.sqrt(q / n - (m / n) ** 2); };
    const [over_, in_, under] = [spread(0.0034), spread(0.002), spread(0.0013)];
    claim(5, 'going through is pale for a few pictures, then clear; one who stays sees through it', pale > 5 && pale < 40 && Math.max(...run) > 0.8 && clear && left > 0.2 && left < 0.6 && in_ < 0.7 * Math.min(over_, under), `${pale} pictures, ${Math.max(...run).toFixed(2)} at the most; at rest ${left.toFixed(2)}; lights ${over_.toFixed(0)}, ${in_.toFixed(0)}, ${under.toFixed(0)} apart`);
  }
  if (want(6)) {
    const t = sky.visit.terrain, steps = []; it.to(0.02, 0.82); p.skip(5); let was = t.c.lhAim; for (let n = 0; n < 16; n += 1) { p.act('zoom-in'); steps.push(was - t.c.lhAim); was = t.c.lhAim; p.skip(8); }
    const low = Math.exp(t.c.lh); for (let n = 0; n < 4; n += 1) { p.act('zoom-out'); p.skip(12); } const up = Math.exp(t.c.lh), own = (Math.log(1.4) - Math.log(0.003)) / 26;
    const per = steps[0] / own;
    claim(6, 'down to 0.0011 of its radius in the steps the wheel has always had, and up again', low < 0.00115 && low > 0.00105 && Math.abs(per - Math.round(per)) < 1e-6 && Math.abs(steps[3] - steps[0]) < 1e-9 && up > 0.002, `${low.toFixed(5)}; a press ${per.toFixed(2)} notches; up to ${up.toFixed(4)}`);
  }
  if (want(7)) {
    // (Its storms gone to by name: one stood where the sun's height put the camera, by luck, and with `main`'s clock of 25 December it was no longer there.)
    const F = of('starfieldplus/inside.ts').FELT, felt = (name, h) => {
      const sun = of('starfieldplus/step-ground.ts').sunOver(sky, sky.visit.terrain), s = sky.storms.list.find((o) => o.name === name), on = of('starfieldplus/storms.ts').onGround(s.x, s.y, s.z, grid(), sun[0], sun[2], true), c = [on.x, on.y, on.z];
      const side = Math.abs(c[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], u = [c[1] * side[2] - c[2] * side[1], c[2] * side[0] - c[0] * side[2], c[0] * side[1] - c[1] * side[0]], l = Math.hypot(...u), off = 0.04;
      B.pose(p, c.map((v, i) => v * Math.cos(off) + (u[i] / l) * Math.sin(off)), c.map((v, i) => v * Math.sin(off) - (u[i] / l) * Math.cos(off)), h); rest(30); return F.round;
    };
    it.to(0.012, 0.82); rest(30);
    let [under, over_, name] = [0, NaN, 'none'];
    for (const s of sky.storms.list.slice().sort((a, b) => b.top - a.top)) { if (under > 0.05) break; under = felt(s.name, 0.0012); if (under > 0.05) [over_, name] = [felt(s.name, 0.012), s.name]; }
    claim(7, 'over a storm one is out of it, under it in it', over_ < 0.02 && under > 0.05, `${name}: ${over_.toFixed(3)} from 210 km, ${under.toFixed(3)} from 21`);
  }
});
