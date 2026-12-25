/*
 * THE LAST GULF, what pops: the road ridden in and out as a hand rolls it (a roll every 8 pictures, 30 a second), every picture laid beside the one before.
 *   node Temp/last-gulf/pops.cjs [--kind spiral] [--nth 3] [--off] [--from 1] [--to 74] [--save <folder>: the worst pictures and the ones before them]
 * A POINT pops when a star-like cell (much brighter than those round it) is there with nothing at least a third as bright where it can have come from: anywhere along the way out from the hole that a thing
 * at any distance may have moved, two cells to a side. (And the other way about: one that is gone.) A PATCH pops when a square of 12 cells changes its mean light by more than a tenth of all there is in one picture.
 */
const { K, begin } = require('./road.cjs');
const opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; };
const p = begin({ on: !process.argv.includes('--off'), kind: opt('kind', 'spiral'), nth: +opt('nth', 3), clouds: true }), { w, h } = p, from = +opt('from', 1), to = +opt('to', 74), save = opt('save');
const lightOf = (px) => { const l = new Float32Array(w * h); for (let i = 0; i < l.length; i += 1) l[i] = px[i] === 0 ? 0 : ((px[i] & 255) + ((px[i] >>> 8) & 255) + ((px[i] >>> 16) & 255)) / 765; return l; };
const stars = (l) => { const out = []; for (let y = 2; y < h - 2; y += 1) for (let x = 2; x < w - 2; x += 1) { const i = y * w + x, v = l[i]; if (v < 0.3) continue; let s = 0; for (let b = -2; b <= 2; b += 1) for (let a = -2; a <= 2; a += 1) if (a || b) s += l[i + b * w + a]; if (v - s / 24 > 0.25) out.push([x, y, v]); } return out; };
/** Stars of `a` with nothing in `b` they can have come from (`s`: how many times nearer). */
const lost = (a, b, s, hole) => a.filter(([x, y, v]) => { for (let k = 0; k <= 4.001; k += 0.25) { const by = 1 / (1 + (s - 1) * k), cx = hole.x + (x - hole.x) * by, cy = hole.y + (y - hole.y) * by; if (cx < 3 || cy < 3 || cx > w - 4 || cy > h - 4) return false; for (let q = -2; q <= 2; q += 1) for (let r = -2; r <= 2; r += 1) if (b[Math.round(cy + q) * w + Math.round(cx + r)] > v / 3) return false; } return true; });
const patches = (a, b) => { let n = 0; for (let y = 0; y + 12 <= h; y += 12) for (let x = 0; x + 12 <= w; x += 12) { let d = 0; for (let j = 0; j < 12; j += 1) for (let i = 0; i < 12; i += 1) d += a[(y + j) * w + x + i] - b[(y + j) * w + x + i]; if (Math.abs(d) / 144 > 0.1) n += 1; } return n; };
let was = null, off = 0, hole = null, wasPx = null; const all = [];
const picture = (r, way) => { p.step(2); p.draw(); const l = lightOf(p.px), d = p.ly(), c = K.heartCell(p); if (was !== null) { const s = Math.max(0.5, Math.min(2, off / d)), come = lost(stars(l), was, s, c), gone = lost(stars(was), l, 1 / s, hole); all.push({ r, way, d, come: come.length, gone: gone.length, patches: patches(l, was), px: save ? [wasPx, p.px.slice()] : null }); } was = l; off = d; hole = c; if (save) wasPx = p.px.slice(); };
const aim = () => { const c = K.heartCell(p); p.env.pointer = { x: Math.round(c.x), y: Math.round(c.y), down: false }; };
for (let r = 1; r < from; r += 1) { aim(); p.act('wheel-in'); p.step(3); }
for (const way of ['in', 'out']) for (let r = from; r <= to; r += 1) { aim(); p.act(`wheel-${way}`); for (let k = 0; k < 8; k += 1) picture(way === 'in' ? r : to + from - r, way); }
const sum = (k) => all.reduce((s, x) => s + x[k], 0), top = (k) => [...all].sort((a, b) => b[k] - a[k]).slice(0, 4).map((x) => `${x[k]} (${x.way}, roll ${x.r}, ${x.d.toPrecision(3)} ly)`).join(', ');
console.log(`${process.argv.slice(2).join(' ')}: ${all.length} pictures\n  points come ${sum('come')}, gone ${sum('gone')}: ${((sum('come') + sum('gone')) / all.length).toFixed(2)} a picture; most at once: ${top('come')}; gone ${top('gone')}\n  patches ${sum('patches')}; most ${top('patches')}`);
if (save) { require('node:fs').mkdirSync(save, { recursive: true }); const pick = [...all].sort((a, b) => b.come + b.gone + b.patches * 5 - a.come - a.gone - a.patches * 5).slice(0, 6); pick.forEach((x, n) => { K.png(`${save}/pop-${n}.png`, p, x.px, 2, 2); console.log(`  pop-${n}: ${x.way}, roll ${x.r}: come ${x.come}, gone ${x.gone}, patches ${x.patches}`); }); }
