// THE LIGHT AT EVERY HOUR, its bench: the prepared landing's own files (public/land) in the drawer's bench page, under a sun that goes round with the day. No land is grown.
//   LIGHT_FROM=before: the same with the drawer as it was before this lane (Temp/land-for-all/out/before, an archive of the land's own line, check-land-light.cjs makes it).
const path = require('node:path'), HERE = path.join(__dirname, '../../..'), ROOT = process.env.LIGHT_FROM === 'before' ? path.join(__dirname, '../out/before') : HERE, TEMP = path.join(ROOT, 'Temp');
// (The bench would sum up a whole ball before it opens; the page's files bring theirs.)
for (const f of ['land-record/ball.cjs', 'ball-map/courses.cjs']) { const p = path.join(TEMP, f); require(p).ready = async () => 0; }
const W = require(path.join(TEMP, 'round-ground/world.cjs')), LISTS = require(path.join(TEMP, 'fly-the-land/lists.cjs')), F = require(path.join(TEMP, 'round-ground/fall.cjs')), { stage } = require(path.join(TEMP, 'round-ground/stage.cjs')), { png } = require(path.join(HERE, 'Temp/world-ladder/lib.cjs'));
const fs = require('node:fs'), OUT = path.join(__dirname, '../out'), D = Math.PI / 180, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const place = (() => { const b = fs.readFileSync(path.join(HERE, 'public/land/ball.bin')); return JSON.parse(b.subarray(4, 4 + b.readUInt32LE(0))).place; })();
const C = W.code(), frame = (q) => { const l = Math.hypot(q[0], q[2]), e = [q[2] / l, 0, -q[0] / l]; return [e, [q[1] * e[2], q[2] * e[0] - q[0] * e[2], -q[1] * e[0]], q]; };
/** THE DAY: the sun `t` of the way round (0 midnight, 0.5 noon), standing over the line: at this landing (25 degrees south) it climbs to 65 degrees and sinks as far under. */
const sunAt = (t, q = place.at) => { const noon = Math.atan2(q[2], q[0]), a = noon + (t - 0.5) * -2 * Math.PI; return [Math.cos(a), 0, Math.sin(a)]; };
const highOf = (s, q = place.at) => Math.asin(dot(s, q)) / D;
/** When in the afternoon (or, `morning`, before noon) the sun stands so high. */
const when = (high, morning = false) => { let a = 0.5, b = 1; for (let k = 0; k < 60; k += 1) { const m = (a + b) / 2; if (highOf(sunAt(m)) > high) a = m; else b = m; } return morning ? 1 - a : a; };
const HEIGHTS = { space: 8.9e6, '400km': 4e5, '4km': 4000, '160m': 160, bank: 1.7 };
const eyeOf = (up, w = 600, h = 323) => F.eyeAt(C, place, up, w, h);
async function open(o = {}) { LISTS.asBench(); W.OUT = path.join(TEMP, 'fly-the-land/out/lists'); const S = await stage({ w: 600, h: 323, ...o }); await LISTS.squares(S.page); if (o.things !== false) await S.things(); return S; }
module.exports = { HERE, ROOT, TEMP, OUT, W, C, F, png, place, frame, sunAt, highOf, when, HEIGHTS, eyeOf, open, dot, D };
/* ---- The light, by the site's own sums (round/light-now.ts), and the sky behind. */
const { makeLoader, TERRAIN } = require(path.join(HERE, 'Temp/terrain-bake2/loader.cjs')), get = makeLoader({}), NOW = get(path.join(TERRAIN, 'round/light-now.ts')), ENGINE = get(path.join(HERE, 'app/lib/backdrops/engine.ts')), { behind } = require(path.join(TEMP, 'round-ground/hour.cjs'));
const palette = (() => { const o = {}; for (const [name, hex] of Object.entries(get(path.join(HERE, 'app/lib/ui/themes.ts')).DYES)) { const n = name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`); if (ENGINE.DYES.includes(n)) o[n] = ENGINE.pixelFromHex(hex); } return o; })();
/** An hour: the sun's way, its heat; another sun; what hangs in the night. */
const hourOf = (sun, { heat = 0.4, thick = 0.8, two = null, nights = [] } = {}) => ({ sun, heat, thick, L: { sun, heat, two, nights } });
const unit = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
const lookAt = (H, eye) => { const g = unit(eye.at), away = Math.hypot(...eye.at) / C.RADIUS; return NOW.lookAt(palette, NOW.litOver(g, H.sun, away), H.sun, eye.ahead, H.heat, H.thick, H.L); };
/** The cells behind the land: the site's sky under each sun, the lighter of the two cell by cell. */
function skyOf(H, eye) { const [e, n, u] = frame(place.at), one = (s, heat) => behind(eye, place.at, { local: [e, n, u].map((v) => dot(s, v)), heat, thick: H.thick }), a = one(H.sun, H.heat); if (H.L.two) { const b = one(H.L.two.way, H.L.two.heat ?? 0.4); for (let k = 0; k < a.length; k += 1) a[k] = Math.max(a[k], b[k] * (H.L.two.lit > 0.5 ? 1 : H.L.two.lit * 2)); } return a; }
Object.assign(module.exports, { NOW, palette, hourOf, lookAt, skyOf, ENGINE, unit });
