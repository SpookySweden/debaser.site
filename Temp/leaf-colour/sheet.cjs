// LEAF COLOUR's stills: before and new, from orbit and low by day, on the readable ground, one world under each sun.
//   node Temp/leaf-colour/sheet.cjs <out.png>            node Temp/leaf-colour/sheet.cjs <out.png> eye      (three EYE worlds)
// Or: --worlds (lists the temperate worlds, their suns and how green).
const path = require('node:path');
const sharp = require('sharp');
const { load, fly, worldOf, TERRAIN } = require('../terrain-readable/lib.cjs');
const { rgb } = require('../terrain-readable/film.cjs');
const ON = [['palette.ts', 'import { LEAF_WATER_UNDER, ', 'import { GROWN, LEAF_WATER_UNDER, '], ['palette.ts', 'export const TONES = 5;', 'export const TONES = 5;\nGROWN.leaf.on = true;']];
const side = (on) => { const L = load({ plants: on ? ON : [] }); L.FIN.READ.on = true; return L; };
const greens = [5, 9, 10, 11, 12];
const share = (L, w) => { const R = require('../terrain-bake2/loader.cjs').makeLoader()(path.join(TERRAIN, 'read.ts')); const c = R.kindsOn(w); return greens.reduce((a, b) => a + c[b], 0) / 500; };
const found = (L, kind) => {
  const out = [];
  for (let n = 0; ; n += 1) {
    let got;
    try { got = worldOf(L, kind, n); } catch { break; }
    if (!got || !got.w) break;
    out.push({ n, key: got.w.key, heat: L.systems[got.system].heat, green: share(L, got.w), sea: got.w.water });
    if (n > 150) break;
  }
  return out;
};
(async () => {
  const [before, after] = [side(false), side(true)];
  const list = found(before, 'temperate');
  if (process.argv[2] === '--worlds') { for (const o of list) console.log(o.n, o.heat.toFixed(2), o.green.toFixed(2), o.sea.toFixed(2)); return; }
  const best = (lo, hi) => list.filter((o) => o.heat >= lo && o.heat < hi && o.sea > 0.3 && o.sea < 0.65).sort((a, b) => b.green - a.green)[0];
  let rows;
  if (process.argv[3] === 'eye') rows = [['eye', 0, 'EYE'], ['eye', 1, 'EYE'], ['eye', 2, 'EYE'], ['eye', 3, 'EYE'], ['eye', 4, 'EYE'], ['eye', 5, 'EYE']].map(([kind, nth]) => ({ kind, nth, heat: before.systems[worldOf(before, kind, nth).system].heat })).sort((a, b) => a.heat - b.heat).slice(0, 3).map((o) => ({ ...o, words: `EYE, SUN ${o.heat.toFixed(2)}` }));
  // (Orange: a world in its natural colours, where the olive shows. Red: none is; one with growth where the low view looks.)
  else rows = [['WHITE SUN', best(0.3, 0.5)], ['ORANGE SUN', list.find((o) => o.key === '1998:s71p0')], ['RED SUN', list[60]], ['BLUE SUN', best(0.75, 1.01)]].map(([words, o]) => ({ kind: 'temperate', nth: o.n, heat: o.heat, words: `${words} (${o.heat.toFixed(2)})` }));
  const S = 2;
  const [W, H] = [480 * S, 270 * S];
  const parts = [];
  const cols = process.argv[3] === 'eye' ? [2.2, 1.2] : [2.0, 1.012];
  for (let r = 0; r < rows.length; r += 1) for (let c = 0; c < 4; c += 1) {
    const { kind, nth, words } = rows[r];
    const on = c % 2 === 1;
    const away = cols[c >> 1];
    let px = null;
    fly(on ? after : before, { kind, nth, away, path: 'still', frames: 1 }, (f) => { px = f.px.slice(); });
    const [left, top] = [c * (W + 8) + (c >= 2 ? 16 : 0), r * (H + 8)];
    parts.push({ input: rgb(px, 480, 270, S), raw: { width: W, height: H, channels: 3 }, left, top });
    const said = `${on ? 'NEW' : 'BEFORE'}: ${words}, ${c < 2 ? 'ORBIT' : kind === 'eye' ? 'NEARER' : 'LOW'}`;
    parts.push({ input: Buffer.from(`<svg width="${said.length * 19 + 30}" height="46"><rect width="100%" height="100%" fill="black"/><text x="14" y="32" font-family="monospace" font-weight="bold" font-size="30" fill="white">${said}</text></svg>`), left: left + 10, top: top + 10 });
  }
  await sharp({ create: { width: 4 * W + 3 * 8 + 16, height: rows.length * (H + 8) - 8, channels: 3, background: '#fff' } }).composite(parts).png({ palette: true }).toFile(process.argv[2]);
  console.log(rows.map((r) => `${r.words}: ${r.kind} ${r.nth}`).join('; '));
})();
