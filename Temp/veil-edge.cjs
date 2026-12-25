// A giant under thick cloud, a row in eight of it drawn (THIN.on) beside all of it drawn: which columns differ, at a width that is no multiple of 8 and at one that is.
const fs = require('node:fs'), path = require('node:path'), ts = require('typescript');
const out = path.join(process.cwd(), 'veil-js');
const walk = (a, o) => { fs.mkdirSync(o, { recursive: true }); for (const e of fs.readdirSync(a, { withFileTypes: true })) { const f = path.join(a, e.name); if (e.isDirectory()) walk(f, path.join(o, e.name)); else if (/\.tsx?$/.test(e.name) && !/\.d\.ts$/.test(e.name)) fs.writeFileSync(path.join(o, e.name.replace(/\.tsx?$/, '.js')), ts.transpileModule(fs.readFileSync(f, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React, esModuleInterop: true } }).outputText); } };
if (process.argv[2] === undefined) {
  walk('app/lib', out);
  for (const w of [342, 344]) { const got = [true, false].map((thin) => (require('node:child_process').execFileSync(process.execPath, [__filename, String(w), String(thin)], { stdio: ['ignore', 'ignore', 'inherit'] }), JSON.parse(fs.readFileSync(`veil-${w}-${thin}.json`, 'utf8'))));
    const [a, b] = got; const edge = Math.floor(w / 8) * 8; const cols = new Array(w).fill(0); let pictures = 0;
    a.shots.forEach((p, n) => { pictures += 1; p.forEach((c, o) => { const d = b.shots[n][o]; const far = Math.max(Math.abs((c & 255) - (d & 255)), Math.abs(((c >>> 8) & 255) - ((d >>> 8) & 255)), Math.abs(((c >>> 16) & 255) - ((d >>> 16) & 255))); if (far > 12) cols[o % w] += 1; }); });
    const share = (from, to) => (100 * cols.slice(from, to).reduce((x, y) => x + y, 0)) / Math.max(1, (to - from) * a.h * pictures);
    console.log(`WIDTH ${w}: ${pictures} pictures, veiled squares ${a.veiled}; cells more than 12 of 255 apart: the 40 columns before the edge ${share(edge - 40, edge).toFixed(2)}%, ${w > edge ? `the last ${w - edge} columns ${share(edge, w).toFixed(2)}%` : 'no columns past the last square'}`); }
} else {
  const [w, thin] = [Number(process.argv[2]), process.argv[3] === 'true'], h = 192, OUT = path.join(out, 'backdrops');
  const P = require(path.resolve('Temp/weather/place.cjs')); Object.assign(P.ENV, { w, h });
  let t = 0; globalThis.performance = { now: () => (t += 0.01), mark() {}, measure() {} };
  const { engine, values, env } = P.sky(OUT); const I = require(path.join(OUT, 'starfieldplus/inside.js')), V = require(path.join(OUT, 'starfieldplus/veil.js')), E = require(path.join(OUT, 'engine.js'));
  I.INSIDE.on = true; I.INSIDE.falls = I.INSIDE.flashes = false; I.THIN.on = thin; if (!thin) V.VEIL.any = false;
  const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
  const s = engine.init(env, values); engine.action(s, P.loadOf(P.sceneAt(3, 0, 1)), values, env); const px = new Uint32Array(w * h);
  for (let n = 0; n < 600; n += 1) engine.step(s, values, env);
  engine.action(s, 'storm:' + s.galaxy.storms.list.filter((o) => !o.over && o.light >= 1).sort((a, b) => b.top - a.top)[0].name, values, env);
  for (let n = 0; n < 290; n += 1) { engine.step(s, values, env); if (n % 6 === 0) engine.render(s, values, px, palette, env); }
  const shots = []; let veiled = 0;
  for (let n = 0; n < 480; n += 1) { engine.step(s, values, env); engine.render(s, values, px, palette, env); if (n % 60 === 59) { shots.push([...px]); veiled += V.VEIL.any ? V.VEIL.is.mask.reduce((a, b) => a + b, 0) : 0; } }
  fs.writeFileSync(`veil-${w}-${thin}.json`, JSON.stringify({ h, veiled, shots })); process.exit(0);
}
