/*
 * The film's way in from THE WHOLE to the map: node Temp/WHOLE/film-out.cjs <out folder> [--part 0 --parts 2] [--only 0,100] [--chart <file>] (needed before picture 156)
 * The chart's own width is not known; it is drawn as if about 860 billion light-years round (the least it can be), so what can be seen is a ninth of it.
 */
'use strict';
const path = require('node:path');
const { png } = require('../THE-VIEW/load.cjs'), B = require('./fabric.cjs'), P = require('./paint.cjs'), Far = require('./far.cjs'), { FILM, ease } = require('./film.cjs');
const CHART = { span: 2.7, ly: 860e9, x: -0.62, y: 0.12 }, BALL = 92;
/** Map widths across the picture at `k`, once the chart is left. */
const slow = (t) => { const v = Math.max(0, Math.min(1, t)); return v < 0.12 ? (v * v) / 0.24 / 0.82 : v < 0.76 ? (v - 0.06) / 0.82 : 1 - ((1 - v) * (1 - v)) / 0.48 / 0.82; };
const zoomAt = (k) => (CHART.ly / FILM.ly / BALL) ** ease((k - FILM.whole) / (FILM.sight - FILM.whole));
const spanOut = (k) => (k < FILM.out ? CHART.ly / FILM.ly / zoomAt(k) : BALL * (FILM.from / BALL) ** slow((k - FILM.out) / (FILM.near - FILM.out)));
module.exports = { spanOut };
if (require.main !== module) return;
const opt = (name, or) => { const i = process.argv.indexOf(`--${name}`); return i === -1 ? or : process.argv[i + 1]; };
const out = process.argv[2], part = Number(opt('part', 0)), parts = Number(opt('parts', 1)), { w, h, minute } = FILM, cycle = B.R.makeCycle(0, 456), ground = P.GROUNDS.signal, only = opt('only', '');
const wanted = only ? only.split(',').map(Number) : Array.from({ length: FILM.map }, (_, k) => k).filter((k) => k % parts === part && k >= Number(opt('from', 0)) && k < Number(opt('to', FILM.map)));
const o = Far.outward(cycle, minute), scale = Far.scales(o, w, h), first = Math.min(...wanted), chart = first < FILM.sight ? require(path.resolve(opt('chart', ''))).whole(cycle, minute) : null; // (`--chart`: a file of its own, not kept here)
const chartAt = (span, cx, cy) => P.cellsOf(Far.dressed(B.lay(chart.dots, chart.what, w * 2, h * 2, { cx, cy, span, side: chart.side, sideY: chart.side / 2, open: true, flat: true })), w, h);
const still = chart ? P.scaleOf(chartAt(CHART.span, 0, 0)) : null; let opening = null;
for (const k of wanted) {
  const span = spanOut(k); let px;
  const a = ease((k - FILM.whole - 14) / (FILM.sight - FILM.whole - 40));
  if (k < FILM.sight && a < 1) {
    if (k < FILM.whole && opening) px = opening; else { const z = zoomAt(k), s = CHART.span / z, t = 1 - (1 / z - BALL * FILM.ly / CHART.ly) / (1 - BALL * FILM.ly / CHART.ly); px = P.paint(chartAt(s, CHART.x * t, CHART.y * t), 'left', ground, { at: still }); if (k < FILM.whole) opening = px; }
  }
  if (a > 0) {
    // (All that can be seen: the cloth in the ball alone. What is beyond it goes out.)
    const wide = Math.max(span, 0.8), ball = P.paint(o.see(wide, 0, 0, w, h), 'left', ground, { at: scale(wide) }); if (span > 14) Far.ball(ball, span, 0, 0, w, h, ground);
    if (!px) px = ball; else { const mix = new Uint32Array(px.length); for (let i = 0; i < mix.length; i += 1) { let v = 0; for (let q = 0; q < 3; q += 1) { const c = (px[i] >>> (q * 8)) & 255, b = (ball[i] >>> (q * 8)) & 255, g = ground[q]; v |= Math.round(Math.max(g + (c - g) * (1 - a), g + (b - g) * Math.min(1, a * 1.6))) << (q * 8); } mix[i] = ((255 << 24) | v) >>> 0; } px = mix; }
  }
  png(path.join(out, `o-${String(k).padStart(4, '0')}.png`), px, w, h, 1);
}
console.log('done');
