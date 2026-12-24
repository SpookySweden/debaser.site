/*
 * THE VERDICT, all in one go, old and new in turns, each side in a process of its own, one after another: about four minutes on a machine with nothing beside it.
 *   node Temp/FAST/turns.cjs [--rounds 3] [--no-long]      (--no-long: without the one old fall, which is a minute or two by itself)
 */
'use strict';
const { spawnSync } = require('node:child_process'), os = require('node:os'), path = require('node:path'), opt = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; }, rounds = Number(opt('rounds', 3)), got = {};
if (os.hostname().toUpperCase() === 'SERVER') { console.log('NOT RUN: speed is never measured on SERVER'); process.exit(3); }
const say = (k, v) => (got[k] ??= []).push(Number(v)), run = (file, ...args) => { const p = spawnSync(process.execPath, [path.join(__dirname, file), ...args], { encoding: 'utf8', maxBuffer: 1 << 26, timeout: 400000 }); if (p.status !== 0) console.log(`${file}: RED\n${String(p.stderr).slice(-600)}`); return String(p.stdout); };
const FALL = ['--dots', '1024', '--steps', '32', '--w', '768', '--share', '4', '--deep', '5', '--patch', '4261'], out = 'Temp/shots/turns';
for (let r = 0; r < rounds; r += 1) {
  for (const s of r % 2 ? ['hull', 'formula', 'steps'] : ['steps', 'formula', 'hull']) { const t = run('web.cjs', `${out}/web-${s}`, '--times', '1', '--sides', s); for (const [, k, v] of t.matchAll(/^((?:steps|formula|hull): .*?): ([\d.]+) ms/gm)) say(`D ${k}`, v); }
  for (const s of r % 2 ? ['new', 'old'] : ['old', 'new']) { const m = /: (\d+) ms whole/.exec(run('gasfast.cjs', `${out}/gas-${s}`, '--times', '1', '--sides', s === 'old' ? 'old,new' : 'new', '--hash')); if (m) say(`A gas, ${s}`, m[1]); }
  { const m = /twenty: ([\d.]+) \/ ([\d.]+) -> ([\d.]+) \/ ([\d.]+) ms/.exec(run('hole.cjs', `${out}/hole`)); if (m) ['old, middle', 'old, one in 20', 'new, middle', 'new, one in 20'].forEach((k, i) => say(`E round the hole, ${k}`, m[i + 1])); }
  for (const M of ['512', '256']) { const m = /GATHERED in (\d+) ms/.exec(run('fallfast.cjs', `${out}/fall-${M}`, ...FALL, '--M', M)); if (m) say(`B the fall, new, ${M} dots a side`, m[1]); }
}
if (!process.argv.includes('--no-long')) { const m = /old way in (\d+) ms/.exec(run('fallfast.cjs', `${out}/fall-old`, ...FALL, '--M', '512', '--long')); if (m) say('B the fall, old, 512 dots a side', m[1]); }
console.log(`TURNS on ${os.cpus()[0].model.trim()}, ${rounds} rounds, ms: the middle one (all)`); for (const k of Object.keys(got).sort()) { const s = [...got[k]].sort((a, b) => a - b); console.log(`TURNS ${k}: ${s[s.length >> 1]} (${got[k].join(' ')})`); }
