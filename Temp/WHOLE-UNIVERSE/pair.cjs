/* eslint-disable */
/* THE FAIR PAIR to picture 26 (into the last light), by the road's own laws, at the minute, the share, the width and the place each of its four says: 1 from outside, 2 closer, 3 inside, its edge upright, 4 last of all. Two tries of 2 and 3, for an eye to choose.
   --slices 1: how thin a slice about the map's sheet has to be for threads with black between them, one map across, and how much of it is lit.
   node --max-old-space-size=14000 Temp/WHOLE-UNIVERSE/pair.cjs --file x.whole --out dir [--size 590x332] */
'use strict';
const fs = require('node:fs'), path = require('node:path'), zlib = require('node:zlib'), { site, opt, say } = require('../TRUE-WEB/kit.cjs'), O = require('./room.cjs');
const P = site('whole-points'), M = site('whole-matter'), L = site('whole-laws'), G = site('whole-grains'), V = site('whole-road'), E = site('one-dark'), R = site('rails'), I = site('whole-ink'), [W, H] = opt('size', '590x332').split('x').map(Number), out = opt('out', path.join(__dirname, 'pair')); fs.mkdirSync(out, { recursive: true });
const raw = zlib.gunzipSync(fs.readFileSync(opt('file', path.join(__dirname, 'shelf/3/674.whole')))), table = P.readTable(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)), matter = M.matterOf(table), { count, n } = matter; say('matter', count, 'dots');
const png = (name, px) => { const sharp = require('sharp'), b = Buffer.alloc(W * H * 3); let lit = 0; for (let i = 0; i < W * H; i++) { const v = px[i], [r, g, c] = [v & 255, (v >>> 8) & 255, (v >>> 16) & 255]; b[i * 3] = r; b[i * 3 + 1] = g; b[i * 3 + 2] = c; if (r + g + c > 60) lit++; } return sharp(b, { raw: { width: W, height: H, channels: 3 } }).resize(W * 3, H * 3, { kernel: 'nearest' }).png().toFile(path.join(out, name)).then(() => ((100 * lit) / (W * H)).toFixed(1)); };
const told = [], tell = (line) => { told.push(line); console.log('PAIR  ' + line); };
const clock = (m) => `${Math.floor(m)}:${String(Math.round((m % 1) * 60)).padStart(2, '0')}`;
(async () => {
  if (opt('slices', '0') === '1') {
    for (const wide of [1, 0.5]) for (const layer of [0.015, 0.03, 0.06, 0.12, 0.25]) for (const gain of [1, L.gainAt(layer)]) {
      const got = G.grainPicture(matter, { grown: 2 * R.movesAt(n, 24 / 60), eye: L.eyeAt([0, 0, 0], wide, 0, 0, W, H), w: W, h: H, lit: 1, left: 0.6, ground: [3, 7, 5], layer, gain: gain * I.usedTo(wide) });
      tell(`slice-${wide}-${layer}-${gain === 1 ? 'own' : 'gain'}.png: cycle ${n}, minute 24:00, ${wide} of a map across, square on the map's middle, matter shown ${layer} of a map before and behind the sheet, light x ${gain.toFixed(1)}: ${await png(`slice-${wide}-${layer}-${gain === 1 ? 'own' : 'gain'}.png`, got.px)} in 100 lit`);
    }
  }
  const CENTRE = E.CENTRES[n], LAST = E.lastOf(CENTRE), MIDDLES = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) MIDDLES.push([x, y, z]);
  const nearest = (p) => MIDDLES.map((m) => [Math.hypot(p[0] - m[0], p[1] - m[1], p[2] - m[2]), m]).sort((a, b) => a[0] - b[0])[0], off = (p) => nearest(p)[0], toDark = (p) => { const [d, m] = nearest(p); return m.map((v, c) => (v - p[c]) / d); };
  const draw = async (name, minute, road, more) => {
    const r = E.reachOf(E.takenBy(minute)), band = E.bandAt(r), eye = V.eyeOn({ ...road, at: road.at.map((v, c) => v + LAST[c]) }, W, H);
    const got = G.grainPicture(matter, { grown: 2 * R.movesAt(n, minute / 60), eye, w: W, h: H, lit: 0.1, left: 0.02, ground: [0, 0, 0], gain: I.usedTo(road.wide), dark: { at: MIDDLES.map((m) => m.map((v, c) => v + LAST[c])), r, band }, fine: 1.5 });
    tell(`${name}: cycle ${n}, minute ${clock(minute)}, ${(100 * E.takenBy(minute)).toFixed(0)} in 100 inside, ${road.wide.toFixed(3)} of a map across, the eye ${(road.wide * 1.29).toFixed(3)} maps off ${road.at.map((v) => v.toFixed(3)).join(', ')} (from the last place), turned ${road.turn.toFixed(2)}, tipped ${road.tip.toFixed(2)}; ${await png(name, got.px)} in 100 lit; ${more}`);
  };
  const at = (minute) => { const d = G.eyeDots(matter, 2 * R.movesAt(n, minute / 60), { at: LAST, cosTurn: 1, sinTurn: 0, cosTip: 1, sinTip: 0, far: 0, per: 1 }); return { d, r: E.reachOf(E.takenBy(minute)) }; };
  const spot = (d, i) => [d[i * 5], d[i * 5 + 1], d[i * 5 + 2]];
  /** The thickest places so far beyond the edge, well apart. */
  const places = ({ d, r }, from, to, fits, many) => { const found = []; for (let i = 0; i < count; i++) { const p = spot(d, i), o = off(p) - r; if (o < from || o > to) continue; const way = toDark(p); if (fits(way)) found.push([d[i * 5 + 3], p, way]); } found.sort((a, b) => b[0] - a[0]); const kept = []; for (const f of found) { if (kept.every((k) => Math.hypot(...k[1].map((v, c) => v - f[1][c])) > 0.25)) kept.push(f); if (kept.length === many) break; } return kept; };
  // (--late 1: only the ones chosen, again; and from outside about the last place, where there is still light: about the dark's own middle the round cut ends before the light begins, from 47:00 on.)
  if (opt('late', '0') === '1') {
    for (const [minute, name] of [[44, '44'], [46, '46'], [48, '48'], [49 + 53 / 60, '49-53'], [50.6, '50-36']]) await draw(`26-1-about-the-last-place-${name}.png`, minute, { at: [0, 0, 0], wide: 1.9 / 0.43, turn: 0.5, tip: 0.25 }, 'from outside, the last place in the middle');
    for (const [minute, name] of [[44, '44'], [46, '46'], [48, '48']]) await draw(`26-1-about-the-dark-${name}.png`, minute, { at: [1, 1, 1], wide: 1.9 / 0.43, turn: 0.5, tip: 0.25 }, "from outside, the dark's own middle in the middle");
    await draw('26-2-closer.png', 49 + 53 / 60, { at: [-0.215, 0.215, 0.394], wide: 0.5, turn: 0.91, tip: 0.67 }, 'looking into the dark, its edge 0.120 behind what one looks at');
    await draw('26-3-inside.png', 49, { at: [0.058, 0.886, 0.431], wide: 1 / 3, turn: -2.6, tip: 0 }, 'the dark to the left');
    for (const wide of [2.25, 1.2]) await draw(`26-4-last-of-all-${wide}.png`, 50.6, { at: [0, 0, 0], wide, turn: 4.71, tip: 0.2 }, 'the last place in the middle; what is left reaches 0.376 about it');
    fs.writeFileSync(path.join(out, 'perspective.txt'), told.join('\n'));
    return;
  }
  // 1: from outside, the whole 43 in 100 of the window wide. (Counted from the dark's own middle: it stands in the middle of the whole.)
  await draw('26-1-outside.png', 49 + 53 / 60, { at: [1, 1, 1], wide: 1.9 / 0.43, turn: 0.5, tip: 0.25 }, 'from outside, the dark\'s own middle in the middle');
  await draw('26-1-outside-other.png', 49 + 53 / 60, { at: [1, 1, 1], wide: 1.9 / 0.43, turn: 2.1, tip: -0.3 }, 'the same from another side');
  // 2: closer, the same minute, half a map across: threads with the dark behind them.
  const m2 = at(49 + 53 / 60); let k = 0;
  for (const [, p, way] of places(m2, 0.06, 0.16, (w) => Math.abs(w[1]) < 0.8, 3)) { k++; await draw(`26-2-closer-${k}.png`, 49 + 53 / 60, { at: p, wide: 0.5, turn: Math.atan2(-way[0], way[2]), tip: Math.asin(way[1]) }, `looking into the dark, its edge ${(off(p) - m2.r).toFixed(3)} behind what one looks at`); }
  // 3: inside, 49:00, a third of a map across, the edge upright a third of the window in from the left.
  const m3 = at(49), wide = 1 / 3; k = 0;
  for (const [, p, way] of places(m3, wide / 6 - 0.01, wide / 6 + 0.01, (w) => Math.abs(w[1]) < 0.15, 4)) { k++; await draw(`26-3-inside-${k}.png`, 49, { at: p, wide, turn: Math.atan2(-way[2], -way[0]), tip: 0 }, 'the dark to the left'); }
  // 4: last of all, 50:36, what is left about a third of the window.
  const m4 = at(50.6), left = Math.sqrt(3) - m4.r; const [knot] = places(m4, left * 0.3, 9, () => true, 1);
  for (const by of [3, 2]) await draw(`26-4-last-${by}.png`, 50.6, { at: knot[1], wide: Math.min(0.6, left * by), turn: 4.71, tip: 0.2 }, `what is left reaches ${left.toFixed(3)} about the last place`);
  fs.writeFileSync(path.join(out, 'perspective.txt'), told.join('\n'));
})().catch((e) => { console.error(e); process.exit(1); });
