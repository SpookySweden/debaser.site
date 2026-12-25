/** Plants for check-stamps: each breaks stamps.ts one way; the check must fail on every one. Run: node Temp/OMEGA-ISLANDS/mutate-stamps.cjs */
const fs = require('node:fs'); const os = require('node:os'); const path = require('node:path'); const { spawnSync } = require('node:child_process');
const SRC = path.join(__dirname, '..', '..', 'app', 'lib', 'backdrops', 'cyclical', 'stamps.ts');
const text = fs.readFileSync(SRC, 'utf8').replace(/\r\n/g, '\n');
const plants = [
  ['a stamp with the wrong arm count', (t) => t.replace('for (let k = 0; k < arms.arms; k += 1) {\n            const look', 'for (let k = 0; k < arms.arms + 1; k += 1) {\n            const look = arms.each[k % arms.arms]; void 0;\n            const _look')],
  ['a stamp whose colour is baked in', (t) => t.replace('pixels[y * w + x] = ink(d >= 180 ? 3 : d >= 90 ? 2 : 1, s);', 'pixels[y * w + x] = d >= 180 ? 0xffd0a060 : ink(d >= 90 ? 2 : 1, s);')],
  ['the small ones stamped too', (t) => t.replace('return STAMPS.on && cells >= STAMPS.least && ', 'return STAMPS.on && ')],
  ['arms wind the other way (mirrored)', (t) => t.replace('const v = (dy * cos - dx * sin) / b;', 'const v = -(dy * cos - dx * sin) / b;')],
  ['the bar is left out', (t) => t.replace('+ 1.2 * bar)', '+ 0 * bar)')],
  ['the tilt is ignored', (t) => t.replace('const cos = Math.cos(tilt);\n  const sin = Math.sin(tilt);\n  const spiral', 'const cos = 1;\n  const sin = 0;\n  const spiral')],
  ['the core is not older', (t) => t.replace('s = rho < 0.14 ? 2 :', 's = rho < 0.14 ? 0 :')],
  ['an elliptical has arms', (t) => t.replace("const spiral = look === 'spiral';", "const spiral = look === 'spiral' || look === 'elliptical';")],
  ['the stamp is wider than its oval', (t) => t.replace('if (rho >= 1) continue;', 'if (rho >= 1.3) continue;')],
  ['an edge-on disc is stamped', (t) => t.replace(" && !(look === 'spiral' && flat < STAMPS.edgeOn)", '')],
  ['stamped with the switch off', (t) => t.replace('return STAMPS.on && cells', 'return cells')],
  ['the cache is never trimmed', (t) => t.replace('if (map.size > STAMPS.cache) map.delete(map.keys().next().value as string | number);', '')],
  ['all made at once', (t) => t.replace('if (whole || spare >= costOf(half, flat) ||', 'if (true ||')],
  ['never made anew', (t) => t.replace('spare = cells;', 'spare = Math.min(spare, 0);')],
  ['another one\'s stamp for want of its own', (t) => t.replace('const near = last.get(seed) ?? find(STAMPS.least);', 'const near = last.get(seed) ?? [...last.values()].pop() ?? find(STAMPS.least);')],
  ['a picture drawn twice goes on making', (t) => t.replace('if (had === undefined) spare -= costOf(half, flat);', 'if (had === undefined) spare -= costOf(half, flat) * 0.5; else spare += 3;')],
  ['young grains always show', (t) => t.replace('if (s < 0 && grainOf(i, j, seed) >= young) s = 0;', '')],
];
let missed = 0;
for (const [name, edit] of plants) {
  const planted = edit(text);
  if (planted === text) { console.log('PLANT DID NOT APPLY:', name); missed += 1; continue; }
  const file = path.join(os.tmpdir(), `stamps-plant-${process.pid}.ts`);
  fs.writeFileSync(file, planted);
  const run = spawnSync(process.execPath, [path.join(__dirname, '..', 'check-stamps.cjs')], { env: { ...process.env, STAMPS_SRC: file }, encoding: 'utf8' });
  fs.unlinkSync(file);
  const caught = run.status !== 0;
  console.log(caught ? 'caught ' : 'MISSED ', name, caught ? '(' + ((run.stderr.match(/AssertionError[^\n]*/) || [''])[0]).slice(0, 110) + ')' : '');
  if (!caught) missed += 1;
}
if (missed > 0) { console.log(missed + ' plant(s) not caught'); process.exit(1); }
console.log('ALL PLANTS CAUGHT');
