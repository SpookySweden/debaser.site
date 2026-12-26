/*
 * THE NEW SUNS' TIME IN CHROMIUM: `sunsIn` of starfieldplus/arms-suns.ts alone, with a cloud's veil before half of the picture and the march's dust before all of it (`--bare`: without), along the slow rides kept by `rides.cjs`: three windows, young and old, three galaxies each.
 * Every 4th picture of a ride, in five rounds, each picture by the LEAST of its rounds (what else the computer does is not the suns' doing); beside it the longest of all rounds. The page is cross-origin isolated, or its clock is too coarse.
 *   node Temp/posts2/suns-browser.cjs [--law '{"strong":1}'] [--only 480x258] [--rounds 5] [--limits]
 * The bar: the middle picture 4 ms, one in twenty 5, the longest 10. OVER is printed beside what is over; with --limits it ends with 1 then. (2: it could not be measured at all.)
 */
'use strict';
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), ts = require('typescript'), { chromium } = require('playwright-core'), { rideOf } = require('./rides.cjs');
const ROOT = path.join(__dirname, '..', '..'), opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; }, LIMITS = [4, 5, 10], EVERY = 4, WARM = 200, WINDOWS = ['384x216', '480x258', '600x323'], AGES = opt('ages', 'young,old').split(',');
/** The one module and all it asks for as one script, as `../hearth/pack.cjs` does it (that one starts from the engine, which need not know the suns yet). */
function pack(first) {
  const done = new Map(), queue = [first];
  while (queue.length) {
    const name = queue.pop(); if (done.has(name)) continue;
    const js = ts.transpileModule(fs.readFileSync(path.join(ROOT, name), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
    done.set(name, js.replace(/require\("(\.[^"]*)"\)/g, (_, spec) => { const base = path.posix.join(path.posix.dirname(name), spec), at = [`${base}.ts`, `${base}/index.ts`].find((f) => fs.existsSync(path.join(ROOT, f))); if (!at) throw new Error(`no ${base}, asked for by ${name}`); queue.push(at); return `require("${at}")`; }));
  }
  return `var process={env:{}};var __suns=(()=>{const F={${[...done].map(([n, js]) => `${JSON.stringify(n)}:function(module,exports,require){${js}\n}`).join(',\n')}},C={};const req=(n)=>{if(C[n])return C[n].exports;const m=C[n]={exports:{}};F[n](m,m.exports,req);return m.exports;};const M=req(${JSON.stringify(first)});return Object.assign(Object.create(M),{__seam:req('app/lib/backdrops/starfieldplus/arms-seam.ts'),__dust:req('app/lib/backdrops/starfieldplus/posts-haze.ts').seenThrough});})();`;
}
/** One ride at one window, in the page: every picture's least time, the longest of all, and what was in the pictures. */
function inPage({ seed, map, gas, young, loose, cams, w, h, dyes, law, rounds, warm, veiled }) {
  const M = window.__suns; if (veiled) { /* (As on the page: half of the dots behind a cloud that lets a third through, and the march's dust before all of them.) */ const q = M.__seam.clearSeam(w, h); for (let i = 0; i < w * h; i += 1) if (((i % w) >> 5) & 1) { q.veil[i] = 0.33; q.veilFar[i] = 0.3; } const W = Math.ceil(w / 8), H = Math.ceil(h / 8); Object.assign(M.__dust, { W, H, by: 8, upto: Float32Array.from({ length: W * H * 4 }, (_, i) => (0.2 + 0.4 * ((i >> 5) & 1)) * (1 + (i & 3))) }); } Object.assign(M.LAW, law); const bytes = Uint8Array.from(atob(map), (c) => c.charCodeAt(0)), look = { seed, map: new Float32Array(bytes.buffer), gas, young, loose, wide: w * h / 82944, ground: 0xff050703, dye: (n) => dyes[n] }, px = new Uint32Array(w * h);
  const draw = (cam) => { px.fill(0); const t = performance.now(); M.sunsIn(px, w, h, cam, 1, look, 1); return performance.now() - t; };
  for (let k = 0; k < 20; k += 1) M.sunsReady(look); for (let k = 0; k < warm; k += 1) draw(cams[(k * 7) % cams.length]);
  const least = cams.map(() => Infinity), many = []; let longest = 0, lit = 0;
  for (let r = 0; r < rounds; r += 1) for (let n = 0; n < cams.length; n += 1) { const ms = draw(cams[n]); least[n] = Math.min(least[n], ms); longest = Math.max(longest, ms); if (r === 0) { many.push(M.sunsSeen()?.many ?? 0); for (let i = 0; i < px.length; i += 1) if (px[i] !== 0) lit += 1; } }
  return { least, longest, many, lit: lit / cams.length / px.length };
}
(async () => {
  const only = opt('only', null), windows = only ? [only] : WINDOWS, law = JSON.parse(opt('law', '{}')), rounds = Number(opt('rounds', 5)), q = (l, x) => [...l].sort((a, b) => a - b)[Math.min(l.length - 1, Math.floor(l.length * x))], began = Date.now(), busy = os.loadavg()[0];
  if (!windows.every((s) => /^\d+x\d+$/.test(s)) || !(rounds >= 1)) throw new Error('--only takes a window as 480x258, --rounds a number from 1');
  const css = fs.readFileSync(path.join(ROOT, 'app/theme/tokens.css'), 'utf8'), dyes = Object.fromEntries([...css.matchAll(/--dye-([a-z-]+):\s*#([0-9a-fA-F]{6})/g)].map(([, n, x]) => { const [r, g, b] = [0, 2, 4].map((k) => parseInt(x.slice(k, k + 2), 16)); return [n, (0xff000000 | (b << 16) | (g << 8) | r) >>> 0]; }));
  const code = pack('app/lib/backdrops/starfieldplus/arms-suns.ts'), rides = AGES.flatMap((age) => [0, 1, 2].map((nth) => ({ age, nth, ride: rideOf(age, nth, '384x216') }))), browser = await chromium.launch({ channel: 'chrome' }).catch(() => chromium.launch());
  try {
    const page = await browser.newPage(), errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.setDefaultTimeout(0);
    await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', headers: { 'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp' }, body: '<!doctype html><title>suns</title>' })); await page.goto('http://localhost/');
    if (!(await page.evaluate(() => crossOriginIsolated))) throw new Error('the page is not cross-origin isolated: its clock is too coarse'); await page.addScriptTag({ content: code }); if (errors.length) throw new Error(errors[0]);
    console.log(`Chromium ${browser.version()}, ${os.cpus()[0].model.trim()}, load ${busy.toFixed(2)} before; ms: middle / one in twenty / longest (limits ${LIMITS.join(' / ')}), least of ${rounds}`); let bad = 0;
    for (const size of windows) {
      const [w, h] = size.split('x').map(Number);
      for (const age of AGES) {
        const each = []; for (const { ride } of rides.filter((r) => r.age === age)) {
          // (A camera's focal goes by the window's longer side, `step-visit.ts`; where it stands and looks doesn't hang on the window.)
          const cams = []; for (let n = 0; n < ride.cams.length; n += EVERY) { const c = ride.cam(n); c.focal *= Math.max(w, h) / Math.max(ride.w, ride.h); cams.push(c); }
          each.push(await page.evaluate(inPage, { seed: ride.seed, map: Buffer.from(ride.map.buffer).toString('base64'), gas: ride.left.gas, young: ride.left.young, loose: ride.loose ?? 0, cams, w, h, dyes, law, rounds, warm: WARM, veiled: !process.argv.includes('--bare') })); if (errors.length) throw new Error(errors[0]);
        }
        const least = each.flatMap((e) => e.least), many = each.flatMap((e) => e.many); if (each.some((e) => e.lit === 0)) throw new Error(`${size} ${age}: a ride with no suns in it, nothing was measured`);
        const says = [0.5, 0.95, 1].map((x, k) => { const ms = q(least, x), over = ms > LIMITS[k]; if (over) bad += 1; return `${ms.toFixed(2)}${over ? ' OVER' : ''}`; });
        console.log(`  ${size} ${age.padEnd(11)}${says.join(' / ').padEnd(36)} longest of all rounds ${Math.max(...each.map((e) => e.longest)).toFixed(1)}; by galaxy ${each.map((e) => q(e.least, 0.5).toFixed(2)).join(', ')}; ${q(many, 0.5)} suns, ${(100 * each.reduce((s, e) => s + e.lit, 0) / each.length).toFixed(1)}% of the dots`);
      }
    }
    console.log(`${bad ? `OVER in ${bad}` : 'WITHIN'}, ${((Date.now() - began) / 1000).toFixed(0)} s, load ${os.loadavg()[0].toFixed(2)} after`); if (bad && process.argv.includes('--limits')) process.exitCode = 1;
  } finally { await browser.close(); }
})().catch((e) => { console.error(e); process.exit(2); });
