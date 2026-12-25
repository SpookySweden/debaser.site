// The bench of WORLD PASTS: a world with its past, drawn on paper from orbit, a cell at a time by the site's own laws (no card needed).
const path = require('node:path'); const sharp = require('sharp'); const { load, paletteOf } = require('../terrain-readable/lib.cjs');
const TERRAIN = path.join(__dirname, '../../app/lib/backdrops/starfieldplus/terrain');
function open(all = []) { const plants = all.filter(([f]) => !f.startsWith('round/')); const own = {};
  // (The bench plants in the land's own files only; one in round/ goes by the loader's way in.)
  for (const [f, a, b] of all.filter(([n]) => n.startsWith('round/'))) { const fs = require('node:fs'); const t = fs.readFileSync(path.join(TERRAIN, f), 'utf8'); if (!t.includes(a)) throw new Error(`plant not found in ${f}`); const at = path.join(fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'pasts-')), 'planted.ts'); fs.writeFileSync(at, t.replace(a, b)); own[f] = at; }
  let P; let D; let S; let K; const L = load({ plants, more: (get) => { P = get(path.join(TERRAIN, 'past.ts')); S = get(path.join(TERRAIN, 'noise.ts')); D = get(path.join(TERRAIN, 'round/paper-dead.ts')); K = get(path.join(TERRAIN, 'kept.ts')); } }); L.FIN.READ.on = false; L.P = P; L.D = D; if (Object.keys(own).length) { const { makeLoader } = require('../terrain-bake2/loader.cjs'); L.D = makeLoader(Object.fromEntries(Object.entries(own).map(([f, at]) => [path.join(TERRAIN, f), at])))(path.join(TERRAIN, 'round/paper-dead.ts')); } L.N = S; L.KEPT = K; L.all = L.Bo.makeBodies(L.systems); return L; }
/** Every planet with ground: { b, sun }. */
const grounds = (L) => L.all.flatMap((s) => s.bodies.filter((b) => b.kind !== 'gas' && b.kind !== 'anomaly' && b.moon === -1 && b.planet >= 0).map((b) => ({ b, sun: s.suns[0] })));
const worldOf = (L, id, on = true) => { const g = grounds(L).find((o) => o.b.id === id) ?? L.all.flatMap((q) => q.bodies.map((b) => ({ b, sun: q.suns[0] }))).find((o) => o.b.id === id); L.P.PASTS.on = on; const w = L.T.makeWorld(g.b, g.sun); L.P.PASTS.on = false; return Object.assign(w, { body: g.b, sun: g.sun }); };
/** A world's own colour, as today's ground shows it: its highland's middle tone. */
function colourOf(L, w) { const past = w.past; w.past = undefined; const pal = paletteOf(L); const pick = (list, at) => pal[list[Math.min(list.length - 1, Math.floor(at * list.length))]]; const sys = L.systems[w.body.system]; const colour = pick(L.dyes.PLANET_DYES, sys.planets[w.body.planet].tone % 1); const all = L.PAL.huedPaletteOf(w, pal, { world: colour, sun: pick(L.dyes.SUN_HEAT, sys.heat) }); w.past = past; const c = all[(all.length > L.Biome.BIOMES * 5 ? L.Biome.BIOMES : 0) * 5 + L.Biome.BIOME.REGOLITH * 5 + 2]; return [c & 255, (c >>> 8) & 255, (c >>> 16) & 255]; }
const unit = (v) => { const l = Math.hypot(...v); return v.map((x) => x / l); }; const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Height, slope and lava at a place: the land itself read broad (6 cells: its ribs are no crumbs), what happened to it as fine as a cell shows. The two are laid together just as planet.ts `sampleBefore` does. */
function groundAt(L, w, p, fp) { const past = w.past; w.past = undefined; L.T.sample(w, ...p, fp * 6, true); const G = [L.PLANET.OUT[1], L.PLANET.OUT[2], L.PLANET.OUT[3]]; const own = L.T.sample(w, ...p, fp * 1.2, false); w.past = past; const h = L.P.pastAt(past, ...p, fp * 1.35, own, true); const F = L.P.PAST; return { h, O: G.map((v, k) => v * F[0] + F[k + 1]), lava: F[4] > 0 }; }
/** What little a dry world has besides its ground, asked of the site's own law of kinds (biome.ts). */
function dryAt(L, w, p, fp, h) { const B = L.Biome.BIOME; const past = w.past; w.past = undefined; L.T.sample(w, ...p, fp * 2.5, true); const O = L.PLANET.OUT; const b = L.T.biomeAt(w, ...p, h, Math.hypot(O[1], O[2], O[3]) * 0.0012, 0.5); w.past = past; const cold = b === B.ICE || b === B.SNOW || L.T.isSeaIce(b); return { wet: h < 0 && w.hasSea, cold, burnt: b === B.LAVA || b === B.BASALT || b === B.ASH, green: GREEN.some((k) => B[k] === b) }; }
const GREEN = ['GRASS', 'SAVANNA', 'FOREST', 'BOREAL', 'JUNGLE', 'WETLAND'];
/** Its clouds, laid by the one door (globe.ts `cloudAt`) under the weather `grid`, the sun over longitude `sunLon`: hard-edged, in the page's two inks. */
function cloudsOf(L, w, grid, sunLon) { if (grid === null) return null; const detail = L.G.detailOf(w); const g = { cloud: grid.cloud, storm: grid.storm, rows: L.C.LAT, cols: L.C.LON, sunAt: grid.sunAt, eye: grid.eye }; const f = (p) => L.G.cloudAt(g, detail, ...p, sunLon, 0); const own = colourOf(L, w); f.inks = [0.8, 0.5].map((by) => own.map((v) => v + (255 - v) * by)); return f; }
/** The ball from `away` radii off over place `g`, `S` cells across, the sun `sun` (a unit vector): S x S x 3 bytes. */
function ball(L, w, { g, sun, S = 270, away = 1.8, fill = 0.735, ink, kinds = null, up: top = null, steeper = 60, cloud = null }) {
  const out = Buffer.alloc(S * S * 3); const right = top ? cross(top, g) : unit(cross([0, 1, 0], g)); const up = top ?? cross(g, right); const inks = L.D.deadInks(...(ink ?? colourOf(L, w)));
  const limb = 1 / Math.sqrt(away * away - 1); const TALL = steeper * 0.0012; const far = [];
  for (let j = 0; j < S; j += 1) for (let i = 0; i < S; i += 1) {
    const u = (((i + 0.5) / S) * 2 - 1) / fill * limb; const v = -(((j + 0.5) / S) * 2 - 1) / fill * limb; const d = unit([0, 1, 2].map((n) => -g[n] + right[n] * u + up[n] * v)); const o = g.map((x) => x * away);
    const b = o[0] * d[0] + o[1] * d[1] + o[2] * d[2]; const q = b * b - (away * away - 1); const k = (j * S + i) * 3; out[k] = 7; out[k + 1] = 8; out[k + 2] = 12; if (q <= 0) continue;
    const t = -b - Math.sqrt(q); const p = unit(o.map((x, n) => x + d[n] * t)); const face = -(p[0] * d[0] + p[1] * d[1] + p[2] * d[2]); const mu = p[0] * sun[0] + p[1] * sun[1] + p[2] * sun[2];
    const cell = (2 * limb * (away - 1)) / S / fill; const fp = Math.min(0.05, cell / Math.max(0.25, face)); const { h, O, lava } = groundAt(L, w, p, fp);
    const steep = Math.hypot(...O) * 0.0012; const shaded = L.P.underMountain?.(w.past, ...p, h, sun, TALL) ?? false; const tear = L.N.snoise(w.past.lobes, p[0] * 60, p[1] * 60, p[2] * 60);
    const own = L.D.dryKind !== undefined && !w.past.dead; const on = own ? dryAt(L, w, p, fp, h) : null; const kind = own ? L.D.dryKind(w.past, ...p, h, steep, lava, tear, (cell * t) / (away - 1), on) : L.D.deadKind(w.past, ...p, h, steep, lava, tear, (cell * t) / (away - 1)); const torn = L.P.tornLight?.(w.past, ...p, fp) ?? 1; const air = w.thick > 0.15 ? w.thick : 0; if (kinds) kinds[j * S + i] = kind + 1;
    const n = unit(p.map((x, m) => x - O[m] * TALL)); let light = 1;
    // (The sun for the slopes no higher than 40 degrees over the ground.)
    let s = sun; if (mu > 0.643) { const flat = unit(sun.map((x, m) => x - mu * p[m])); s = p.map((x, m) => x * 0.643 + flat[m] * 0.766); }
    const level = Math.max(0.0, p[0] * s[0] + p[1] * s[1] + p[2] * s[2]); light = shaded ? 0 : L.D.lightOn((n[0] * s[0] + n[1] * s[1] + n[2] * s[2]) * torn, level); if (kind === 7) light = 1;
    let c = L.D.inLight([inks[kind * 3], inks[kind * 3 + 1], inks[kind * 3 + 2]], light, air);
    // Toward night in three hard steps.
    const low = mu + (torn - 1) * 0.35; const under = cloud === null ? 0 : cloud(p); if (under > 0) { const [lit, shade] = cloud.inks; c = (under < 0.06 ? shade : lit).slice(); } const dusk = low > 0.3 ? 1 : low > 0.17 ? 0.8 : low > 0.06 ? 0.56 : low > -0.02 ? 0.3 : 0.07; c = c.map((x, m) => x * dusk + [4, 5, 10][m] * (1 - dusk)); for (let m = 0; m < 3; m += 1) out[k + m] = Math.round(c[m]);
  }
  return out;
}
const save = async (parts, file, scale = 4) => { const W = parts.reduce((s, p) => s + p.w, 0) + 12 * (parts.length + 1); const H = Math.max(...parts.map((p) => p.h)) + 24; let x = 12; const list = parts.map((p) => { const o = { input: p.px, raw: { width: p.w, height: p.h, channels: 3 }, left: x, top: 12 }; x += p.w + 12; return o; }); const flat = await sharp({ create: { width: W, height: H, channels: 3, background: { r: 7, g: 8, b: 12 } } }).composite(list).removeAlpha().raw().toBuffer(); await sharp(flat, { raw: { width: W, height: H, channels: 3 } }).resize(W * scale, H * scale, { kernel: 'nearest' }).png({ palette: true }).toFile(file); };
module.exports = { groundAt, cloudsOf, open, grounds, worldOf, colourOf, ball, save, unit, cross, load };
