/*
 * THE RINGS WHILE ROLLING: two pages of one universe, every picture of both at the same moment from the same place: with the tiny rings carried along while the view moves (`TINY.rolls`), and worked out anew in every picture.
 *   node Temp/black-holes/rolls.cjs rest <universe> <minute>    every picture of a view that stands, before and after a roll, is the same to the cell; and the same with a planted fault, which has to be seen
 *   node Temp/black-holes/rolls.cjs strip <universe> <minute> <out folder>    six pictures while rolling, every ring anew above, carried along below; and how much changes from one picture to the next in either
 */
'use strict';
const { mkdirSync } = require('node:fs');
const path = require('node:path');
const { page, fold, png, w, h } = require('./kit.cjs');
const [what, N, M] = [process.argv[2], Number(process.argv[3]), Number(process.argv[4])];
const soft = (v) => { const u = Math.min(1, Math.max(0, v)); return u * u * (3 - 2 * u); };
const near = (d, span) => d - span * Math.round(d / span);
const PLANT = ['still && kept.before === null ? kept', 'still ? kept'];
const both = (planted = null) => [true, false].map((rolls) => {
  const p = page(true, N, M - 0.2, rolls ? planted : null);
  p.own.lib('cyclical/one-hole-map.ts').TINY.rolls = rolls;
  return p;
});
const apart = (a, b) => { let n = 0; for (let i = 0; i < w * h; i += 1) if (a[i] !== b[i]) n += 1; return n; };
const heaviest = ({ state }) => { const { rails } = state.cosmos; let best = 0; for (let k = 0; k < rails.holeMass.length; k += 1) if (rails.holeMass[k] > rails.holeMass[best]) best = k; return best; };

if (what === 'rest') {
  for (const planted of [false, true]) {
    const pages = both(planted ? (file, source) => {
      if (!/one-hole-map\.ts$/.test(file)) return source;
      if (source.split(PLANT[0]).length !== 2) throw new Error('the plant has lost its line');
      return source.replace(PLANT[0], PLANT[1]);
    } : null);
    const k = heaviest(pages[0]);
    const { rails } = pages[0].state.cosmos;
    const HOME = 1 / pages[0].own.spreadAt(M / 60);
    // (Where it was, not where it is: a camera that goes along with a hole never stands.)
    const [x, y] = [fold(rails.holeX[k], 1), fold(rails.holeY[k], 0.5)];
    const at = (z) => ({ x, y, z });
    let [m, rest, rolled, pictures, rolling] = [M, 0, 0, 0, 0];
    const worst = [];
    const draw = (cam, stands) => {
      m += 1 / 600;
      const d = apart(...pages.map((p) => p.go(m, cam)));
      if (stands) { rest += d; pictures += 1; if (d > 0) worst.push(`${cam.z.toFixed(2)}: ${d}`); } else { rolled += d; rolling += 1; }
    };
    let from = HOME;
    // (The whole map, one and a half, 2 and 5 times as near, and home: a third of a second's roll between, and then it stands. And a leap, from a view that stood.)
    for (const z of [HOME, HOME * 1.5, 2, 5, 2, HOME]) {
      for (let q = 1; q < 20; q += 1) draw(at(from * (z / from) ** soft(q / 20)), false);
      draw(at(z), false);
      for (let q = 0; q < 25; q += 1) draw(at(z), true);
      from = z;
    }
    for (const z of [2, HOME, HOME * 1.02, HOME]) for (let q = 0; q < 8; q += 1) draw(at(z), true);
    console.log(`FLOWS rolls rest ${N} ${planted ? 'PLANTED ' : ''}: ${pictures} pictures of a view that stands, ${rest} cells are another${worst.length > 0 ? ` (${worst.slice(0, 5).join(', ')})` : ''}; while rolling ${(rolled / rolling).toFixed(0)} of ${w * h} a picture`);
    if (planted ? rest === 0 : rest !== 0) { console.log(`Error ${planted ? 'the planted fault was not seen' : 'another picture at rest'}`); process.exitCode = 1; }
    if (!planted && rolled === 0) { console.log('Error nothing was carried along'); process.exitCode = 1; }
  }
} else if (what === 'strip') {
  const out = process.argv[5];
  mkdirSync(out, { recursive: true });
  const pages = both();
  const k = heaviest(pages[0]);
  const { rails: r } = pages[0].state.cosmos;
  const HOME = 1 / pages[0].own.spreadAt(M / 60);
  const was = [null, null];
  const change = [0, 0];
  let [n, d] = [0, 0];
  const shots = [];
  // (The fullest two of the tiny rings well inside the picture as the roll begins: followed through it.)
  let follow = [];
  const places = [];
  // (The ride of `cost.cjs`: three seconds in, from the whole map to seven times as near.)
  for (let q = 0; q < 200; q += 1) {
    const way = soft((q / 60 - 0.2) / 3);
    const by = soft(way * 2.2);
    const cam = { x: fold(0.5 + near(r.holeX[k] - 0.5, 1) * by, 1), y: fold(0.25 + near(r.holeY[k] - 0.25, 0.5) * by, 0.5), z: HOME * (7 / HOME) ** way };
    const pics = pages.map((p) => p.go(M + q / 600, cam));
    if (q > 14) {
      pics.forEach((px, side) => { change[side] += apart(px, was[side]); });
      d += apart(...pics);
      n += 1;
    }
    pics.forEach((px, side) => { was[side] = px.slice(); });
    const { shown } = pages[0].map.LAST;
    if (q === 24) {
      const inside = ({ x, y }) => x > w * 0.25 && x < w * 0.75 && y > h * 0.25 && y < h * 0.75;
      follow = shown.filter((o) => o.then !== undefined && inside(o.discs[0])).map((o) => [o.id, pages[0].map.tinyDots(pages[0].state.cosmos.cycle, o.id)?.n ?? 0]).sort((a, b) => b[1] - a[1]).slice(0, 2);
      console.log(`FLOWS strip follows ${follow.map(([id, dots]) => `ring ${id} (${dots} dots)`).join(', ')}`);
    }
    if ([28, 34, 40, 46, 52, 58].includes(q)) places.push(follow.map(([id]) => { const o = shown.find((one) => one.id === id); return o === undefined ? null : { ...o.discs[0], pics: pics.map((px) => px.slice()) }; }));
    if ([40, 55, 70, 80, 90, 100].includes(q)) { shots.push(pics.map((px) => px.slice())); console.log(`FLOWS strip picture ${q}: zoom ${cam.z.toFixed(2)}, ${apart(...pics)} cells are another, ${pages.map((p) => p.map.tiniesWorked(p.state.cosmos.cycle)).join(' and ')} rings worked out`); }
  }
  console.log(`FLOWS strip ${N}: ${n} pictures; from one to the next ${change.map((c) => (c / n).toFixed(0)).join(' cells change with the rings carried, ')} with every ring anew; the two are ${(d / n).toFixed(0)} apart`);
  // All of it, six across, each cell a dot; and the middle third of each, three times as large, in two rows of three for either way.
  const wide = 6 * (w + 4);
  const all = new Uint32Array(wide * 2 * (h + 4)).fill(0xff505050);
  const [cw, ch, by] = [200, 108, 3];
  const big = new Uint32Array(3 * (cw * by + 6) * 4 * (ch * by + 6)).fill(0xff505050);
  shots.forEach((pair, s) => [1, 0].forEach((side, row) => {
    const px = pair[side];
    for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) all[(row * (h + 4) + y) * wide + s * (w + 4) + x] = px[y * w + x] || pages[0].ground;
    const [x0, y0] = [(s % 3) * (cw * by + 6), (Math.floor(s / 3) * 2 + row) * (ch * by + 6)];
    for (let y = 0; y < ch * by; y += 1) for (let x = 0; x < cw * by; x += 1) big[(y0 + y) * 3 * (cw * by + 6) + x0 + x] = px[(108 + Math.floor(y / by)) * w + 200 + Math.floor(x / by)] || pages[0].ground;
  }));
  const [fw, fh, fb] = [60, 44, 5];
  const line = 6 * (fw * fb + 4);
  follow.forEach(([id], f) => {
    const rings = new Uint32Array(line * 2 * (fh * fb + 4)).fill(0xff505050);
    places.forEach((of, s) => {
      if (of[f] === null) return;
      const { x: cx, y: cy, r: half, pics } = of[f];
      console.log(`FLOWS strip ring ${id}, picture ${s + 1}: half width ${half.toFixed(2)} at ${cx.toFixed(0)},${cy.toFixed(0)}`);
      [1, 0].forEach((side, row) => {
        for (let y = 0; y < fh * fb; y += 1) for (let x = 0; x < fw * fb; x += 1) {
          const [a, b] = [Math.floor(cx) - fw / 2 + Math.floor(x / fb), Math.floor(cy) - fh / 2 + Math.floor(y / fb)];
          rings[(row * (fh * fb + 4) + y) * line + s * (fw * fb + 4) + x] = a < 0 || b < 0 || a >= w || b >= h ? 0xff202020 : pics[side][b * w + a] || pages[0].ground;
        }
      });
    });
    png(path.join(out, `strip-${N}-ring-${f + 1}.png`), rings, line, 2 * (fh * fb + 4), 1);
  });
  png(path.join(out, `strip-${N}.png`), all, wide, 2 * (h + 4), 1);
  png(path.join(out, `strip-${N}-near.png`), big, 3 * (cw * by + 6), 4 * (ch * by + 6), 1);
}
