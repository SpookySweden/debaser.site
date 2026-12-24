/*
 * The ring's contrast at the ten views: the light of the brightest tenth of its cells against the darkest tenth's, within half a hole's width of the shadow (as the screen's own numbers, 0 to 255; and in brackets as the light a screen sends out for them, 0 to 100, which is what is held to the slabs').
 *   node Temp/hot-disc-2/contrast.cjs [--only 03,05] [--deep 1]       SLABS (`main` before HOT DISC) · HOT DISC · THIS; about half a minute. Red if THIS gives over two hundredths less light between the two than the slabs anywhere. (`--deep 0`: without its lanes, which has to be red.)
 */
const K = require('../hot-disc/kit.cjs');
const { STILLS, still, HOT } = require('./stills.cjs');
const arg = (n, or) => { const i = process.argv.indexOf(n); return i < 0 ? or : process.argv[i + 1]; };
const light = (c) => 0.2126 * (c & 255) + 0.7152 * ((c >>> 8) & 255) + 0.0722 * ((c >>> 16) & 255);
const line = (v) => (v <= 10.31475 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
const sentOf = (c) => 0.2126 * line(c & 255) + 0.7152 * line((c >>> 8) & 255) + 0.0722 * line((c >>> 16) & 255);
/** The cells round the shadow, off its middle no more than three times its half width; and not in it. */
function ringOf(p) {
  const { w, h } = p, g = p.grand.grand;
  const out = [];
  // (Its edge on the screen, from its middle: a cell's angle off the hole.)
  const v = p.sky, cam = p.cam;
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) {
    const dx = x + 0.5 - w / 2, dy = y + 0.5 - h / 2, f = cam.focal;
    const d = Math.sqrt(dx * dx + dy * dy + f * f);
    const c = ((g.ex * cam.fx + g.ey * cam.fy + g.ez * cam.fz) * f + (g.ex * cam.rx + g.ey * cam.ry + g.ez * cam.rz) * dx - (g.ex * cam.ux + g.ey * cam.uy + g.ez * cam.uz) * dy) / d;
    const off = Math.acos(Math.max(-1, Math.min(1, c)));
    if (off > g.edge * 1.01 && off < g.edge * 2) out.push(y * w + x);
  }
  return out;
}
function look(text, one, lanes) {
  let cam = null;
  const p = still(text, one, lanes);
  const real = p.grand.drawGrand;
  p.grand.drawGrand = (px, w, h, l, ink) => { cam = { ...l.camera }; return real(px, w, h, l, ink); };
  p.draw();
  p.cam = cam;
  const px = p.shown();
  const lit = ringOf(p).map((i) => light(px[i])).sort((a, b) => a - b);
  const n = Math.max(1, Math.floor(lit.length / 10));
  const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  // (And as light itself, 0 to 100: what a screen sends out for those numbers.)
  const sent = px.length && ringOf(p).map((i) => sentOf(px[i])).sort((a, b) => a - b);
  return { low: mean(lit.slice(0, n)), high: mean(lit.slice(-n)), sent: 100 * (mean(sent.slice(-n)) - mean(sent.slice(0, n))) };
}
module.exports = { look, light };
if (require.main === module) {
  const only = arg('--only', '').split(',');
  let red = 0;
  for (const one of STILLS.filter(([n]) => only.some((o) => n.startsWith(o)))) {
    const three = [K.BEFORE, HOT, process.env.GRAND_SRC ? K.read(process.env.GRAND_SRC) : undefined].map((t) => look(t, one, { deep: Number(arg('--deep', 1)) }));
    const c = three.map((t) => t.high - t.low);
    const less = three[2].sent < 0.98 * three[0].sent;
    if (less) red += 1;
    console.log(`${one[0].padEnd(30)} ${three.map((t, k) => `${['slabs', 'hot disc', 'this'][k]} ${t.high.toFixed(0)} - ${t.low.toFixed(1)} = ${c[k].toFixed(1)} (${t.sent.toFixed(1)})`).join('   ')}${less ? '   LESS' : ''}`);
  }
  console.log(red === 0 ? 'what the slabs gave, everywhere (to two hundredths)' : `${red} views with less`);
  process.exitCode = red === 0 ? 0 : 1;
}
