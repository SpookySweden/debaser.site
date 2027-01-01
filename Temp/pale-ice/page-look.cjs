/** An ice world on the page's own way: CYCLICAL OMEGA played, flown to it and down; twelve pictures, both switches off (above) and PALE.ice on (below). node Temp/pale-ice/page-look.cjs <folder> <system>/<planet>, one that is there at that hour (at most systems' first worlds aren't yet) */
const fs = require('node:fs'); const path = require('node:path'); const { spawnSync } = require('node:child_process'); const sharp = require('sharp'); const ROOT = path.join(__dirname, '..', '..'); const W = 455, H = 256, MANY = 12;
if (process.argv[2] === '--play') {
  const S = require('../SPLIT-OMEGA/same-sky.cjs'); const L = S.loader(ROOT); const [on, nth, out] = [process.argv[3] === '1', process.argv[4], process.argv[5]];
  const G = L.of('starfieldplus/terrain/globe.ts'), P = L.of('starfieldplus/terrain/planet.ts'); G.PALE.ice = on; const p = S.omega(L, {}, { wide: true }); const g = p.sky();
  // (The site's own dyes, not that bench's made-up ones.)
  const E = L.of('engine.ts'); const themes = L.of('../ui/themes.ts'); const dyes = {}; for (const [name, hex] of Object.entries(themes.DYES)) { const n = name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`); if (E.DYES.includes(n)) dyes[n] = E.pixelFromHex(hex); }
  const O = L.of('cyclical/dive.ts'); const def = p.v; const pixels = new Uint32Array(W * H);
  const [k, planet] = process.argv[4].split('/').map(Number);
  S.SIM(L).goTo(g, k, p.gv(), planet); for (let n = 0; n < 1500 && !(g.visit?.arrive >= 1); n += 10) p.skip(10); p.run(60, 60); void P; const said = []; const keep = (n) => { O.omegaEngine.render(p.state, def, pixels, dyes, p.env); fs.writeFileSync(path.join(out, `${on ? 1 : 0}-${n}.raw`), Buffer.from(pixels.buffer)); said.push([n, S.SIM(L).terrainAway(g)?.toFixed(3) ?? 'afar']); };
  keep(0); for (let n = 1; n < MANY; n += 1) { S.down(p, 4); keep(n); } process.stdout.write(`\n@s${k}p${planet} ${said.map((s) => s.join(':')).join(' ')}\n`); process.exit(0);
}
(async () => {
  const out = process.argv[2]; const nth = process.argv[3] ?? '207/0'; fs.mkdirSync(out, { recursive: true });
  for (const on of [0, 1]) { const r = spawnSync(process.execPath, [__filename, '--play', String(on), nth, out], { encoding: 'utf8', maxBuffer: 1e8 }); console.log(on ? 'on ' : 'off', /@.*/.exec(r.stdout ?? '')?.[0] ?? (r.stderr || r.stdout).slice(-600)); }
  const parts = []; let changed = []; for (let n = 0; n < MANY; n += 1) { const px = [0, 1].map((on) => new Uint32Array(new Uint8Array(fs.readFileSync(path.join(out, `${on}-${n}.raw`))).buffer)); changed.push(px[0].reduce((s, c, i) => s + (c !== px[1][i] ? 1 : 0), 0)); for (const on of [0, 1]) { const raw = Buffer.alloc(W * H * 3); for (let i = 0; i < W * H; i += 1) { raw[i * 3] = px[on][i] & 255; raw[i * 3 + 1] = (px[on][i] >>> 8) & 255; raw[i * 3 + 2] = (px[on][i] >>> 16) & 255; } parts.push({ input: await sharp(raw, { raw: { width: W, height: H, channels: 3 } }).png().toBuffer(), left: (n % 4) * (W + 6), top: ((n >> 2) * 2 + on) * (H + 6) }); fs.rmSync(path.join(out, `${on}-${n}.raw`)); } }
  console.log(`cells that differ, picture by picture: ${changed.join(' ')}`);
  await sharp({ create: { width: 4 * (W + 6), height: 6 * (H + 6), channels: 3, background: '#303030' } }).composite(parts).png().toFile(path.join(out, `page-${nth.replace('/', '-')}.png`));
})();
