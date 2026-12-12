// The dive meter's timers pinned (coordinator-1211, from DARK MATTER: a busy machine filmed a different dive).
const fs = require('fs');
const f = 'scripts/omega-dive-film.cjs';
let s = fs.readFileSync(f, 'utf8');
const crlf = s.includes('\r\n');
s = s.replace(/\r\n/g, '\n');
const a = 'S.AUTO.on = false;\nconst engine = O.omegaEngine;';
if (s.split(a).length !== 2) throw new Error('not once');
s = s.replace(a, () => `S.AUTO.on = false;
// The machine's own timer, pinned: the dive's work ahead, its rooms, STARFIELDPLUS's care and the aim's path all read one, and a
// busy machine would film a different dive. Each reading is a fixed tick later than the one before, so the same work is done
// whatever else the machine is doing.
const PERF_TICK = 0.25;
let perfAt = 0;
const perf = () => (perfAt += PERF_TICK);
S.CYCLICAL_CLOCK.perf = perf;
loadTs(path.join(OUT, 'starfieldplus/grand.ts')).CARE.now = perf;
if (fs.existsSync(path.join(OUT, 'cyclical/aim-path.ts'))) loadTs(path.join(OUT, 'cyclical/aim-path.ts')).AIM_CLOCK.now = perf;
const engine = O.omegaEngine;`);
fs.writeFileSync(f, crlf ? s.replace(/\n/g, '\r\n') : s);
console.log('ok');
