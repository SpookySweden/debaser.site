// THE HOUR'S CHOOSER ASKS WHAT STANDS BEFORE ONE'S EYES (FEEDBACK.md, 26 December, 01:52Z, 3), the same for both sides of the comparison: node Temp/bones-day/7-near.cjs <a copy of claude/land-for-all>
// It puts Temp/land-for-all/near.cjs there (this file) and one call into its choose.cjs, each text found exactly once. REFUSED is a bank: on a river over NEAR_WIDE metres wide (it was 40 till great rivers had banks of their own; now none is too wide); where the ground, METRE's own, stands before the view; that lies in a gutter; or of which less than six tenths before one's feet are lit at the hour it is drawn.
// COUNTED is the land close by: how much it rises and falls within 3 km, up to 1.5 marks at 450 m. (No more than half wood from 160 m: the chooser has that already.)
const R = 6371000, WIDE = +(process.env.NEAR_WIDE ?? 1e9);
function near(l, land, b, sunOf) {
  const X = require('../world-ladder/lib.cjs'), M = require('../metre/lib.cjs'), len = (v) => Math.hypot(...v), frame = (q) => { const m = Math.hypot(q[0], q[2]), e = [q[2] / m, 0, -q[0] / m]; return [e, [q[1] * e[2], q[2] * e[0] - q[0] * e[2], -q[1] * e[0]]]; }, [e, n] = frame(b.at), at = (x, y) => { const v = b.at.map((c, k) => c + (x * e[k] + y * n[k]) / R), m = len(v); return v.map((c) => c / m); };
  if (2 * b.half > WIDE) return { no: 'wide' };
  const metre = (x, y) => { const v = at(x, y), id = l.ball.pieceAt(8, ...v), [u, w] = M.within(l, id, v); return l.READ.groundAt(M.metre(l, land, id), u, w); }, high = (x, y, far) => (far < 60 ? metre(x, y) : X.heightAt(l, land, far < 300 ? 7 : far < 3000 ? 6 : 5, at(x, y)));
  // A HEAP: in the 74 degrees one sees, two of seven ways or more in which ground within 40 m stands 5 degrees over the eye.
  let shut = 0; for (const a of [-0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6]) for (const d of [2, 4, 7, 12, 20, 38]) if ((metre(d * Math.cos(b.yaw + a), d * Math.sin(b.yaw + a)) - b.height - 1.7) / d > 0.09) { shut += 1; break; } if (shut >= 2) return { no: 'heap' };
  // A GUTTER: six and fourteen metres behind the bank's edge the ground stands over 4 m higher, or thirty metres off it lies under the bank by over 2.
  const d3 = b.river.map((v, k) => v - b.at[k]), rx = R * (d3[0] * e[0] + d3[1] * e[1] + d3[2] * e[2]), ry = R * (d3[0] * n[0] + d3[1] * n[1] + d3[2] * n[2]), m = Math.hypot(rx, ry) || 1, back = (d) => metre((-rx / m) * d, (-ry / m) * d) - b.height; if (Math.max(back(6), back(14)) > 4 || back(30) < -2) return { no: 'gutter' };
  const s = sunOf(b), az = (s.az * Math.PI) / 180, up = Math.tan((s.high * Math.PI) / 180); let lit = 0, all = 0; for (const a of [-0.45, -0.15, 0.15, 0.45]) for (const d of [4, 9, 20, 45]) { const x = Math.cos(b.yaw + a) * d, y = Math.sin(b.yaw + a) * d, z = metre(x, y) + 0.3; let sun = 1; for (let far = 6; far < 6000; far *= 1.15) if (high(x + Math.sin(az) * far, y + Math.cos(az) * far, far) > z + up * far) { sun = 0; break; } lit += sun; all += 1; } if (lit < 0.6 * all) return { no: 'dark' };
  let lo = 1e9, hi = -1e9; for (let y = -12; y <= 12; y += 1) for (let x = -12; x <= 12; x += 1) { if (Math.hypot(x, y) > 12) continue; const z = X.heightAt(l, land, 5, at(250 * x, 250 * y)); lo = Math.min(lo, z); hi = Math.max(hi, z); } return { rises: Math.round(hi - lo), lit: +(lit / all).toFixed(2), shut };
}
module.exports = { near };
if (require.main === module) {
  const fs = require('node:fs'), path = require('node:path'), D = path.join(process.argv[2], 'Temp/land-for-all'), f = path.join(D, 'choose.cjs'); let t = fs.readFileSync(f, 'utf8'); fs.copyFileSync(__filename, path.join(D, 'near.cjs'));
  for (const [a, b] of [
    ["for (const b of Q.bank(l, land, v.q, { tries: 3, plain }).slice(0, 1)) { const t = lightAt(ways, b.at);", "for (const b of Q.bank(l, land, v.q, { tries: 5, plain })) { if (mine.length > had) break; const t = lightAt(ways, b.at);"],
    ["tried.push(v.q);\n", "tried.push(v.q); const had = mine.length;\n"],
    ["Object.assign(b, { sight: Q.sight(l, land, b), day: t.day, dim: t.dim, wood: w });", "const by = require('./near.cjs').near(l, land, b, (q) => require('./ready.cjs').moment(K, o.g, o.w, q, minutes)); if (by.no) { refused[by.no] = (refused[by.no] ?? 0) + 1; continue; } Object.assign(b, { sight: Q.sight(l, land, b), day: t.day, dim: t.dim, wood: w, near: by });"],
    ["+ 0.5 * (1 - 2 * w); mine.push(b);", "+ 0.5 * (1 - 2 * w) + 1.5 * Math.min(1, by.rises / 450); mine.push(b);"],
    ["out = []; let woody = 0;", "out = [], refused = {}; let woody = 0;"],
    ["return one ? { ...one, woody } : { wrong: `no bank (${woody} places in too much wood)` };", "return one ? { ...one, woody, refused } : { wrong: `no bank (${woody} places in too much wood, ${JSON.stringify(refused)})` };"],
    ["wood ${(b.wood * 100).toFixed(0)} in 100 from 160 m,", "within 3 km ${b.near.rises} m, lit ${b.near.lit}, refused ${JSON.stringify(b.refused)}, wood ${(b.wood * 100).toFixed(0)} in 100 from 160 m,"],
  ]) { if (t.split(a).length !== 2) throw new Error(`not found once: ${a.slice(0, 70)}`); t = t.replace(a, () => b); }
  fs.writeFileSync(f, t); console.log('the chooser looks before its feet:', f);
}
