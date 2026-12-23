/**
 * SUNS' LIVES, twenty suns of one galaxy: each one's life as a bar across the hour, in the colours it has, with how it ended and why it was as long as it was; and the
 * same as a table. Chosen for the spread, not dealt: born together (the first step) and apart. node Temp/SUNS-LIVES/strip.cjs <out.png> <out.md>
 */
const fs = require('node:fs');
const sharp = require('sharp');
const { load } = require('../SPARKLE/kit.cjs');
const { galaxiesOf } = require('../SUNS/galaxies.cjs');
const [png, md] = process.argv.slice(2);
const K = load();
const F = K.at('cyclical/sun-fate'), N = K.at('starfieldplus/sun-now'), L = K.at('seeing/looking'), E = K.at('engine');
const all = galaxiesOf(K, (r, places) => { const out = []; for (let i = 0; i < r.n && out.length < 400; i += 1) if (places.kind[i] === 1 && r.ignite[i] < 0.34 && r.swallow[i] > 0.8) out.push(i); return out.filter((_, i) => i % Math.max(1, Math.floor(out.length / 14)) === 0).slice(0, 14); });
const { END } = F;
// The spiral with the most kinds of end in it.
const kindsIn = (g) => new Set(Array.from(g.book.end).filter((e, k) => g.book.born[k] >= 0 && (e === 0 || g.book.dies[k] < g.book.until))).size;
const g = all.reduce((b, x) => (kindsIn(x) > kindsIn(b) ? x : b));
const { book } = g;
const suns = g.sky.systems.map((s, k) => ({ s, k, born: book.born[k], dies: book.dies[k], end: book.end[k], mass: book.mass[k] / 1000, metal: book.metal[k], marks: book.marks[k], years: book.years[k] * 1000, late: book.late[k] })).filter((x) => x.born >= 0);
const picks = [];
const take = (list, n, by) => { for (const x of [...list].sort(by)) { if (n <= 0) break; if (!picks.includes(x)) { picks.push(x); n -= 1; } } };
const apart = (a, b) => (Math.imul(a.k + 1, 0x9e3779b1) >>> 0) - (Math.imul(b.k + 1, 0x9e3779b1) >>> 0);
for (const e of [END.bare, END.dark, END.blast]) take(suns.filter((x) => x.end === e), 2, apart);
take(suns.filter((x) => x.late < book.until), 1, apart);
take(suns.filter((x) => x.end === END.bared && x.marks === 2 && x.dies < book.until), 1, apart);
take(suns.filter((x) => x.end === END.bared && x.marks === 4 && x.dies < book.until), 2, apart);
take(suns.filter((x) => x.marks === 1), 1, apart);
take(suns.filter((x) => x.end === END.ring && x.born === book.from), 3, apart);
take(suns.filter((x) => x.end === END.ring && x.born > book.from + 60), 3, apart);
take(suns.filter((x) => x.end === END.fades), 2, (a, b) => a.dies - b.dies);
take(suns.filter((x) => x.end === END.outlives), 20 - picks.length, (a, b) => b.mass - a.mass);
picks.sort((a, b) => a.born - b.born || a.dies - b.dies);
const rung = ['the cleanest', 'very clean', 'clean', 'a little dusty', 'dusty', 'dusty', 'as dusty as ours', 'dustier than ours'];
const minutes = (steps) => (steps / 20).toFixed(1);
const long = (y) => (y >= 1e9 ? `${(y / 1e9).toFixed(1)} thousand million years` : `${(y / 1e6).toFixed(y < 1e8 ? 1 : 0)} million years`);
const why = (x) => {
  const plain = F.yearsOf(x.mass, F.METALS[6]);
  const out = [x.metal >= 6 ? `gas ${rung[x.metal]}` : `${rung[x.metal]} gas`];
  if (x.marks === 1) out.push('two suns that became one');
  if (x.marks === 2) out.push('its partner took its skin');
  if (x.marks === 4 && x.end !== END.outlives) out.push('its skin torn off by one passing, near the heart');
  const by = x.years / plain - 1;
  if (x.end !== END.outlives && Math.abs(by) > 0.04) out.push(`${Math.abs(Math.round(by * 100))}% ${by < 0 ? 'shorter' : 'longer'} than one so heavy born of our gas`);
  if (x.late < book.until) out.push(`its ember, fed too much, blows up at minute ${minutes(x.late)}`);
  return out.join('; ');
};
const rows = picks.map((x) => ({ ...x, words: F.END_WORDS[x.end], why: why(x) }));
fs.writeFileSync(md, [`STATE: what came out of the laws; nothing here was set. One spiral of cycle 420 (its first suns light at minute ${minutes(book.from)}).`, '', `| Sun | Weight (ours = 1) | Born, minute | Shines | Ends, minute | How | Why so |`, '|---|---|---|---|---|---|---|', ...rows.map((x) => `| ${x.s.name} | ${x.mass.toFixed(2)} | ${minutes(x.born)} | ${long(x.years)} | ${x.end === END.outlives ? 'after the hour' : x.dies >= 1200 ? 'after the hour' : minutes(x.dies)} | ${x.words} | ${x.why} |`)].join('\n') + '\n');

// ---- the strip: one row a sun, the hour from left to right, its bar in its own colour as it is at each moment, and as thick as it is wide then ----
const [W, ROW, LEFT, RIGHT, TOP] = [2400, 62, 500, 640, 90];
const span = [book.from - 15, Math.min(1200, book.until + 10)];
const px = new Uint8Array(W * (TOP + ROW * rows.length + 60) * 3);
const H = TOP + ROW * rows.length + 60;
const put = (x, y, c, a = 1) => { if (x < 0 || y < 0 || x >= W || y >= H) return; const o = (y * W + x) * 3; for (let n = 0; n < 3; n += 1) px[o + n] = Math.min(255, Math.round(px[o + n] * (1 - a) + ((c >>> (8 * n)) & 255) * a)); };
for (let i = 0; i < W * H; i += 1) { px[i * 3] = 18; px[i * 3 + 1] = 16; px[i * 3 + 2] = 28; }
const now = N.newSunNow();
const [x0, x1] = [LEFT, W - RIGHT];
for (let m = Math.ceil(span[0] / 100) * 5; m <= span[1] / 20; m += 5) { const x = Math.round(x0 + ((m * 20 - span[0]) / (span[1] - span[0])) * (x1 - x0)); for (let y = TOP - 14; y < H - 50; y += 4) put(x, y, 0x5a4c50); }
rows.forEach((r, n) => {
  const cy = TOP + ROW * n + ROW / 2;
  for (let x = x0; x < x1; x += 1) {
    const at = span[0] + ((x - x0) / (x1 - x0)) * (span[1] - span[0]);
    N.sunNow(book, r.k, at / 1200, now);
    if (now.state === 'unborn') continue;
    if (now.flash > 0 || (now.state === 'gone' && now.shell >= 0)) { const half = now.shell * 26; const c = now.fresh > 0.5 ? E.pixel(255, 214, 140) : E.pixel(224, 60, 96); for (let y = -Math.round(half); y <= half; y += 1) if ((x + y) % 2 === 0) put(x, Math.round(cy + y), c, 1 - now.shell); }
    if (now.state === 'gone') continue;
    const heat = N.heatNow(now, r.s.heat, 0.55);
    const colour = L.sunInk('natural', K.palette, heat);
    const half = now.state === 'ember' ? 1 : 3 + 3.2 * Math.log(Math.max(1, now.size));
    if (now.state === 'ember' && now.puffs > 0) { const p = now.puff[now.puffs - 1], wide = 4 + p.run * 20; for (let y = -Math.round(wide); y <= wide; y += 1) if ((x + y) % 2 === 0) { const q = Math.abs(y) / wide; put(x, Math.round(cy + y), q < 0.55 ? E.pixel(50, 100, 214) : q < 0.72 ? E.pixel(130, 220, 214) : E.pixel(250, 156, 64), p.much * 0.8); } }
    const size = N.SUN_NOW; void size;
    for (let y = -Math.round(half); y <= half; y += 1) put(x, Math.round(cy + y), colour, now.light);
  }
});
const esc = (t) => String(t).replace(/&/g, '&amp;');
const svg = `<svg width="${W}" height="${H}" font-family="Consolas, monospace" fill="#f0ead8">
<text x="24" y="50" font-size="34" font-weight="bold" fill="#ffe14d">TWENTY SUNS OF ONE GALAXY: HOW LONG EACH LIVES, AND HOW IT ENDS</text>
${Array.from({ length: 13 }, (_, i) => i * 5).filter((m) => m * 20 >= span[0] && m * 20 <= span[1]).map((m) => `<text x="${x0 + ((m * 20 - span[0]) / (span[1] - span[0])) * (x1 - x0)}" y="${H - 18}" font-size="24" text-anchor="middle">${m}</text>`).join('')}
<text x="${x0 - 20}" y="${H - 18}" font-size="24" text-anchor="end">minute of the hour</text>
${rows.map((r, n) => { const y = TOP + ROW * n + ROW / 2; return `<text x="24" y="${y + 8}" font-size="23">${esc(r.s.name)}</text><text x="${LEFT - 24}" y="${y + 8}" font-size="25" font-weight="bold" text-anchor="end">${r.mass < 10 ? r.mass.toFixed(2) : r.mass.toFixed(0)}</text><text x="${W - RIGHT + 24}" y="${y + 8}" font-size="23">${esc(r.late < book.until ? 'its ember, fed, blows up' : r.marks === 1 ? `two became one: ${r.words}` : r.words)}</text>`; }).join('')}
<text x="${LEFT - 24}" y="${TOP - 4}" font-size="20" text-anchor="end" fill="#b8b0a0">weight, ours = 1</text></svg>`;
sharp(Buffer.from(px), { raw: { width: W, height: H, channels: 3 } }).composite([{ input: Buffer.from(svg), left: 0, top: 0 }]).png().toFile(png).then(() => console.log(fs.readFileSync(md, 'utf8')));
