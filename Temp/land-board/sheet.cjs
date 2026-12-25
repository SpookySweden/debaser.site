// The pictures out of the pictures: THE BOARD (a row a view: the bar, last round, now) and the fall side by side. Letters by the system's own Arial-like face; nothing drawn.
const fs = require('node:fs'), path = require('node:path'), sharp = require('sharp'), V = require('./views.cjs'), BARS = path.join(__dirname, '..', '..', 'docs/lanes/land-board/bars');
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'), INK = { better: '#8fe07a', same: '#c9c9cf', worse: '#ff7a66' };
/** Which piece of which bar stands for a view, as LAND LOOKS chose them; [left, top, width, height] in the bar's own cells. Two or more: side by side, each whole, two to a line. No bar: the column says so. */
const BAR = {
  ball: { file: 'paper-8.png', cut: [0, 58, 960, 540] }, map: { file: 'paper-5.png', cut: [0, 60, 1440, 775] }, coast: { file: 'paper-8.png', cut: [966, 58, 960, 540] },
  country: [{ file: 'country-lake.png' }, { file: 'country-scale.png' }], three: [{ file: 'long-shadows.png', cut: [964, 0, 960, 540] }, { file: 'country-scale.png' }, { file: 'aim-mountains.png', cut: [612, 34, 600, 323] }], mountains: [{ file: 'mountains-scale.png' }, { file: 'aim-mountains.png', cut: [0, 34, 600, 323] }, { file: 'aim-mountains.png', cut: [0, 399, 600, 323] }],
  valley: { file: 'valley-evening.png' }, seventeen: null, bank: { file: 'river.png' }, river: { file: 'river.png', cut: [0, 400, 1057, 569] },
};
const text = (x, y, size, t, fill = '#fff', more = '') => `<text x="${x}" y="${y}" font-size="${size}" font-weight="700" fill="${fill}" ${more}>${esc(t)}</text>`;
const small = async (file, w, h, cut) => { let s = sharp(file); if (cut) s = s.extract({ left: cut[0], top: cut[1], width: cut[2], height: cut[3] }); return s.resize(w, h, { fit: 'cover', kernel: 'lanczos3' }).png().toBuffer(); };
/** rows: views' keys; was, now: { dir, name }; words: { key: { verdict, line } }; numbers: { key: { was, now } }. */
async function board(out, { was, now, rows, title, words = {}, numbers = {} }) {
  const w = 422, h = 227, gap = 8, head = 92, top = 36, under = 68, W = 3 * w + 4 * gap, each = top + h + under, X = (k) => gap + k * (w + gap), parts = []; let t = text(gap, 34, 27, title) + ['THE BAR', `LAST ROUND · ${was.name}`, `NOW · ${now.name}`].map((c, k) => text(X(k), 76, 24, c, '#ffd97a')).join('');
  for (const [n, key] of rows.entries()) {
    const y = head + n * each, v = V.VIEWS.findIndex((o) => o.key === key), b = BAR[key], q = words[key], N = numbers[key];
    t += text(gap, y + 27, 24, `${v + 1}  ${V.VIEWS[v].name}`); if (q) t += text(X(1), y + 27, 24, q.verdict.toUpperCase(), INK[q.verdict]);
    if (Array.isArray(b)) for (const [m, o] of b.entries()) { const ww = (w - 6) / 2, hh = (h - 5) / 2; parts.push({ input: await (o.cut ? sharp(path.join(BARS, o.file)).extract({ left: o.cut[0], top: o.cut[1], width: o.cut[2], height: o.cut[3] }) : sharp(path.join(BARS, o.file))).resize(ww, hh, { fit: 'contain', position: 'top', background: '#0b0b0e', kernel: 'lanczos3' }).png().toBuffer(), left: X(0) + (m % 2) * (ww + 6), top: y + top + (m >> 1) * (hh + 5) }); } else if (b) parts.push({ input: await small(path.join(BARS, b.file), w, h, b.cut), left: X(0), top: y + top }); else t += text(X(0) + w / 2, y + top + h / 2, 24, 'NO BAR YET', '#5a5a64', 'text-anchor="middle"');
    for (const [k, r] of [[1, was], [2, now]]) { const f = path.join(r.dir, `${key}.png`); if (fs.existsSync(f)) parts.push({ input: await small(f, w, h), left: X(k), top: y + top }); else t += text(X(k) + w / 2, y + top + h / 2, 24, 'NOT DRAWN', '#5a5a64', 'text-anchor="middle"'); const m = N?.[k === 1 ? 'was' : 'now']; if (m) t += text(X(k), y + top + h + 19, 16, [`crisp ${m.crisp}`, `dark to light ${m.range}`, `shapes ${m.shapes}`, ...(m.ms ? [`${m.ms} ms`] : [])].join(' · '), '#9a9aa4'); }
    if (q?.line) t += text(X(1), y + top + h + 39, 16, q.line, INK[q.verdict]); if (q?.to) t += text(X(1), y + top + h + 59, 15, `${b ? 'To the bar' : 'Still missing'}: ${q.to}`, '#e6e6ea');
  }
  const Hh = head + rows.length * each + gap; parts.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${Hh}" font-family="Arial, Liberation Sans, DejaVu Sans">${t}</svg>`), left: 0, top: 0 });
  await sharp({ create: { width: W, height: Hh, channels: 3, background: '#0b0b0e' } }).composite(parts).png({ palette: true, quality: 92, effort: 8 }).toFile(out); return [W, Hh, fs.statSync(out).size];
}
module.exports = { board, BAR };
