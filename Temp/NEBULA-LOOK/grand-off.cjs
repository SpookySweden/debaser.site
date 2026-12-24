/* The grand check with the new clouds switched off, to know what of its time is theirs: node Temp/NEBULA-LOOK/grand-off.cjs (in a copy of its own: it changes a file, and puts it back) */
const fs = require('node:fs'), path = require('node:path'), { spawnSync } = require('node:child_process'), file = path.join(__dirname, '..', '..', 'app/lib/backdrops/starfieldplus/nebula/live.ts'), was = fs.readFileSync(file, 'utf8');
const run = (word) => { const out = spawnSync(process.execPath, [path.join(__dirname, '..', 'check-starfieldplus-grand.cjs')], { encoding: 'utf8', maxBuffer: 1 << 26 }); const all = `${out.stdout}${out.stderr}`; console.log(`${word}: ${(all.match(/.*(SPEED|held|failed).*/g) ?? ['nothing said']).slice(0, 4).join(' | ')}`); };
try { fs.writeFileSync(file, was.replace('export const NEBULAE = { on: true }', 'export const NEBULAE = { on: false }')); run('OFF'); } finally { fs.writeFileSync(file, was); }
run('ON');
