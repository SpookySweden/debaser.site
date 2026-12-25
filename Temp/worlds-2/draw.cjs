/**
 * WORLDS 2: THE SAME FIFTY WORLDS (Temp/fifty-worlds: every so-manieth of all with ground, same place, distance and light), with any switches of both lanes. Worlds without a sea that have a past, with air or without (past.ts `noSea`), are drawn on paper
 * (round/paper-dead.ts), as the line will have them; all else by the site's own ground code, under the weather of an hour when its own sun stands where the picture's does.
 *   node Temp/worlds-2/draw.cjs <folder> <part> <parts> <none | all | switches by commas> [only: numbers by commas, 0 to 49] [size 240] [plain | turned | a place x:y:z]
 * `turned`: each world 40 degrees on about its axis, and lit from the other side (THE TRUE TEST). `upright`: the same place with NORTH up, and that is -y: on the page a world of spin over nought turns to the LEFT with +y up (turns.ts planetFrame, the page's cameras: forward = right x up), so the pole it turns anticlockwise about, as ours does, is the code's -y; what the code calls north is the lower half here (and upright:x:y:z another); `upturned`: the same pole up, 40 degrees the other way, lit from the other side. `all`: everything but air by cause. A switch of PASTS is written past, wet; the frozen sea and storm cloud without dots (globe.ts PALE) pale; of CLIMATE_FIRST as it is.
 * PAPER=0 in front: the dead ones by the site's ground code too.
 */
const fs = require('node:fs'); const path = require('node:path'); const sharp = require('sharp'); const { fly } = require('../terrain-readable/lib.cjs'); const { open, ball, cloudsOf, unit, cross } = require('../world-pasts/lib.cjs');
const ALL = 'past,wet,dry,seas,on,winds,storm,ice,pale'; const HIGH = 0.74; const TURN = (40 * Math.PI) / 180;
const [out, part, parts, asked = 'none', only = '', size = '240', view = 'plain'] = process.argv.slice(2); const S = +size; const L = open(); const F = L.get('climate-first.ts').CLIMATE_FIRST;
for (const k of (asked === 'all' ? ALL : asked).split(',')) if (k !== 'none') { if (k === 'past') L.P.PASTS.on = true; else if (k === 'wet') L.P.PASTS.wet = true; else if (k === 'dry') L.P.PASTS.dry = true; else if (k === 'pale') L.G.PALE.ice = L.G.PALE.storm = true; else if (k in F) F[k] = true; else throw new Error(`no such switch: ${k}`); }
/* (All but `upright` lie on their side: east is up, south to the right, and the equator an upright line a third of the way right of the middle.) */ let g = unit([0.62, 0.34, 0.71]); if (view.includes(':')) g = unit(view.replace('upright:', '').split(':').map(Number)); if (view === 'turned' || view === 'upturned') { const T = view === 'turned' ? TURN : -TURN; g = [g[0] * Math.cos(T) + g[2] * Math.sin(T), g[1], g[2] * Math.cos(T) - g[0] * Math.sin(T)]; }
const side = view === 'turned' || view === 'upturned' ? 1 : -1; const t = view.startsWith('up') ? unit([g[0] * g[1], g[1] * g[1] - 1, g[2] * g[1]]) : unit([g[2], 0, -g[0]]); const right = cross(t, g); const flat = Math.sqrt(1 - HIGH * HIGH);
// (fly's own sun: to the left and a little behind; `turned`: to the right.)
const sun = unit(g.map((v, i) => v * HIGH + (side * right[i] * 0.8 - t[i] * 0.6) * flat)); const sunLon = Math.atan2(sun[2], sun[0]);
const bodies = L.Bo.makeBodies(L.systems); const list = bodies.flatMap((s) => s.bodies.filter((b) => b.kind !== 'gas' && b.kind !== 'anomaly' && b.moon === -1 && b.planet >= 0).map((b) => ({ b, sun: s.suns[0] })));
/** Its weather at the hour (of the first few of its years) when its sun stands nearest to the picture's. */
function weather(b) {
  const plain = L.C.conditionsOf(L.systems, b.system, b.planet); if (plain === null) return null; const c = L.C.ownSeas(plain, { left: 1e9 }); let best = 0, near = -2, tmp;
  for (let n = 0; n < 6000; n += 3) { tmp = L.C.ruleGrid(c, (9000 + n) * L.C.CLIMATE_DT, tmp); const north = c.own ? -tmp.sunNorth : tmp.sunNorth; const at = Math.cos(tmp.sunAt - sunLon) * Math.cos(north) * Math.hypot(sun[0], sun[2]) + Math.sin(north) * sun[1]; if (at > near) [near, best] = [at, 9000 + n]; }
  const grid = L.C.startClimate(c, best, 0); while (grid.tick < best) L.C.stepClimate(grid, c, 0); return { ...grid, eye: L.C.eyeAt?.(c, best) };
}
const want = only === '' ? Array.from({ length: 50 }, (_, n) => n) : only.split(',').map(Number); fs.mkdirSync(out, { recursive: true });
(async () => { for (const n of want.filter((_, i) => i % +parts === +part)) { const from = Date.now(); const { b, sun: star } = list[Math.floor(((n + 0.5) * list.length) / 50)]; const w = L.T.makeWorld(b, star); Object.assign(w, { body: b }); let raw;
  if (w.past && !w.past.iron && (w.past.dead || (L.P.PASTS.dry && L.P.noSea(w.water, w.first?.global))) && process.env.PAPER !== '0') { raw = ball(L, w, { g, sun, S, away: 1.75, fill: 0.766, up: t, cloud: w.thick > 0.15 ? cloudsOf(L, w, weather(b), sunLon) : null }); for (let i = 0; i < raw.length; i += 3) if (raw[i] + raw[i + 1] + raw[i + 2] <= 27) raw[i] = raw[i + 1] = raw[i + 2] = 0; }
  else { const grid = weather(b); let last = null; fly(L, { id: b.id, path: 'still', away: 1.75, frames: 1, W: S, H: S, over: { g, t }, white: true, sunHigh: HIGH, suns: () => ({ first: sun }), ...(grid === null ? {} : { sky: () => grid }) }, (f) => { last = f; });
    raw = Buffer.alloc(S * S * 3); for (let i = 0; i < S * S; i += 1) { const p = last.px[i]; raw[i * 3] = p & 255; raw[i * 3 + 1] = (p >>> 8) & 255; raw[i * 3 + 2] = (p >>> 16) & 255; } }
  const name = path.join(out, `w${String(n).padStart(2, '0')}`); await sharp(raw, { raw: { width: S, height: S, channels: 3 } }).png().toFile(`${name}.png`);
  fs.writeFileSync(`${name}.json`, JSON.stringify({ n, id: b.id, kind: w.kind, light: w.light, air: w.thick, water: w.water, past: w.past?.list.filter((e) => e.what !== 'basin' && e.what !== 'scarp').map((e) => e.what).join(' ') })); console.log(n, b.id, w.kind, Date.now() - from, 'ms');
} })();
