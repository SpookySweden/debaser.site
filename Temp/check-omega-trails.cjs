/*
 * TRUE SIZES 1, TRAILS (`starfieldplus/trails.ts`): node Temp/check-omega-trails.cjs. The switch on; every claim on the drawn picture, with a planted fault each.
 *   1. a trail is where the world WAS: its places over the round just gone, noted as it went, all lie on its trail;   2. brightest at the world, less and less behind it, and still
 *   there a whole round back;   3. one that sinks was farther out: its trail says where;   4. a world of more than a few dots has none;   5. the picked one is a step brighter;
 *   6. a thrown world's trail is as long as it has flown and lies where it flew;   7. every world is found under the pointer where it was;   8. no dot of a trail is darker than what it is laid on.
 */
process.env.TS_W = '240'; process.env.TS_H = '136';
const T = 'starfieldplus/trails.ts';
require('./TRUE-SIZES/claims-kit.cjs')(__filename, {
  'a ring turned a little': [T, 'const E = (d / n) * TURN;\n    const cos = Math.cos(E);', 'const E = (d / n) * TURN;\n    const cos = Math.cos(E) * 0.8;', 1],
  'as bright all round': [T, '(1 - behind) ** 2', '1', 2],
  'as if it had never sunk': [T, 'const sunk = orbit.sunk;', 'const sunk = undefined as Orbit["sunk"];', 3],
  'never goes': [T, '1 - soft(TRAIL_FULL, TRAIL_GONE, disc)', '1 + 0 * disc', 4],
  'none picked': [T, 'picked ? [PICKED.head, PICKED.tail]', 'false ? [PICKED.head, PICKED.tail]', 5],
  'places kept wrong': [T, 'z.push(at.z);\n    t.push(now);', 'z.push(at.z + 0.3 * far);\n    t.push(now);', 6],
  'worlds not listed': ['starfieldplus/draw-worlds.ts', 'state.pickX[p] = where.sx;', 'state.pickX[p] = where.sx + (TRAILS.on ? 9 : 0);', 7],
  'laid over what shines': [T, 'pixels[i] = under[i] === 0 ? overPage(black, ink, light) : laidOn(under[i], mix(under[i], ink, light));', 'pixels[i] = mix(black, ink, light * 0.3);', 8],
}, (tree, claim, only) => {
  const B = require('./TRUE-SIZES/bench.cjs'), { framed } = require('./TRUE-SIZES/system.cjs');
  const want = (n) => only === undefined || only === String(n);
  const p = B.start(tree, { on: ['trails'] }).open(24), of = p.L.of, k = framed(p, { nth: 5, open: 0.5, zoom: 0.9 }), g = p.sky, s = g.systems[k];
  const V = of('starfieldplus/whereabouts.ts'), U = of('starfieldplus/universe.ts'), TR = of(T), ST = of('starfieldplus/state.ts');
  p.st.passage = undefined;
  const { W, H } = p, lum = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
  const cell = (v) => { const o = U.project(g.camera, v.x, v.y, v.z, W, H, { sx: 0, sy: 0, depth: 0 }); return [o.sx, o.sy, o.depth]; };
  /** The picture with trails and without (the ORBITS setting at 0), of the same moment: what the trails lit. */
  const set = (o) => { Object.assign(p.v, o); if (p.st.phase) p.st.phase.own = null; };
  const both = () => { const was = p.v.orbits; g.glow = null; p.draw(); const on = Uint32Array.from(p.px); set({ orbits: 0 }); g.glow = null; p.draw(); const off = Uint32Array.from(p.px); set({ orbits: was }); return { on, off }; };
  set({ afterglow: 0, twinkle: 0 });
  const litNear = ({ on, off }, x, y, r) => { let most = 0; for (let j = -r; j <= r; j += 1) for (let i = -r; i <= r; i += 1) { const [a, b] = [Math.floor(x) + i, Math.floor(y) + j]; if (a >= 0 && b >= 0 && a < W && b < H) most = Math.max(most, lum(on[b * W + a]) - lum(off[b * W + a])); } return most; };
  if (want(1) || want(2)) {
    // Each world's places over its last round, by the very place the picture gives it, the clock put back and brought on.
    const now = g.simT, was = g.simRate, pic = both();
    let [asked, missed] = [0, 0]; const light = [0, 0, 0, 0], n = [0, 0, 0, 0];
    s.planets.forEach((q, no) => { for (let b = 0.01; b < 1; b += 0.01) {
      const back = (b * 2 * Math.PI) / Math.abs(q.n); const t0 = g.t;
      if (g.simRate === undefined) g.t = t0 - back; else g.simT = now - back;
      const [x, y] = cell(V.planetPlace(g, k, no, { x: 0, y: 0, z: 0 }));
      if (g.simRate === undefined) g.t = t0; else g.simT = now;
      if (x < 4 || y < 4 || x > W - 4 || y > H - 4 || Math.hypot(x - W / 2, y - H / 2) < 12) continue;
      const lit = litNear(pic, x, y, 2); asked += 1; if (lit < 3) missed += 1; light[Math.floor(b * 4)] += lit; n[Math.floor(b * 4)] += 1;
    } });
    void was;
    const mean = light.map((l, i) => l / Math.max(1, n[i]));
    if (want(1)) claim(1, 'every place a world was at over its last round has its trail', asked > 200 && missed / asked < 0.03, `${missed} of ${asked} places with none`);
    if (want(2)) claim(2, 'brightest just behind the world, less with each quarter of its round, never gone', mean[0] > mean[1] * 1.15 && mean[1] > mean[2] && mean[0] > mean[3] * 1.8 && mean[3] > 8, mean.map((m) => m.toFixed(0)).join(', '));
  }
  if (want(3)) {
    // A world made to sink as fate's do: its rail narrower by the second; its past asked of its trail.
    const q = s.planets[s.planets.length - 3], a = q.a, sizeAt = (ago) => 1 + 0.4 * Math.min(1, (ago * Math.abs(q.n)) / (2 * Math.PI));
    q.a = a / 1.4; q.sunk = (ago) => sizeAt(ago);
    const pic = both(), time = ST.simTime(g), at = { x: 0, y: 0, z: 0 }; let [asked, missed] = [0, 0];
    for (let b = 0.3; b < 0.95; b += 0.02) { const ago = (b * 2 * Math.PI) / Math.abs(q.n); q.a = (a / 1.4) * sizeAt(ago); U.placeOnOrbit(q, time - ago, at); q.a = a / 1.4; const put = V.inFrameDrawn(g, s.x + at.x, s.y + at.y, s.z + at.z, k, { x: 0, y: 0, z: 0 }), [x, y] = cell(put); if (x < 4 || y < 4 || x > W - 4 || y > H - 4) continue; asked += 1; if (litNear(pic, x, y, 1) < 3) missed += 1; }
    q.a = a; delete q.sunk;
    claim(3, 'one that sinks: its trail lies as much farther out as it was', asked > 15 && missed / asked < 0.15, `${missed} of ${asked} with none`);
  }
  if (want(4)) claim(4, 'a world of more than a few dots has no trail, one under a dot all of it, and it goes little by little', TR.trailLeft(0.6) === 1 && TR.trailLeft(4) === 0 && [1.5, 2, 2.5, 3].every((r, i, l) => i === 0 || TR.trailLeft(r) < TR.trailLeft(l[i - 1])));
  if (want(5)) {
    const sum = (ptr) => { p.env.pointer = ptr; p.draw(); const { on, off } = both(); let t = 0; on.forEach((c, i) => { t += Math.max(0, lum(c) - lum(off[i])); }); p.env.pointer = null; return t; };
    p.draw(); const no = 1, plain = sum(null), over = sum({ x: g.pickX[no], y: g.pickY[no], down: false });
    claim(5, 'the world under the pointer has the brighter trail', over > plain * 1.015, `${plain.toFixed(0)} then ${over.toFixed(0)}`);
  }
  if (want(7)) {
    const under = of('starfieldplus/hands-picks.ts').bodyUnder; p.draw(); let found = 0, of_ = 0;
    s.planets.forEach((q, no) => { const [x, y] = cell(V.planetPlace(g, k, no, { x: 0, y: 0, z: 0 })); if (x < 2 || y < 2 || x > W - 2 || y > H - 2) return; of_ += 1; const hit = under(g, x, y); if (hit !== null && hit[0] === k && hit[1] === no && Math.hypot(g.pickX[no] - x, g.pickY[no] - y) < 1) found += 1; });
    claim(7, 'every world in view is found under the pointer', of_ > 3 && found === of_, `${found} of ${of_}`);
  }
  if (want(8)) { const { on, off } = both(); let dark = 0; on.forEach((c, i) => { if ((off[i] & 0xffffff) !== 0 && lum(c) < lum(off[i]) - 1) dark += 1; }); claim(8, 'no cell is darker for a trail laid on it', dark === 0, `${dark} cells`); }
  if (want(6)) {
    const PW = of('starfieldplus/powers.ts'), b = PW.addFree(g.sb, PW.PLANET, { x: s.x + s.reach * 0.5, y: s.y, z: s.z }, { x: 0, y: s.reach * 0.02, z: s.reach * 0.06 }, 0.01, 0.05, 0.3, 0) ?? g.sb.free[g.sb.free.length - 1];
    g.sb.touched = true;
    p.skip(1); p.draw();
    // (Its ways noted from the body itself, as the picture lists it.)
    const ways = [];
    for (let i = 0; i < 24; i += 1) { p.skip(6); p.draw(); if (b.alive) ways.push({ x: b.x, y: b.y, z: b.z }); }
    // (Its own trail alone: the picture with it, and with it taken out.)
    g.glow = null; p.draw(); const on = Uint32Array.from(p.px), all = g.sb.free; g.sb.free = all.filter((f) => f !== b); g.glow = null; p.draw(); g.sb.free = all;
    const pic = { on, off: Uint32Array.from(p.px) }; let [asked, missed] = [0, 0];
    for (const w of ways.slice(0, -1)) { const [x, y] = cell(V.seenPlace(g, { ...b, ...w }, { x: 0, y: 0, z: 0 })); if (!(x > 4 && y > 4 && x < W - 4 && y < H - 4)) continue; asked += 1; if (litNear(pic, x, y, 2) < 3) missed += 1; }
    claim(6, 'a thrown world: its trail lies where it flew', asked > 10 && b.alive && missed / asked < 0.1, `${missed} of ${asked} with none; ${ways.length} noted, still flying: ${b.alive}`);
  }
});
