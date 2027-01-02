/*
 * ROLLING OUT, PICTURE BY PICTURE near one place: what each picture costs, thing by thing, and what is up. (FEEDBACK 23:08Z: it stuttered at 0.40 to 0.43 of the cloud's size.)
 *   node Temp/nebula-near/out-at.cjs [from=0.36] [to=0.5] [every=30] [size=600x323] [rest=3 (seconds at the star first)] [tree=<other tree>] [met=near,inside|none] [least=0 (ms: only those over it)] [galaxy=0] [slow=1]
 *   rides=8 names=today,new[,was] [was=<older tree>]     so many rides of each in turns: each one's slowest picture there, and the middle
 */
const { spawnSync } = require('node:child_process'), path = require('node:path'), { ride } = require('./ride.cjs'), opt = Object.fromEntries(process.argv.slice(2).map((a) => a.split('='))), N = 'starfieldplus/nebula/';
if (opt.rides !== undefined) {
  const names = (opt.names ?? 'today,new').split(','), got = Object.fromEntries(names.map((q) => [q, []])), keep = Object.entries(opt).filter(([k]) => !['rides', 'names', 'was'].includes(k)).map((q) => q.join('='));
  for (let k = 0; k < Number(opt.rides); k += 1) for (const name of k % 2 === 0 ? names : [...names].reverse()) {
    const r = spawnSync(process.execPath, [__filename, ...keep, 'least=9999', ...(name === 'today' ? ['met=none'] : name === 'was' ? [`tree=${opt.was}`] : [])], { encoding: 'utf8', maxBuffer: 1 << 28 }), m = /middle ([\d.]+), slowest (.*)/.exec(r.stdout ?? '');
    if (m === null) throw new Error((r.stderr ?? '').slice(0, 1500));
    got[name].push([Number(m[1]), m[2].split(' ').map(Number)]);
  }
  for (const name of names) { const most = got[name].map((q) => q[1][q[1].length - 1]), sorted = [...most].sort((a, b) => a - b); console.log(`ROLLING OUT ${name.padEnd(6)} the slowest picture of each ride: ${most.map((q) => q.toFixed(1)).join(', ')} (the middle one ${sorted[sorted.length >> 1].toFixed(1)}); its middle picture ${got[name].map((q) => q[0]).sort((a, b) => a - b)[got[name].length >> 1].toFixed(1)}`); }
  process.exit(0);
}
const THINGS = [['live.ts', 'drawNebulae'], ['kept.ts', 'layBetween'], ['kept.ts', 'lay'], ['kept.ts', 'layAlone'], ['kept.ts', 'crossOver'], ['kept.ts', 'putSheet'], ['kept.ts', 'wornBy'], ['kept.ts', 'fireOf'], ['kept.ts', 'turnInto'], ['kept.ts', 'turnSlowly'], ['kept.ts', 'readyDepths'], ['air.ts', 'grainsIn'], ['air.ts', 'mixedAir'], ['air.ts', 'layAir'], ['laying.ts', 'laidByKernel'], ['laying.ts', 'walkedByKernel'], ['laying.ts', 'airByKernel'], ['helper.ts', 'taken']];
let last = null, parts = {}, wrapped = false, n = 0, out = false, zoom = Infinity;
const wrap = (L) => { wrapped = true; for (const [file, name] of THINGS) { const M = L.of(N + file), own = M[name]; if (typeof own !== 'function') continue; M[name] = (...a) => { const from = process.hrtime.bigint(), r = own(...a), it = (parts[name] ??= [0, 0]); it[0] += Number(process.hrtime.bigint() - from) / 1e6; it[1] += 1; return r; }; } };
const all = [];
ride({ watch_: true, told: '0', thin: 4, every: opt.every ?? 30, stop: opt.stop ?? 0.2, rolls: 60, past: 99, out: opt.out ?? 9, size: opt.size ?? '600x323', galaxy: opt.galaxy ?? '0', ...(opt.slow ? { slow: opt.slow } : {}), ...(opt.tree ? { tree: path.resolve(opt.tree) } : {}), met: opt.met === 'none' ? '' : opt.met ?? 'near,inside', clock: (ms) => { last = [ms, parts]; parts = {}; } }, () => {}, (p) => {
  if (!wrapped) { parts = {}; wrap(p.L); }
  if (p.it === undefined || last === null) return;
  n += 1;
  const off = p.cell(p.it).off / p.it.size, v = p.sky().visit;
  if (v !== null) { if (off < 1 && v.zoom > zoom * 1.05) out = true; zoom = v.zoom; }
  if (!out || off < Number(opt.from ?? 0.36) || off > Number(opt.to ?? 0.5)) return;
  all.push([last[0], off]);
  if (last[0] >= Number(opt.least ?? 0)) console.log(`${n} off ${off.toFixed(3)} ${last[0].toFixed(1)} ms | ${Object.entries(last[1]).sort((a, b) => b[1][0] - a[1][0]).slice(0, 8).map(([k, [ms, c]]) => `${k} ${ms.toFixed(1)} (${c})`).join(', ')} | ${p.Y.upNow?.() ?? ''} | ${p.Y.stagesNow?.(p.it.name) ?? ''}`);
});
const s = all.map((q) => q[0]).sort((a, b) => a - b);
console.log(`${all.length} pictures: middle ${s[s.length >> 1]?.toFixed(1)}, slowest ${s.slice(-6).map((q) => q.toFixed(1)).join(' ')}`);
process.exit(0);
