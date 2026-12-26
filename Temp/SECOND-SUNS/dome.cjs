/* THE WHOLE DOME OF THE SKY AS ONE SUN GOES DOWN: every way from the horizon to the zenith, each piece of sky counted by how large it is; READ off, a mild world, no clouds.
     node Temp/SECOND-SUNS/dome.cjs <depth of air> [law]     laws: `now` (the tree's), or one of LAWS below, laid over it
   It says, every two degrees from 25 to 9 under: the dome's light (of 255, and as light adds up: linear, in thousandths), the evening off and on; and by how far from the sun. Then what each rule asks. */
'use strict';
const { load, fly } = require('../terrain-readable/lib.cjs');
const [W, H] = [240, 136], S = 'sunair.ts', { LAWS } = require('./dome-laws.cjs');
const un = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const eye = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255), LIN = Float64Array.from({ length: 256 }, (_, n) => (n / 255) ** 2.2), lin = (c) => 1000 * (0.2126 * LIN[c & 255] + 0.7152 * LIN[(c >>> 8) & 255] + 0.0722 * LIN[(c >>> 16) & 255]);
/** The dome at one depth of air, every two degrees, evening off and on: { ups, seen: { 'on?/degrees': { all, light, full, bands } } }. */
function domeOf(depth, edits = [], high = true) {
// (`high` false: without the blue overhead, terrain/overhead.ts: the gold by itself.)
// (The low sky's colour glides with the sun's height since 2026-12-25, with the evening on: here in both, so that what is counted is the glow's own light.)
const L = load({ plants: [['globe.ts', 'if (!covered || !EVENING.on || !SECOND_SKY.on) return air.sky[airBin(mu)];', 'if (!covered || !SECOND_SKY.on) return air.sky[airBin(mu)];'], ...edits.map(([from, to]) => [S, from, to]), ...(high ? [] : [['overhead.ts', 'HIGH_AIR = { on: true', 'HIGH_AIR = { on: false']])] });
const g = un([0.3, 0.5, 0.81]), over = { g, t: un(cross(g, [0, 0, 1])) }, ups = Array.from({ length: 18 }, (_, k) => 25 - 2 * k);
// The looks that cover it: eight round at 17 degrees up (from under the horizon to 45), three at 72. (Toward the sun and with one's back to it the far land under the horizon is in them.)
const LOOKS = [...[0, 45, 90, 135, 180, 225, 270, 315].map((a) => [a, 17]), ...[0, 120, 240].map((a) => [a, 72])].map((q) => q.map((v) => (v * Math.PI) / 180));
const [AZ, EL] = [72, 40], DIP = Math.acos(1 / 1.01), BANDS = [[0, 20], [20, 45], [45, 70], [70, 90], [90, 120], [120, 181]];
// (The bench draws through this one: its own camera turned to the look in hand.)
const drawn = L.T.terrainDraw, seen = {}; let hook = drawn; L.T = Object.create(L.T, { terrainDraw: { value: (...a) => hook(...a) } });
for (const on of [false, true]) for (const up of ups) {
  L.Air.EVENING.on = on; L.FIN.READ.on = false; L.T.SKYCOVER.depth = depth;
  const e = (up * Math.PI) / 180, sums = Array.from({ length: AZ * EL }, () => [0, 0, 0]); let look = 0, cam = null, sun = null, fov = 0.5; const land = { toward: [0, 0], back: [0, 0] };
  hook = (ts, w, px, ww, hh, v) => {
    const c = v.camera, f = un([c.fx, c.fy, c.fz]), ahead = un(f.map((q, i) => q - g[i] * dot(f, g))), right = un([c.rx, c.ry, c.rz]), [a, p] = LOOKS[look % LOOKS.length];
    const flat = ahead.map((q, i) => q * Math.cos(a) + right[i] * Math.sin(a)), r = right.map((q, i) => q * Math.cos(a) - ahead[i] * Math.sin(a)), F = flat.map((q, i) => q * Math.cos(p) + g[i] * Math.sin(p)), D = flat.map((q, i) => q * Math.sin(p) - g[i] * Math.cos(p));
    cam = { F, D, r, ahead, right }; fov = v.fovHalf;
    return drawn(ts, w, px, ww, hh, { ...v, camera: { ...c, fx: F[0], fy: F[1], fz: F[2], dx: D[0], dy: D[1], dz: D[2], rx: r[0], ry: r[1], rz: r[2] } });
  };
  fly(L, { kind: 'temperate', path: 'still', away: 1.01, frames: LOOKS.length, W, H, over, clouds: false, user: 0, suns: (_n, at) => { sun = at.g.map((v, i) => v * Math.sin(e) + at.t[i] * Math.cos(e)); return { first: sun }; } }, (f) => {
    const k = Math.tan(fov), { F, D, r, ahead, right } = cam;
    for (let y = 0; y < H; y += 1) for (let x = 0; x < W; x += 1) {
      const [u, v] = [(x + 0.5 - W / 2) / (H / 2), (y + 0.5 - H / 2) / (H / 2)], way = un(F.map((q, i) => q + (r[i] * u + D[i] * v) * k)), high = dot(way, g);
      // (And the far land and sea just under it, where the haze lies: how golden, its red over its blue, looking toward the sun and with one's back to it.)
      if (high < -Math.sin(DIP) - 0.004 && high > -Math.sin(DIP) - 0.05 && (look === 0 || look === 4)) { const c = f.px[y * W + x], on2 = look === 0 ? land.toward : land.back; on2[0] += (c & 255) - ((c >>> 16) & 255); on2[1] += 1; }
      if (high < -Math.sin(DIP) + 0.03) continue;
      const b = Math.min(EL - 1, Math.floor(((high + Math.sin(DIP)) / (1 + Math.sin(DIP))) * EL)) * AZ + (Math.floor(((Math.atan2(dot(way, right), dot(way, ahead)) + Math.PI) / (2 * Math.PI)) * AZ) % AZ), c = f.px[y * W + x];
      sums[b][0] += eye(c); sums[b][1] += lin(c); sums[b][2] += 1;
    }
    look += 1;
  });
  // (Every place of the dome is as large as every other: its mean is all of it added up.)
  let [all, light, n] = [0, 0, 0]; const bands = BANDS.map(() => [0, 0]);
  for (let j = 0; j < EL; j += 1) for (let i = 0; i < AZ; i += 1) {
    const s = sums[j * AZ + i]; if (s[2] === 0) continue;
    const high = ((j + 0.5) / EL) * (1 + Math.sin(DIP)) - Math.sin(DIP), a = ((i + 0.5) / AZ) * 2 * Math.PI - Math.PI, flat = Math.sqrt(Math.max(0, 1 - high * high)), from = (Math.acos(Math.max(-1, Math.min(1, high * Math.sin(e) + flat * Math.cos(a) * Math.cos(e)))) * 180) / Math.PI;
    all += s[0] / s[2]; light += s[1] / s[2]; n += 1; const b = bands[BANDS.findIndex(([lo, hi]) => from >= lo && from < hi)]; b[0] += s[0] / s[2]; b[1] += 1;
  }
  seen[`${on}/${up}`] = { all: all / n, light: light / n, full: n / (AZ * EL), bands: bands.map(([s, m]) => (m > 0 ? s / m : NaN)), land: { toward: land.toward[0] / Math.max(1, land.toward[1]), back: land.back[0] / Math.max(1, land.back[1]), cells: land.back[1] } };
}
return { ups, seen, BANDS };
}
module.exports = { domeOf };
if (require.main === module) {
const depth = Number(process.argv[2]), law = process.argv[3] ?? 'now';
if (law !== 'now' && LAWS[law] === undefined) throw new Error(`no law ${law}`);
const { ups, seen, BANDS } = domeOf(depth, law === 'now' ? [] : LAWS[law]);
const rise = (get) => { let [least, most, at] = [Infinity, 0, 0]; for (const up of ups) { const v = get(seen[`true/${up}`]); if (v - least > most) [most, at] = [v - least, up]; least = Math.min(least, v); } return `${most.toFixed(1)} (at ${at})`; };
console.log(`DOME ${law} air ${depth}: ${(100 * seen['true/25'].full).toFixed(0)}% of the dome seen; by degrees from the sun ${BANDS.map((b) => b.join('-')).join(' ')}`);
for (const up of ups) { const [a, b] = [seen[`false/${up}`], seen[`true/${up}`]]; console.log(`DOME ${law} air ${depth} ${String(up).padStart(3)} up: off ${a.all.toFixed(1)} / ${a.light.toFixed(1)}, on ${b.all.toFixed(1)} / ${b.light.toFixed(1)} | on, by distance ${b.bands.map((v) => v.toFixed(0)).join(' ')} | off ${a.bands.map((v) => v.toFixed(0)).join(' ')}`); }
console.log(`RULE ${law} air ${depth}: the whole dome rises by ${rise((q) => q.all)} of 255, ${rise((q) => q.light)} thousandths as light adds up; beyond 90 degrees from the sun ${rise((q) => q.bands[4])}, beyond 120 ${rise((q) => q.bands[5])}; the old sky's own dome ${['all', 'light'].map((key) => { let [least, most] = [Infinity, 0]; for (const up of ups) { const v = seen[`false/${up}`][key]; most = Math.max(most, v - least); least = Math.min(least, v); } return most.toFixed(1); }).join(' and ')}; at 5 up ${seen['true/5'].bands.map((v) => v.toFixed(0)).join(' ')}, its light ${seen['true/5'].light.toFixed(1)}`);
}
