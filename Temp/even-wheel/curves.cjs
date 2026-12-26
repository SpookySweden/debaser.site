/* The curves as one page: node Temp/even-wheel/curves.cjs <out.html> <title> <name=file.json>... : a row a stage, a column a hand; grey: today, black: with the glide when a second file is given (name=a.json,b.json). */
const fs = require('node:fs');
const [out, title, ...sets] = process.argv.slice(2), HANDS = ['one', 'two', 'four', 'uneven', 'pad'], SAYS = { one: 'ONE ROLL', two: 'TEN, TWO A SECOND', four: 'TEN, FOUR A SECOND', uneven: 'TEN, UNEVEN (0.2 TO 0.7 S)', pad: 'A TOUCHPAD, FOUR STROKES' };
const W = 268, H = 118, INK = ['#b0532a', '#1c4f82'];
function plot(runs) {
  const T = Math.max(...runs.map((r) => r.list[r.list.length - 1].t)), top = Math.max(1, ...runs.flatMap((r) => r.list.map((q) => Math.abs(q.pace ?? 0))));
  const X = (t) => (t / T) * W, Y = (p) => H - (Math.abs(p) / top) * (H - 14);
  const lines = runs.map((r, n) => { let d = '', up = true; for (const q of r.list) { if (q.pace === null) { up = true; continue; } d += `${up ? 'M' : 'L'}${X(q.t).toFixed(1)} ${Y(q.pace).toFixed(1)}`; up = false; } return `<path d="${d}" fill="none" stroke="${INK[n]}" stroke-width="1.4"/>`; }).join('');
  const ticks = runs[0].times.map((t) => `<path d="M${X(t).toFixed(1)} ${H}v4" stroke="#555"/>`).join('');
  const said = runs.map((r, n) => (r.pulse === null ? `ends ${r.settles.toFixed(2)} s after` : `<tspan fill="${INK[n]}">${r.pulse.least.toFixed(1)} to ${r.pulse.most.toFixed(1)}</tspan>`)).join(' · ');
  return `<svg width="${W}" height="${H + 6}"><path d="M0 ${H}H${W}" stroke="#bbb"/>${lines}${ticks}<text x="2" y="10">${said}</text></svg>`;
}
const rows = sets.map((s) => { const [name, files] = s.split('='), all = files.split(',').map((f) => JSON.parse(fs.readFileSync(f, 'utf8'))); return ['in', 'out'].map((way) => `<tr><th>${name}<br>${name === 'the walk' ? (way === 'in' ? 'ahead' : 'back') : way}</th>${HANDS.map((h) => `<td>${plot(all.map((a) => a[`${h}-${way}`]))}</td>`).join('')}</tr>`).join(''); }).join('');
fs.writeFileSync(out, `<!doctype html><meta charset="utf-8"><title>${title}</title><style>body{font:12px/1.35 system-ui;margin:16px;color:#222;background:#fff}svg text{font:10px system-ui;fill:#444}th{text-align:left;padding-right:8px;vertical-align:middle;font-weight:600}td{padding:3px 6px}h1{font-size:16px;margin:0 0 4px}p{margin:0 0 10px;max-width:1000px}</style><h1>${title}</h1><p>How fast the eye comes nearer, picture by picture, in rolls of today's web a second (a roll there is 1.25 times nearer). Each plot has its own height; the marks below are the rolls; the two numbers are the least and the greatest pace while the hand is rolling.</p><table><tr><th></th>${HANDS.map((h) => `<th>${SAYS[h]}</th>`).join('')}</tr>${rows}</table>`);
