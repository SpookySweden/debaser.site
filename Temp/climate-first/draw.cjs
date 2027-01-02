/**
 * THE SAME FIFTY WORLDS as Temp/fifty-worlds/draw.cjs, by their body's name (names may change), with the switches told; and the weather of an hour when the world's own sun stands where the picture's
 * does, so that its clouds lie over the land they belong to. node Temp/climate-first/draw.cjs <folder> <part> <parts> <switches, by commas, or none> [only: numbers by commas] [size]
 */
const fs = require('node:fs'); const path = require('node:path'); const sharp = require('sharp'); const { load, fly } = require('../terrain-readable/lib.cjs');
const [out, part, parts, on = 'none', only = '', size = '240'] = process.argv.slice(2); const S = +size; const L = load(); L.FIN.READ.on = false; // (As visitors have it.)
const F = L.get('climate-first.ts').CLIMATE_FIRST; for (const k of Object.keys(F)) F[k] = false; if (process.env.TORN) { const t = JSON.parse(process.env.TORN); Object.assign(L.get('globe.ts').BROKEN, t); Object.assign(L.C.FILLS, t.fills ?? {}); } for (const k of on.split(',')) if (k !== 'none') { if (!(k in F)) throw new Error(`no such switch: ${k}`); F[k] = true; }
const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }; const g = unit([0.62, 0.34, 0.71]), t = unit([g[2], 0, -g[0]]); const right = [t[1] * g[2] - t[2] * g[1], t[2] * g[0] - t[0] * g[2], t[0] * g[1] - t[1] * g[0]];
const HIGH = 0.74, flat = Math.sqrt(1 - HIGH * HIGH), sun = unit(g.map((v, i) => v * HIGH + (-right[i] * 0.8 - t[i] * 0.6) * flat)); const sunLon = Math.atan2(sun[2], sun[0]);
const all = L.Bo.makeBodies(L.systems); const list = []; for (const s of all) for (const b of s.bodies) if (b.kind !== 'gas' && b.kind !== 'anomaly' && b.moon === -1 && b.planet >= 0) list.push(b);
/** Its weather at the hour (of the first few of its years) when its sun stands nearest to the picture's. */
function weather(b) {
  const plain = L.C.conditionsOf(L.systems, b.system, b.planet); if (plain === null) return null; const c = L.C.ownSeas(plain, { left: 1e9 }); let best = 0, near = -2, tmp;
  for (let n = 0; n < 6000; n += 3) { tmp = L.C.ruleGrid(c, (9000 + n) * L.C.CLIMATE_DT, tmp); const north = c.own ? -tmp.sunNorth : tmp.sunNorth; const at = Math.cos(tmp.sunAt - sunLon) * Math.cos(north) * Math.hypot(sun[0], sun[2]) + Math.sin(north) * sun[1]; if (at > near) [near, best] = [at, 9000 + n]; }
  const grid = L.C.startClimate(c, best, 0); while (grid.tick < best) L.C.stepClimate(grid, c, 0); return { ...grid, eye: L.C.eyeAt?.(c, best) };
}
const want = only === '' ? Array.from({ length: 50 }, (_, n) => n) : only.split(',').map(Number); fs.mkdirSync(out, { recursive: true });
(async () => { for (const n of want.filter((_, i) => i % +parts === +part)) { const from = Date.now(); const b = list[Math.floor(((n + 0.5) * list.length) / 50)]; const grid = weather(b); let last = null;
  const w = fly(L, { id: b.id, path: 'still', away: 1.75, frames: 1, W: S, H: S, over: { g, t }, white: true, sunHigh: HIGH, ...(grid === null ? {} : { sky: () => grid }) }, (f) => { last = f; });
  const raw = Buffer.alloc(S * S * 3); for (let i = 0; i < S * S; i += 1) { const p = last.px[i]; raw[i * 3] = p & 255; raw[i * 3 + 1] = (p >>> 8) & 255; raw[i * 3 + 2] = (p >>> 16) & 255; }
  const name = path.join(out, `w${String(n).padStart(2, '0')}`); await sharp(raw, { raw: { width: S, height: S, channels: 3 } }).png().toFile(`${name}.png`); fs.writeFileSync(`${name}.json`, JSON.stringify({ n, id: b.id, kind: w.kind, light: w.light, air: w.thick, water: w.water })); console.log(n, b.id, w.kind, Date.now() - from, 'ms');
} })();
