/*
 * One real galaxy planted straight behind a hole of the live map, and moved off it step by step: what does the bend make of it? It must be two arcs, and right behind a ring.
 *   node Temp/black-holes/behind.cjs <out.png> [--n 3933 --m 31 --zoom 8]        a row each: today; the new holes with it far behind the hole (--depth discs); with it before the hole; with one of the hole's own catch far behind: only the second row is bent
 */
'use strict';
const { page, png, w, h } = require('./kit.cjs');
const args = process.argv.slice(2);
const opt = (name, or) => (args.includes(`--${name}`) ? Number(args[args.indexOf(`--${name}`) + 1]) : or);
const [N, M, ZOOM] = [opt('n', 3933), opt('m', 31), opt('zoom', 8)];
const OFF = [3.2, 2, 1, 0.4, 0];
/** (Near by a galaxy's place is known only as it is drawn: there one of them is put where we want it.) */
const planted = (file, s) => {
  const t = s;
  if (!/cyclical[\\/]sim\.ts$/.test(file)) return t;
  const line = "placeDots(placed, state.cycle, state.rails, view, MARGIN * lens, 0, undefined, band?.until);";
  if (t.split(line).length !== 2) throw new Error('the plant does not find its place');
  return t.replace(line, () => `${line}
  const put = (globalThis as any).PLANT;
  if (put != null) { let m = 0; for (let n = 0; n < placed.n; n += 1) if (placed.dot[n] === put.dot) m = n; placed.dot[m] = put.dot; placed.x[m] = put.x; placed.y[m] = put.y; placed.zoom[m] = put.zoom; placed.light[m] = 1; }`);
};
const rows = [['today', false, 1], ['new, behind', true, 1], ['new, before', true, -1], ['new, its catch', true, 1, true]];
const [S, G, BY] = [opt('crop', 150), 3, 2];
const sheet = new Uint32Array((OFF.length * (S + G)) * (rows.length * (S + G))).fill(0xff505050);
const wide = OFF.length * (S + G);
rows.forEach(([name, on, side, mine], r) => {
  const p = page(on, N, M - 0.01, planted);
  const { root, rails, cycle } = p.state.cosmos;
  // (The heaviest hole that stands alone; and the largest galaxy that is lit and not on its way into one.)
  const near = (d, span) => d - span * Math.round(d / span);
  const apart = (a, b) => Math.hypot(near(rails.holeX[a] - rails.holeX[b], 1), near(rails.holeY[a] - rails.holeY[b], 0.5));
  p.go(M - 0.005, null);
  const all = [...rails.holeMass].map((m, k) => k).filter((k) => rails.holeMass[k] > 0);
  const lone = all.filter((k) => all.every((q) => q === k || apart(k, q) > 0.03)).sort((a, b) => rails.holeMass[b] - rails.holeMass[a])[opt('hole', 0)];
  OFF.forEach((off, c) => {
    for (let q = 0; q < 3; q += 1) {
      const cam = { x: rails.holeX[lone], y: rails.holeY[lone], z: ZOOM };
      const clock = p.own.clock;
      root.cam = { ...cam, x: cam.x - Math.floor(cam.x), y: cam.y - Math.floor(cam.y / 0.5) * 0.5, lift: 0 };
      root.camTo = { ...root.cam };
      root.roamed = true;
      clock.now = p.own.moment(N, (M + (c * 3 + q) / 300) / 60, 10);
      p.own.V.surveyEngine.step(p.state, p.values, p.env);
      // (Discs in map's widths: read from the picture's own hole once it is known.)
      if (p.disc === undefined) {
        const { discOf } = p.own.lib('cyclical/rim-look.ts');
        // (The holes lie lowest of all: their zoom is less than the view's.)
        const { refocus, LIFT } = p.own.lib('cyclical/lift.ts');
        p.low = refocus(ZOOM, 0, LIFT.floor);
        const s = Math.max(w, h / 0.5) * p.low * p.own.spreadAt(M / 60);
        p.disc = p.map.LAST.ask !== null && on ? p.map.LAST.ask.disc(rails.holeMass[lone], 1) / p.map.LAST.ask.s : discOf(rails.holeMass[lone], s / p.own.spreadAt(M / 60), h) / s;
      }
      const G0 = opt('galaxy', -1);
      if (p.gal === undefined) {
        const { traitsOf, smudgeRadius } = p.own.lib('cyclical/sim.ts');
        const list = Array.from(traitsOf(cycle), (v) => smudgeRadius(ZOOM, v));
        const { holes, who } = p.map.catchesOf(cycle);
        let best = -1;
        for (let i = 0; i < cycle.matter.n; i += 1) if (rails.matterIn[i] === 0 && (who[i] === holes[lone]) === (mine === true) && rails.f > cycle.ignite[i] + 0.02 && cycle.swallow[i] > rails.f + 0.08 && (best < 0 || list[i] > list[best])) best = i;
        p.gal = G0 >= 0 ? G0 : best;
      }
      const cells = p.disc * Math.max(w, h / 0.5) * p.low * p.own.spreadAt(M / 60);
      const { liftsOf, heightOf, openAt } = p.own.lib('cyclical/lift.ts');
      const high = heightOf(ZOOM, 0);
      const off0 = Math.max(high - openAt(high) * liftsOf(cycle).holes[lone], side < 0 ? opt('depth', 6) * p.disc + 0.03 : 0);
      globalThis.PLANT = { dot: p.gal, x: w / 2 + off * cells * 0.5, y: h / 2 - off * cells * 0.87, zoom: 1 / (off0 + side * opt('depth', 6) * p.disc) };
      p.px.fill(0);
      p.own.V.surveyEngine.render(p.state, p.values, p.px, p.own.palette, p.env);
    }
    for (let y = 0; y < S; y += 1) for (let x = 0; x < S; x += 1) sheet[(r * (S + G) + y) * wide + c * (S + G) + x] = p.px[((h - S) / 2 + y | 0) * w + ((w - S) / 2 | 0) + x] || p.ground;
  });
  console.log(`${name}: hole ${lone}, galaxy ${p.gal}, a disc is ${(p.disc * 1000).toFixed(3)} thousandths of the map; holes shown ${on ? p.map.LAST.shown.flatMap((s) => s.discs).filter((d) => d.x > 0 && d.x < w && d.y > 0 && d.y < h).map((d) => `${d.x.toFixed(0)},${d.y.toFixed(0)} r${d.r.toFixed(1)}`).join(' ') : ''}`);
});
png(args[0], sheet, wide, rows.length * (S + G), BY);
