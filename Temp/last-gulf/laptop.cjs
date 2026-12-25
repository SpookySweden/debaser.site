/*
 * THE LAST GULF, how long a picture takes along the whole road: today (switch off) and with it, in turn in ONE run. For the laptop, alone, nothing else running.
 *   node Temp/last-gulf/laptop.cjs [--kind spiral] [--nth 3] [--wide 480 --high 258] [--every 3] [--n 40]
 * (The clouds' helper is a thread of its own on the site; here its work is done between two pictures and not counted.)
 * For every so many-th roll: ms, middle / one in twenty / worst, today then new; at the end the worst middles, and how many pictures were over 16.7.
 */
const { ms, begin, roll } = require('./road.cjs');
const opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; };
const how = { kind: opt('kind', 'spiral'), nth: +opt('nth', 3), w: +opt('wide', 384), h: +opt('high', 216), clouds: true }, every = +opt('every', 3), n = +opt('n', 40);
const both = [begin({ ...how, on: false }), begin({ ...how, on: true })];
// (Warm: the engine makes its code fast first.)
for (const p of both) for (let k = 0; k < 60; k += 1) { p.step(); p.draw(); }
const all = [[], []], mids = [[], []];
for (let r = 1; r <= 87; r += 1) {
  for (const p of both) { roll(p); p.draw(); }
  if (r === 87 && both.some((p) => p.ly() > 0.001)) throw new Error('never got to the hole');
  if (r % every) continue;
  for (const p of both) for (let k = 0; k < 12; k += 1) { p.step(); p.draw(); }
  const took = [[], []];
  for (let k = 0; k < n; k += 1) for (const q of k % 2 ? [1, 0] : [0, 1]) { const p = both[q]; took[q].push(ms(() => { p.alone(); p.draw(); })); p.hand(); }
  const say = took.map((l, q) => { l.sort((a, b) => a - b); all[q].push(...l); mids[q].push(l[n >> 1]); return [l[n >> 1], l[Math.floor(n * 0.95)], l[n - 1]].map((v) => v.toFixed(1)).join(' / '); });
  console.log(`roll ${String(r).padStart(2)}  ${both[1].ly().toPrecision(3).padStart(9)} ly   today ${say[0].padEnd(20)} new ${say[1]}`);
}
all.forEach((l, q) => { l.sort((a, b) => a - b); console.log(`${q ? 'new  ' : 'today'}: middle ${l[l.length >> 1].toFixed(1)}, one in twenty ${l[Math.floor(l.length * 0.95)].toFixed(1)}, worst middle of a roll ${Math.max(...mids[q]).toFixed(1)}, over 16.7: ${l.filter((v) => v > 16.7).length} of ${l.length}`); });
