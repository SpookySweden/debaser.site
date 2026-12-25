/* THE GALAXY'S MAP, looked at: one galaxy come to rest at, and its map. node Temp/galaxy-map/map.cjs <out.png> [--kind spiral --nth 6] [--size 384x216] [--brown]      Words are measured as the page's own (1.5 in 100 of the window's width, at least 20 px). */
'use strict';
const { open, ROOT } = require('./kit.cjs'), sharp = require('sharp'), opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; };
const INK = { sun: '#f6c35e', heart: '#fdf6e3', arm: '#7ea6ff', dark: '#ff5c7a', ruler: '#fdf6e3' }, CELL = 5;
/** A picture and its words, `by` dots a cell, as an image buffer. */
async function sheet(me, px, says, w, h, { by = 3, much = { suns: 1, rest: 1 } } = {}) {
  const raw = Buffer.alloc(w * by * h * by * 3); for (let y = 0; y < h * by; y += 1) for (let x = 0; x < w * by; x += 1) { const p = px[Math.floor(y / by) * w + Math.floor(x / by)] || me.ground, i = (y * w * by + x) * 3; raw[i] = p & 255; raw[i + 1] = (p >>> 8) & 255; raw[i + 2] = (p >>> 16) & 255; }
  const image = sharp(raw, { raw: { width: w * by, height: h * by, channels: 3 } }); if (says === null) return image; return image.composite([{ input: words(me, says, w, h, by, much) }]);
}
function words(me, says, w, h, by, much = { suns: 1, rest: 1 }) {
  const { placeNames, sizeOf, lettersOf } = me.L('post-names.ts'), letters = lettersOf(w, CELL), placed = placeNames(says, (n) => sizeOf(n, letters), w, h, 18), size = letters * by; me.placed = placed;
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * by}" height="${h * by}">${placed.flatMap((p) => p.name.text.split('\n').map((t, n) => `<text x="${p.x * by}" y="${(p.y + letters * (0.88 + 1.1 * n)) * by}" textLength="${t.length * size * 0.6}" lengthAdjust="spacingAndGlyphs" font-family="Liberation Mono, monospace" font-weight="bold" font-size="${size}" fill="${INK[p.name.kind]}" stroke="#000" stroke-width="${size * 0.16}" paint-order="stroke" opacity="${p.name.kind === 'sun' || p.name.kind === 'heart' ? much.suns : much.rest}">${t}</text>`)).join('')}</svg>`);
}
module.exports = { sheet, words };
if (require.main === module) (async () => {
  const [w, h] = opt('size', '384x216').split('x').map(Number), kind = opt('kind', 'spiral'), me = open({ on: true, kind, nth: Number(opt('nth', kind === 'spiral' ? 3 : 0)), w, h, ...(opt('hour') ? { f: Number(opt('hour')) } : {}), meeting: process.argv.includes('--meeting'), ...(opt('stage') ? { stages: [opt('stage')] } : {}) }), M = me.L('cyclical/post-map.ts'); void ROOT;
  if (process.argv.includes('--brown')) me.env.ground = me.ground = me.E.pixel(58, 40, 30);
  me.point(w * 0.5, h * 0.5); const say = []; for (let k = 0; k < 240; k += 1) { me.step(); me.draw(); const m = M.mapNow(me.g); if (k % 20 === 0) say.push(`${(k / 60).toFixed(1)} ${m.suns.toFixed(2)}/${m.rest.toFixed(2)}`); }
  const m = M.mapNow(me.g); console.log(`${me.kind} ${me.state.phase?.place.stage} far ${me.far().toFixed(2)}`, say.join('  ')); if (m.says) console.log(m.says.names.map((n) => `${n.text} ${Math.round(n.x)},${Math.round(n.y)}`).join(' | ').replace(/\n/g, ' ')); await (await sheet(me, me.px, m.says, w, h, { by: Number(opt('by', 3)) })).png().toFile(process.argv[2]); console.log('placed', me.placed?.map((p) => p.name.text.replace(/\n/, ' ')).join(' | '));
})();
