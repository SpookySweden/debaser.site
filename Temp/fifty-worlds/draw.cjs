/**
 * FIFTY WORLDS: do our worlds look alike? Fifty as the universe deals them (every so-manieth of all that have ground, none picked), each from the same distance, over the same
 * place of the ball, in the same light, drawn by the site's own ground code as it is live. Run in parts: node Temp/fifty-worlds/draw.cjs <folder> <part> <parts>
 */
const fs = require('node:fs'); const path = require('node:path'); const sharp = require('sharp');
const { load, fly } = require('../terrain-readable/lib.cjs');
const [out, part, parts] = [process.argv[2], Number(process.argv[3]), Number(process.argv[4])]; const HOW_MANY = 50; const S = 240;
const L = load(); if (L.FIN.READ !== undefined) L.FIN.READ.on = false; // (As visitors have it.) With claude/world-pasts' switch on: SWITCH_ON=PASTS.on before it.
const list = []; const nth = {}; const all = L.Bo.makeBodies(L.systems);
for (let k = 0; k < all.length; k += 1) for (const b of all[k].bodies) {
  if (b.kind === 'gas' || b.kind === 'anomaly' || b.moon !== -1 || b.planet < 0) continue;
  const w = L.T.makeWorld(b, all[k].suns[0]); nth[w.kind] = (nth[w.kind] ?? -1) + 1; list.push({ id: b.id, kind: w.kind, nth: nth[w.kind], system: k, planet: b.planet, light: w.light, air: b.air, spin: b.spin, axis: b.axis, sun: all[k].suns[0].heat });
}
const count = {}; for (const w of list) count[w.kind] = (count[w.kind] ?? 0) + 1;
fs.mkdirSync(out, { recursive: true }); if (part === 0) fs.writeFileSync(path.join(out, 'all.json'), JSON.stringify({ worlds: list.length, count }));
const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
(async () => {
  for (let n = part; n < HOW_MANY; n += parts) {
    const w = list[Math.floor(((n + 0.5) * list.length) / HOW_MANY)]; const g = unit([0.62, 0.34, 0.71]); const t = unit([g[2], 0, -g[0]]); let last = null; const from = Date.now();
    try {
      fly(L, { id: w.id, path: 'still', away: 1.75, frames: 1, W: S, H: S, over: { g, t }, white: true, sunHigh: 0.74 }, (f) => { last = f; });
      const px = last.px ?? last; const raw = Buffer.alloc(S * S * 3); for (let i = 0; i < S * S; i += 1) { const p = px[i]; raw[i * 3] = p & 255; raw[i * 3 + 1] = (p >>> 8) & 255; raw[i * 3 + 2] = (p >>> 16) & 255; }
      await sharp(raw, { raw: { width: S, height: S, channels: 3 } }).png().toFile(path.join(out, `w${String(n).padStart(2, '0')}.png`));
      fs.writeFileSync(path.join(out, `w${String(n).padStart(2, '0')}.json`), JSON.stringify({ n, ...w })); console.log(n, w.kind, w.nth, 'light', w.light?.toFixed(2), Date.now() - from, 'ms');
    } catch (e) { console.log(n, w.kind, 'FAILED', String(e).slice(0, 200)); process.exitCode = 1; }
  }
})();
