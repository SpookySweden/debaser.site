// The small bench picture: ours beside the bench's (where Temp/living-ground/ is there): the WORLD step from orbit, and one COUNTRY piece from above.
// node Temp/land-by-rain/pictures.cjs [--out folder] [--kind temperate --nth 11]: world.png, country.png. Plain shading, no tiles, no look: only the land's shape and its water.
const fs = require('node:fs'); const path = require('node:path'); const sharp = require('sharp');
const { load, worldOf, growAt, spots, heightAt, ROOT } = require('./lib.cjs');
const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const OUT = path.resolve(opt('out', path.join(ROOT, 'docs/lanes/land-by-rain'))); const kind = opt('kind', 'temperate'), nth = +opt('nth', 11);
const L = load(); const w = worldOf(L, kind, nth); const land = L.pieces.makeLand(w); land.world = L.pieces.whole(L.pieces.worldSteps(w)); const [q] = spots(L, land, 1);
const beside = kind === 'temperate' && nth === 11 && fs.existsSync(path.join(ROOT, 'Temp/living-ground/round.cjs')) ? require('../living-ground/round-world.cjs') : null;
const R = beside === null ? null : beside.makeRound(beside.terrain(), beside.terrain().worldOf());
const el = Math.hypot(q[2], q[0]); const E = [q[2] / el, 0, -q[0] / el], U = [q[1] * E[2], q[2] * E[0] - q[0] * E[2], -q[1] * E[0]];
const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/** The land's own tone: by height and rain; lit from the upper left. */
const tone = (h, wet, light, river) => { if (h <= 0) return mix([52, 92, 140], [24, 44, 92], Math.min(1, -h * 4)); if (river) return [86, 150, 190]; const low = mix([196, 172, 120], [84, 128, 70], Math.min(1, wet * 1.8)); return mix(low, [168, 160, 156], Math.min(1, h * 1.6)).map((v) => Math.min(255, v * light)); };
async function draw(file, wide, l) {
  const M = 700, GAP = 12; const sides = R === null ? 1 : 2; const W = M * sides + GAP * (sides - 1); const px = Buffer.alloc(W * M * 3, 8);
  const ours = { h: (z) => heightAt(L, land, l, z), wet: (z) => { L.ball.netAt(...z); return L.ball.onNet(land.world.wet); }, river: (z) => (l === 0 ? land.world.area[L.ball.cellAt(...z)] > 6e-3 : (L.ask.landAt(land, ...z, L.ball.SIZE[l] / 1.4) && L.ask.PLACE.river > 0)) };
  const theirs = R === null ? null : { h: (z) => (l === 0 ? R.worldAt(R.world.h, z) : R.mixed(R.sayAt(l, z), 'h')), wet: ours.wet, river: (z) => (l === 0 ? R.world.area[R.cellAt(z)] > 6e-3 : R.mixed(R.sayAt(l, z), 'line') > 0) };
  if (l > 0) growAt(L, land, l, q);
  for (const [n, g] of [ours, theirs].slice(0, sides).entries()) for (let y = 0; y < M; y += 1) for (let x = 0; x < M; x += 1) {
    const u = ((x + 0.5) / M - 0.5) * wide, v = (0.5 - (y + 0.5) / M) * wide; const rr = u * u + v * v; if (l === 0 && rr >= 1) continue;
    const back = l === 0 ? Math.sqrt(1 - rr) : 1; const z = unit(q.map((s, i) => s * back + u * E[i] + v * U[i])); const s = L.ball.SIZE[l] * 0.7;
    const a = g.h(z), b = g.h(unit(z.map((c, i) => c - s * E[i] + s * U[i]))); const light = Math.max(0.45, Math.min(1.5, 1 + ((a - b) / s) * [0.05, 0.02, 0.012][l]));
    const c = tone(a, g.wet(z), light, g.river(z)); const o = (y * W + x + n * (M + GAP)) * 3; for (let i = 0; i < 3; i += 1) px[o + i] = c[i];
  }
  fs.mkdirSync(OUT, { recursive: true }); await sharp(px, { raw: { width: W, height: M, channels: 3 } }).png({ palette: true }).toFile(path.join(OUT, file)); console.log(path.join(OUT, file));
}
(async () => { await draw(`world${kind === 'temperate' && nth === 11 ? '' : `-${kind}-${nth}`}.png`, 2.1, 0); await draw(`country${kind === 'temperate' && nth === 11 ? '' : `-${kind}-${nth}`}.png`, 0.12, 2); })();
