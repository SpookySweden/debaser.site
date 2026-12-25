// The sheets for the eye. node Temp/one-ink/stills.cjs [today,three,air,both]; needs the looks (look-dump.cjs). Written to docs/lanes/one-ink-one-air/stills/.
const fs = require('node:fs'), path = require('node:path'), { execFileSync } = require('node:child_process'), C = require('./compose.cjs'), png = require('./png.cjs');
const TO = path.join(__dirname, '..', '..', 'docs', 'lanes', 'one-ink-one-air', 'stills'); fs.mkdirSync(TO, { recursive: true });
const want = (process.argv[2] ?? 'today,three,air,both').split(','), raw = (f) => { const b = fs.readFileSync(path.join(C.OUT, f)); return new Uint32Array(b.buffer, b.byteOffset, b.byteLength / 4); };
let no = 0; const save = (px, d) => { const f = path.join(C.OUT, `s-${process.pid}-${no += 1}.png`); png(f, px, d.W, d.H); return f; };
const PITCH = { eye: -5, over: -20, four: -33, forty: -48, far: -58 };
/** One picture. The ground's page where it has land, the map behind it where it has none, the site's sky over both. */
function shot(name, page, o = {}) {
  const d = C.read(name), H = C.hour(d.sun, o.heat ?? 0.4, o.thick === 0 ? 0.02 : o.thick ?? 0.8), a = d[page] ? C.lay(d, page, { ...o, hour: H }) : null;
  if (page === 'ground' && d.map) { const b = C.lay(d, 'map', { ...o, hour: H }); for (let i = 0; i < a.length; i += 3) if (a[i] < 0 && !(d.map.at[(i / 3) * 14] === 20 && d.map.at[(i / 3) * 14 + 4] < 3000)) { /* (The map's line of the river one stands at would fill the sky.) */ a[i] = b[i]; a[i + 1] = b[i + 1]; a[i + 2] = b[i + 2]; } }
  const p = (PITCH[name.split('-')[1]] * Math.PI) / 180, foc = d.W / 2 / Math.tan((37 * Math.PI) / 180), yaw = d.yaw ?? 0, cp = Math.cos(p), sp = Math.sin(p), cy = Math.cos(yaw), sy = Math.sin(yaw);
  const sky = (x, y) => { if (o.air === 'none' || o.thick === 0) return [6, 8, 14]; const u = (x + 0.5 - d.W / 2) / foc, v = (y + 0.5 - d.H / 2) / foc, wx = cy * cp + u * sy + v * cy * sp, wy = sy * cp - u * cy + v * sy * sp, wz = sp - v * cp, l = 1 / Math.hypot(wx, wy, wz), px = H.sky.at(wx * l, wy * l, Math.max(0, wz * l), H.sky.screenBayer(x, y)); return [px & 255, (px >>> 8) & 255, (px >>> 16) & 255]; };
  return save(C.picture(d, a, sky), d);
}
const sheet = (file, cols, tops, sides, pics, k = 1) => execFileSync('python3', [path.join(__dirname, 'sheet.py'), path.join(TO, file), JSON.stringify({ cols, tops, sides, pics, k })], { stdio: 'inherit' });
if (want.includes('today')) { const d = C.read('home-four-noon'); sheet('seam-today.png', 2, ['the map from 4 km, today', 'the ground from 4 km, today'], [], [save(raw('home-four-noon.map.px'), d), save(raw('home-four-noon.ground.px'), d)]); }
if (want.includes('three')) { const w = [0, 0.5, 1]; sheet('three-inks.png', 3, ['A  the ground goes to the map', 'B  half way', 'C  the map goes to the ground'], ['the map', 'the ground'], [...w.map((way) => shot('home-four-noon', 'map', { way })), ...w.map((way) => shot('home-four-noon', 'ground', { way }))]); }
if (want.includes('air')) { const airs = [{ thick: 0.8 }, { thick: 0.15 }, { thick: 0 }], rows = [['eye', 'ground'], ['over', 'ground'], ['four', 'ground'], ['forty', 'map'], ['far', 'map']]; sheet('one-air.png', 3, ['an air like ours', 'thin air', 'no air'], ['1.7 m', '160 m', '4 km', '40 km', '400 km'], rows.flatMap(([v, page]) => airs.map((o) => shot(`home-${v}-noon`, page, o)))); }
if (want.includes('both')) { const suns = [['noon', 0.4], ['low', 0.4], ['noon', 0.05], ['low', 0.05]]; sheet('both.png', 4, ['noon', 'a low sun', 'a red sun, noon', 'a red sun, low'], ['the map', 'the ground', 'from 1.7 m'], [['four', 'map'], ['four', 'ground'], ['eye', 'ground']].flatMap(([v, p]) => suns.map(([s, heat]) => shot(`home-${v}-${s}`, p, { heat })))); }
for (const f of fs.readdirSync(C.OUT)) if (f.startsWith(`s-${process.pid}-`)) fs.unlinkSync(path.join(C.OUT, f));
