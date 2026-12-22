/* SPLIT OMEGA: is anything more than moved? Every line of the old sim.ts (COMMIT, or the file here) against every line of the pieces,
 * indentation, `export` and imports aside: what is in one and not in the other. node Temp/SPLIT-OMEGA/lines.cjs COMMIT */
const { execFileSync } = require('node:child_process');
const { pieces } = require('../omega-sim.cjs');
const fs = require('node:fs');
const NAME = 'app/lib/backdrops/starfieldplus/sim.ts';
const clean = (t) => t.replace(/\r\n/g, '\n').replace(/^(import|export) (type )?\{[^}]*\} from '[^']+';$/gm, '').split('\n').map((l) => l.trim().replace(/^export (?!type \{)/, '')).filter(Boolean);
const count = (ls) => ls.reduce((m, l) => m.set(l, (m.get(l) ?? 0) + 1), new Map());
const was = count(clean(execFileSync('git', ['show', `${process.argv[2]}:${NAME}`], { encoding: 'utf8', maxBuffer: 1 << 26 })));
const now = count(pieces().flatMap((f) => clean(fs.readFileSync(f, 'utf8'))));
const less = [...was].filter(([l, n]) => (now.get(l) ?? 0) < n).map(([l]) => l);
const more = [...now].filter(([l, n]) => (was.get(l) ?? 0) < n).map(([l]) => l);
console.log(`${[...was.values()].reduce((a, b) => a + b, 0)} lines before; gone ${less.length}, new ${more.length}`);
console.log('GONE\n' + less.map((l) => '  ' + l).join('\n') + '\nNEW\n' + more.map((l) => '  ' + l).join('\n'));
