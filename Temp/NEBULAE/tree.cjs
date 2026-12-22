/*
 * The tree the pictures are drawn from: NIGHT SKY's newest sky (its branch), with this branch's nebulae laid over it, and one line
 * of draw-gas.ts turned to them. Nothing in the repo is changed. node Temp/NEBULAE/tree.cjs <folder>
 */
const fs = require('node:fs'), path = require('node:path'), { execSync } = require('node:child_process');
const ROOT = path.join(__dirname, '..', '..');
const out = process.argv[2], from = 'claude/night-sky-1222-d84432';
fs.mkdirSync(out, { recursive: true });
execSync(`git archive ${from} app/lib Temp/NIGHT-SKY Temp/SPLIT-OMEGA Temp/omega-sim.cjs | tar -x -C "${out.replace(/\\/g, '/').replace(/^([A-Z]):/, (_, d) => '/' + d.toLowerCase())}"`, { cwd: ROOT, shell: 'bash', maxBuffer: 1 << 28 });
const put = (f) => { fs.mkdirSync(path.dirname(path.join(out, f)), { recursive: true }); fs.copyFileSync(path.join(ROOT, f), path.join(out, f)); };
for (const f of fs.readdirSync(path.join(ROOT, 'app/lib/backdrops/starfieldplus/nebula'))) put('app/lib/backdrops/starfieldplus/nebula/' + f);
put('app/lib/backdrops/cyclical/nebula-deal.ts');
put('app/lib/backdrops/cyclical/sun-lives.ts');
put('app/lib/backdrops/cyclical/gas-there.ts');
for (const f of ['matter.ts', 'layers.ts']) put('app/lib/backdrops/seeing/' + f);
const gas = path.join(out, 'app/lib/backdrops/starfieldplus/draw-gas.ts');
let s = fs.readFileSync(gas, 'utf8').replace(/\r\n/g, '\n');
const line = '    drawClouds(pixels, w, h, camera, gassed,';
if (s.split(line).length !== 2) throw new Error('draw-gas.ts has moved on');
s = s.replace(line, "    const made = (globalThis as { __nebulae?: (p: Uint32Array, w: number, h: number, c: Camera, ground: number, away: (off: number) => number) => void }).__nebulae;\n    if (made !== undefined) made(pixels, w, h, camera, farGround, (off) => awayBy(farNow.along, off) ** 0.42);\n    else drawClouds(pixels, w, h, camera, gassed,");
// (The old near wisps are lit by nothing that is there: left out of the pictures.)
const wisps = '      drawWisps(pixels, w, h, camera, wisps,';
if (s.split(wisps).length !== 2) throw new Error('draw-gas.ts wisps have moved on');
s = s.replace(wisps, '      if (made === undefined) drawWisps(pixels, w, h, camera, wisps,');
fs.writeFileSync(gas, s);
console.log('tree at', out, execSync(`git rev-parse --short ${from}`, { cwd: ROOT }).toString().trim());
