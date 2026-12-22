// Dots darker than the page, close up at a star of HOME: before (another tree) and after, on two pages.
//   BEFORE_TREE=<folder with app/lib> node Temp/NIGHT-SKY/dark-dots.cjs <out folder>
// Left before, right after; the default theme's page above, SIGNAL's below (where next to nothing may change).
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), M = require('node:module');
const { spawnSync } = require('node:child_process');
const [out, page, when] = process.argv.slice(2);
const PAGES = { brown: [48, 20, 4], signal: [3, 7, 5] };
const file = (p, w) => path.join(os.tmpdir(), `dark-dots-${p}-${w}.bin`);
const tool = (ground) => {
  const at = path.join(__dirname, 'dark-dots-pictures.cjs');
  const src = fs.readFileSync(path.join(__dirname, 'pictures.cjs'), 'utf8').replace('const GROUND = rgb(', `const GROUND = E.pixel(${ground.join(', ')}); const GROUND_WAS = rgb(`);
  const m = new M(at); m.filename = at; m.paths = M._nodeModulePaths(__dirname); m._compile(src, at); return m.exports;
};
if (page !== undefined) {
  const P = tool(PAGES[page]);
  const p = P.into({ kind: 'home', hour: 20 });
  P.stand(p, P.near(p.sky, 0.5), { zoom: 0.05 });
  fs.writeFileSync(file(page, when), Buffer.from(P.shot(p, true, 20).buffer));
} else {
  fs.mkdirSync(out, { recursive: true });
  const read = (p, w) => new Uint32Array(new Uint8Array(fs.readFileSync(file(p, w))).buffer);
  let bad = 0;
  for (const p of Object.keys(PAGES)) for (const w of ['before', 'after']) { const ran = spawnSync(process.execPath, [__filename, out, p, w], { stdio: 'inherit', env: { ...process.env, ...(w === 'before' ? { NIGHT_SKY_TREE: process.env.BEFORE_TREE } : {}) } }); if (ran.status !== 0) process.exit(1); }
  const light = (c) => 0.3 * (c & 255) + 0.59 * ((c >>> 8) & 255) + 0.11 * ((c >>> 16) & 255);
  for (const p of Object.keys(PAGES)) {
    const g = 0.3 * PAGES[p][0] + 0.59 * PAGES[p][1] + 0.11 * PAGES[p][2];
    const [a, b] = [read(p, 'before'), read(p, 'after')];
    const dark = (px) => px.reduce((n, c) => n + (c !== 0 && light(c) < g - 1 ? 1 : 0), 0);
    const differ = a.reduce((n, c, i) => n + (c !== b[i] ? 1 : 0), 0);
    const most = a.reduce((m, c, i) => Math.max(m, ...[0, 8, 16].map((n) => Math.abs(((c >>> n) & 255) - ((b[i] >>> n) & 255)))), 0);
    console.log(`${p}: darker than the page before ${dark(a)}, after ${dark(b)}; cells that differ ${differ}, by at most ${most} of 255`);
    if (p === 'signal' && differ > a.length / 100) bad += 1;
  }
  tool(PAGES.brown).png(path.join(out, 'dark-dots.png'), ['brown', 'signal'].flatMap((p) => [read(p, 'before'), read(p, 'after')]), 2, 2);
  process.exit(bad ? 1 : 0);
}
