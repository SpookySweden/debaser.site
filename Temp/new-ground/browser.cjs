// THE NEW GROUND, D3: the ground in a REAL browser (Chromium, its own workers and message ports), which no other bench is: the terrain's own code bundled into a bare page, a fall from orbit, and a picture of the end. Half a minute.
//   node Temp/new-ground/browser.cjs out.png
const { chromium } = require('playwright'), ts = require('typescript'), http = require('node:http'), path = require('node:path'), fs = require('node:fs');
const SF = path.join(__dirname, '../../app/lib/backdrops/starfieldplus'), out = process.argv[2] ?? 'browser.png';
const PAGE = `
import * as T from './terrain/index'; import * as Bo from './bodies'; import * as U from './universe'; import { GROUND } from './terrain/ground-on'; import { READ } from './terrain/finish'; import { COUNT } from './terrain/ground-net'; import { registerBakeThreads } from './terrain/bake-thread';
import { DYES } from '../../ui/themes'; import { pixelFromHex } from '../engine';
READ.on = GROUND.on = true;
let made = 0; registerBakeThreads({ bake: () => { made += 1; return new Worker('/worker.js'); } });
const palette: any = {}; for (const [k, v] of Object.entries(DYES)) palette[k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())] = pixelFromHex(v as string);
const all = Bo.makeBodies(U.makeUniverse()); let w: any, body: any;
for (const s of all) { for (const b of s.bodies) { if (b.kind === 'gas' || b.kind === 'anomaly' || b.moon !== -1 || b.planet < 0) continue; const x = T.makeWorld(b, s.suns[0]); if (x.kind === 'temperate') { w = x; body = b; break; } } if (w) break; }
(window as any).go = async (g: number[], t: number[]) => {
  const W = 384, H = 216, fov = Math.atan(H / 2 / (W * 0.55)), cam = T.makeCamera(g[0], g[1], g[2], t[0], t[1], t[2], 2.35, 0.003), ts: any = T.makeTerrainState(), px = new Uint32Array(W * H), basis: any = { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0, dx: 0, dy: 0, dz: 0, fx: 0, fy: 0, fz: 0 };
  const cv = document.querySelector('canvas')!, cx = cv.getContext('2d')!, times: number[] = [], rows: any[] = [];
  let clock = 1000, laid = 0; const l = Math.hypot(0.6, 0.5, 0.62), sun = [g[0] * 0.62 + t[0] * 0.5, g[1] * 0.62 + t[1] * 0.5 + 0.4, g[2] * 0.62 + t[2] * 0.5], s = Math.hypot(...sun);
  for (let n = 0; n < 1100; n += 1) {
    clock += 1 / 60; cam.lhAim = Math.log(1.35) + (Math.log(0.006) - Math.log(1.35)) * Math.min(1, Math.max(0, (n - 700) / 169)); T.cameraStep(cam, 1 / 60, fov); (cam as any).idle = -1e9; T.cameraBasis(cam, basis); px.fill(0);
    const a = performance.now();
    T.terrainDraw(ts, w, px, W, H, { cx: W / 2, cy: H / 2, r: H / 2, away: Infinity, lx: sun[0] / s, ly: sun[1] / s, lz: sun[2] / s, spin: 0, tilt: 0, frame: [1, 0, 0, 0, 1, 0, 0, 0, 1], colour: 0xffa0c0c0, sun: 0xffe0f0ff, airHeight: body.air, palette, clock, manmade: false, fovHalf: fov, camera: { ...basis }, now: () => performance.now(), crispStep: 0, weather: null } as any);
    const took = performance.now() - a; if (n >= 700 && n < 890) times.push(took); if ((COUNT as any).laid > 0) laid += 1;
    if (n % 2 === 0) { const d = px.slice(); for (let i = 0; i < d.length; i += 1) if (d[i] === 0) d[i] = 0xff000000; cx.putImageData(new ImageData(new Uint8ClampedArray(d.buffer), W, H), 0, 0); }
    await new Promise((r) => requestAnimationFrame(r));
  }
  times.sort((p, q) => p - q);
  const seen: any = [...ts.seen.values()][0];
  return { middle: times[95], 'one in twenty': times[180], most: times[189], 'pictures off the helper\\'s lists, of 1100': laid, 'the whole list in it': seen.tiles.listing?.since !== undefined, helpers: made };
};`;
/** The code of one entry and all it asks for, in one text: every file a function, as Node has them. */
function bundle(text, at) {
  const files = new Map(), take = (file, t) => {
    if (files.has(file)) return;
    files.set(file, null);
    const js = ts.transpileModule(t, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, asks = {};
    for (const [, spec] of js.matchAll(/require\("([^"]+)"\)/g)) { const base = path.resolve(path.dirname(file), spec), to = [base + '.ts', path.join(base, 'index.ts')].find((f) => fs.existsSync(f)); if (!to) throw new Error(`${spec} from ${file}`); asks[spec] = to; take(to, fs.readFileSync(to, 'utf8')); }
    files.set(file, `[function (module, exports, require) {${js}\n}, ${JSON.stringify(asks)}]`);
  };
  take(at, text);
  return `const F = {${[...files].map(([f, t]) => `${JSON.stringify(f)}: ${t}`).join(',\n')}}, C = {}; const get = (f) => { if (C[f]) return C[f].exports; const m = (C[f] = { exports: {} }); F[f][0](m, m.exports, (s) => get(F[f][1][s])); return m.exports; }; get(${JSON.stringify(at)});`;
}
(async () => {
  const page = bundle(PAGE, path.join(SF, 'bench-page.ts')), worker = bundle(fs.readFileSync(path.join(SF, 'terrain/bake-thread.worker.ts'), 'utf8'), path.join(SF, 'terrain/bake-thread.worker.ts'));
  const server = http.createServer((q, r) => { const js = q.url === '/worker.js' ? worker : q.url === '/page.js' ? page : null; r.setHeader('content-type', js ? 'text/javascript' : 'text/html'); r.end(js ? js : '<!doctype html><canvas width=384 height=216 style="width:1536px;height:864px;image-rendering:pixelated"></canvas><script src=/page.js></script>'); }).listen(0);
  const { load, worldOf, placeOf } = require('../terrain-readable/lib.cjs'), L = load({ bare: true }), at = placeOf(L, worldOf(L, 'temperate', 0).w);
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1560, height: 890 } }), errors = [];
  p.on('pageerror', (e) => errors.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await p.goto(`http://localhost:${server.address().port}/`);
  const got = await p.evaluate(([g, t]) => window.go(g, t), [at.g, at.t]);
  await p.locator('canvas').screenshot({ path: out });
  await b.close(); server.close();
  console.log(got, errors.filter((e) => !/favicon|404/.test(e)));
  const ok = got["pictures off the helper's lists, of 1100"] > 800 && got['the whole list in it'] && errors.filter((e) => !/favicon|404/.test(e)).length === 0;
  console.log(ok ? 'ALL OK' : 'RED');
  process.exit(ok ? 0 : 1);
})();
