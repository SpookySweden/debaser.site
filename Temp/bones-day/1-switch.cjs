// Step 1: the three switches of the new land, all at once, in the files themselves: so the bench, the page and every helper thread read the same word, and nobody can have one without the others.
// node Temp/bones-day/1-switch.cjs on|off|look
const fs = require('node:fs'), path = require('node:path'), G = path.join(__dirname, '../../app/lib/backdrops/starfieldplus/terrain/grown');
const ALL = [['bones-switch.ts', 'bones'], ['pile-switch.ts', 'pile'], ['peaks-switch.ts', 'borne']], to = process.argv[2] ?? 'look';
for (const [f, w] of ALL) { const p = path.join(G, f), t = fs.readFileSync(p, 'utf8'), at = new RegExp(`\\b${w}: (true|false) as boolean`), had = at.exec(t); if (!had) throw new Error(`no switch in ${f}`); if (to !== 'look') fs.writeFileSync(p, t.replace(at, `${w}: ${to === 'on'} as boolean`)); console.log(w, had[1], to === 'look' ? '' : `-> ${to === 'on'}`); }
