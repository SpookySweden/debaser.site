// Builds probe-colour.cjs from check-cyclical-true-colour's own helpers (lines before "every body"): one sun's stages, gear on or off,
// with the ruler and the lit cells at each stage. `node probe-colour.cjs on|off <look> <galaxy> <k>`.
const fs = require('fs');
const path = require('path');
const src = fs.readFileSync(path.join(__dirname, '..', '..', 'check-cyclical-true-colour.cjs'), 'utf8').replace(/\r\n/g, '\n');
let head = src.slice(0, src.indexOf('/* ------------------------------------------------------------------ every body */'));
const fit = (a, b) => { if (head.split(a).length !== 2) throw new Error('no fit ' + a.slice(0, 60)); head = head.replace(a, () => b); };
fit("const ROOT = process.env.TRUE_COLOUR_OUT || path.join(__dirname, 'cyclical-true-colour-out');", "const ROOT = path.join(__dirname, '..', '..', 'cyclical-true-colour-out');");
fit("const O = at('cyclical/dive.js');", "at('starfieldplus/stretch.js').gearStars(process.argv[2] === 'on');\nconst O = at('cyclical/dive.js');");
fit('  const read = (z, way) => {\n    stand(sky, v, e, z);\n', '  const read = (z, way) => {\n    stand(sky, v, e, z);\n    const lit = pixels.reduce((n, p) => n + (p !== 0 ? 1 : 0), 0);\n    const was = out.length;\n    queueMicrotask(() => {});\n    LOG.push(() => `${way} z ${z.toFixed(2)} ruler ${JSON.stringify(sky.ruler)} lit ${lit} -> ${out.slice(was).map((o) => `${o.stage} ${words(o.q)}`).join(" | ")}`);\n');
head = head.replace('/** A sun\'s colour at every stage', 'const LOG = [];\n/** A sun\'s colour at every stage');
const tail = `
const [, , gear, lookName, galaxyName, kk] = process.argv;
const LOOKS = { dyes: 'dyes', sky: 'sky', rainbow: 'rainbow' };
const GAL = { dwarf: [31337, 0.6] };
G.rememberGalaxy(GAL[galaxyName][0], { kind: galaxyName, heart: PL.heartOf(galaxyName, GAL[galaxyName][0]) });
const v = values({ colours: LOOKS[lookName] });
const e = env(0);
sunStages({ name: galaxyName, seed: GAL[galaxyName][0], age: GAL[galaxyName][1] }, Number(kk), v, e);
console.log('gear', gear, 'STARS', at('starfieldplus/stretch.js').RATIOS.STARS);
for (const f of LOG) console.log(f());
`;
fs.writeFileSync(path.join(__dirname, 'probe-colour.cjs'), head + tail);
console.log('written');
