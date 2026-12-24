/* What the benches of THE WEB IN DEPTH share: the web of a cycle at a minute, made once and kept beside (`Temp/WEB-DEPTH/kept`, never committed). */
'use strict';
const fs = require('node:fs'), path = require('node:path'), v8 = require('node:v8'), crypto = require('node:crypto');
const { lib, png, engine } = require('../THE-VIEW/load.cjs');
const opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const HERE = path.join(__dirname, 'kept'), APP = path.join(__dirname, '../../app/lib/backdrops/cyclical');
const sum = (names) => { const h = crypto.createHash('sha1'); for (const n of names) h.update(fs.readFileSync(path.join(APP, n))); return h.digest('hex').slice(0, 10); };
function kept(name, files, make) { fs.mkdirSync(HERE, { recursive: true }); const f = path.join(HERE, `${name}-${sum(files)}`); if (fs.existsSync(f)) return v8.deserialize(fs.readFileSync(f)); const t = performance.now(), got = make(); console.log(`  ${name}: ${(performance.now() - t).toFixed(0)} ms`); const one = `${f}.${process.pid}`; fs.writeFileSync(one, v8.serialize(got)); fs.renameSync(one, f); return got; }
const RIP = ['web-ripples.ts', 'block-fields.ts'], CL = [...RIP, 'web-hull.ts', 'web-cloth.ts'], GR = [...CL, 'web-grains.ts', 'web-grains-kernel.ts'];
const ripples = (n) => kept(`ripples-${n}`, RIP, () => lib('cyclical/web-ripples.ts').makeRipples(lib('cyclical/rails.ts').makeCycle(0, n)));
const centre = (n) => kept(`centre-${n}`, CL, () => lib('cyclical/web-cloth.ts').chooseCentre(ripples(n)));
const cloth = (n, minute) => kept(`cloth-${n}-${minute}`, CL, () => lib('cyclical/web-cloth.ts').clothAt(ripples(n), minute, centre(n)));
const grains = (n, minute) => kept(`grains-${n}-${minute}`, GR, () => { const G = lib('cyclical/web-grains.ts'), F = lib('cyclical/web-grains-fast.ts'); return G.READINGS.map((r) => { const t = performance.now(), g = F.grainsOf(cloth(n, minute), r); console.log(`  reading ${r.of}: ${g.count} grains in ${g.dense.length} boxes, ${[...g.dense].reduce((a, b) => a + b, 0)} of their own, ${(performance.now() - t).toFixed(0)} ms`); return g; }); });
module.exports = { lib, png, engine, opt, ripples, centre, cloth, grains };
if (require.main === module) for (const m of String(opt('minutes', '27')).split(',')) grains(Number(opt('n', 456)), Number(m));
