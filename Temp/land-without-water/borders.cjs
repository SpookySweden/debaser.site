// HOW STRAIGHT THE BORDERS BETWEEN TWO KINDS OF GROUND ARE, on the picture: of pictures made with KINDS=1 (roll.cjs, stops.cjs) every border is walked; each stretch 40 cells long from end to end is asked how far it strays from the straight.
// node Temp/land-without-water/borders.cjs <folder of pictures or one picture> [every nth] [from] [to]     Module: { classes, borders }
const fs = require('node:fs'), path = require('node:path'), sharp = require('sharp');
const FLAT = [[200, 60, 60], [60, 200, 60], [60, 60, 200], [200, 200, 60], [60, 200, 200], [200, 60, 200], [220, 130, 60]], NAMES = ['dust', 'high', 'flood', 'ray', 'frost', 'rock', 'gorge'], LONG = 40, WANT = 4;
/** A cell's kind by its hue, 255 for the sky. */
function classes(px, w, h, ch = 4) { const out = new Uint8Array(w * h).fill(255); for (let k = 0; k < w * h; k += 1) { const c = [px[k * ch], px[k * ch + 1], px[k * ch + 2]], top = Math.max(...c); if (top < 48 || top - Math.min(...c) < 0.25 * top) continue; let most = 9e9; FLAT.forEach((f, n) => { const m = Math.max(...f), d = f.reduce((s, v, i) => s + (v / m - c[i] / top) ** 2, 0); if (d < most) { most = d; out[k] = n; } }); } return out; }
/** Every border walked from fork to fork: for each stretch how far it strays (cells), which two kinds, where. */
function borders(kind, w, h, skip = () => false) {
  // (What stands alone, up to eight cells, is no border: it goes into what lies round it.)
  { const seen = new Uint8Array(w * h); for (let s = 0; s < w * h; s += 1) { if (seen[s]) continue; const mine = [s]; seen[s] = 1; let to = 255; for (let q = 0; q < mine.length; q += 1) { const c = mine[q], x = c % w; for (const o of [x > 0 ? c - 1 : -1, x < w - 1 ? c + 1 : -1, c - w, c + w]) { if (o < 0 || o >= w * h) continue; if (kind[o] !== kind[s]) { to = kind[o]; continue; } if (!seen[o]) { seen[o] = 1; mine.push(o); } } } if (mine.length <= 8) for (const c of mine) kind[c] = to; } }
  const W = w + 1, ways = new Map(), add = (a, b, p) => { for (const [s, t] of [[a, b], [b, a]]) { if (!ways.has(s)) ways.set(s, []); ways.get(s).push([t, p]); } }, pair = (a, b) => (a === 255 || b === 255 || a === b ? -1 : Math.min(a, b) * 8 + Math.max(a, b));
  for (let y = 1; y < h - 1; y += 1) for (let x = 1; x < w - 1; x += 1) { const k = y * w + x; if (skip(x, y)) continue; const r = pair(kind[k], kind[k + 1]), d = pair(kind[k], kind[k + w]); if (r >= 0) add(y * W + x + 1, (y + 1) * W + x + 1, r); if (d >= 0) add((y + 1) * W + x, (y + 1) * W + x + 1, d); }
  const done = new Set(), id = (a, b) => (a < b ? a * W * (h + 1) + b : b * W * (h + 1) + a), out = [];
  const walk = (from, first) => { const line = [from]; let at = from, next = first; const p = first[1]; for (;;) { done.add(id(at, next[0])); const was = at; at = next[0]; line.push(at); const on = ways.get(at); if (on.length !== 2) break; const go = on.find((o) => o[0] !== was); if (!go || go[1] !== p || done.has(id(at, go[0]))) break; next = go; } return { p, line }; };
  const chains = []; for (const [v, on] of ways) if (on.length !== 2) for (const o of on) if (!done.has(id(v, o[0]))) chains.push(walk(v, o)); for (const [v, on] of ways) for (const o of on) if (!done.has(id(v, o[0]))) chains.push(walk(v, o));
  for (const { p, line } of chains) { const X = line.map((v) => v % W), Y = line.map((v) => Math.floor(v / W)); for (let a = 0; a < line.length; a += 10) { let b = a + LONG; while (b < line.length && Math.hypot(X[b] - X[a], Y[b] - Y[a]) < LONG) b += 1; if (b >= line.length) break; const dx = X[b] - X[a], dy = Y[b] - Y[a], l = Math.hypot(dx, dy); let off = 0; for (let k = a; k <= b; k += 1) off = Math.max(off, Math.abs((X[k] - X[a]) * dy - (Y[k] - Y[a]) * dx) / l); out.push({ off, p, x: X[a], y: Y[a], x1: X[b], y1: Y[b] }); } }
  return out;
}
const pairName = (p) => `${NAMES[p >> 3]}-${NAMES[p & 7]}`;
module.exports = { classes, borders, pairName, WANT, NAMES };
if (require.main === module) (async () => {
  const [at, every = '15', from = '0', to = '1e9'] = process.argv.slice(2), files = fs.statSync(at).isDirectory() ? fs.readdirSync(at).filter((f) => f.endsWith('.png')).sort().filter((_, k) => k % +every === 0 && k >= +from && k <= +to).map((f) => path.join(at, f)) : [at]; let all = 0, good = 0; const by = {};
  for (const f of files) { const { data, info } = await sharp(f).ensureAlpha().raw().toBuffer({ resolveWithObject: true }), L = borders(classes(data, info.width, info.height), info.width, info.height); if (L.length === 0) continue; const ok = L.filter((o) => o.off >= WANT).length; all += L.length; good += ok; const mine = {}; for (const o of L) { const n = pairName(o.p); (mine[n] ??= []).push(o); (by[n] ??= [0, 0])[0] += 1; if (o.off >= WANT) by[n][1] += 1; }
    console.log(path.basename(f), `${ok} of ${L.length}`, Object.entries(mine).sort((a, b) => b[1].length - a[1].length).slice(0, 4).map(([n, l]) => `${n} ${l.filter((o) => o.off >= WANT).length}/${l.length} (${[...l].map((o) => o.off).sort((a, b) => a - b)[l.length >> 1].toFixed(1)})`).join('; ')); }
  console.log('ALL', `${good} of ${all}, ${((100 * good) / Math.max(1, all)).toFixed(0)} in 100`, Object.entries(by).map(([n, [a, b]]) => `${n} ${b}/${a}`).join('; '));
})();
