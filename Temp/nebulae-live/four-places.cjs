/*
 * A CLOUD FROM FOUR PLACES, the page's own pictures (`nebula-near/ride.cjs`: its engine, its wheel, a helper at the laptop's pace): far off, near, inside, and out again. The same flight with the near clouds off and on.
 *   node Temp/nebulae-live/four-places.cjs <out folder> name=<name> side=today|new [kind=birth|dark] [galaxy=0] [cloud=0] [size=600x323] [stand=4 (seconds each place is stood at before its picture)] [truth=1 (beside each, what it should be)] [road=0|1 (the wheel's aim at a cloud; of itself on with the near clouds, and for both on the way through a dark one)]
 * Writes <name>-<side>.png (the places side by side) and <name>-<side>.json: for each the cycle, the minute, how much lies across the window, and where the eye stands.
 */
const fs = require('node:fs'), path = require('node:path'), { ride, truthOf } = require('../nebula-near/ride.cjs'), { png } = require('../NEBULAE/png.cjs');
const [dir, ...rest] = process.argv.slice(2), opt = Object.fromEntries(rest.map((a) => a.split('='))), kind = opt.kind ?? 'birth', size = opt.size ?? '600x323', [w, h] = size.split('x').map(Number), stand = Number(opt.stand ?? 4);
// (So many of its sizes from its middle; a dark one is gone through, so its last is on the other side.)
const WAY_IN = [['far', 5], ['near', 1.6], ['inside', 0.62], ['deep', 0.3]], from = Date.now(), kept = [], pictures = [], truths = [];
let next = 0;
const keep = (p, label) => {
  const before = p.cell(p.it).off / p.it.size;
  for (let k = 0; k < stand * 60; k += 1) p.frame();
  const e = p.eyeAt(), off = Math.hypot(e.x, e.y, e.z), share = p.hour();
  pictures.push(Uint32Array.from(p.px, (q) => ((q & 0xffffff) === 0 ? p.env.ground : q)));
  if (opt.truth === '1') truths.push(truthOf(p));
  kept.push({ label, cloud: p.it.name, off: +off.toFixed(2), came: +before.toFixed(2), eye: [e.x, e.y, e.z].map((q) => +q.toFixed(2)), across: +((w / e.focal) * off).toFixed(2), acrossUnits: Math.round((w / e.focal) * off * p.it.size), cycle: 253, minute: +(share * 60).toFixed(1), stages: p.Y.stagesNow?.(p.it.name) ?? '', seen: { ...p.Y.NEBULAE_SEEN }, all: p.Y.standingNow().length });
  console.log(`${opt.name} ${opt.side} ${label}: ${JSON.stringify(kept[kept.length - 1])}`);
};
const p = ride({ told: '0', kind, galaxy: opt.galaxy ?? '0', cloud: opt.cloud ?? '0', size, every: 34, rest: 0, stop: 0.01, past: 999, rolls: 90, thin: 7, met: opt.side === 'new' ? 'near,inside' : '', dark: opt.side === 'new' ? '1' : '0', road: opt.road ?? (opt.side === 'new' || kind === 'dark' ? '1' : '0'), ...(kind === 'dark' ? { aim: 'cloud' } : {}) }, (q, i) => {
  const ahead = i.ahead;
  // (Two places may lie within one turn of the wheel: then the nearer one is stood at.)
  while (next + 1 < WAY_IN.length && i.off <= WAY_IN[next + 1][1]) next += 1;
  if (next < WAY_IN.length && i.off <= WAY_IN[next][1]) { keep(q, WAY_IN[next][0]); next += 1; }
  else if (kind === 'dark' && next === WAY_IN.length && ahead < -1.1) { keep(q, 'out on its other side'); next += 1; }
});
if (kind === 'birth') {
  if (next < WAY_IN.length) keep(p, 'at the star');
  // (Turned half round, as a hand drags the sky, and out: so one leaves by the other side.)
  const g = p.sky(), v = p.L.of('knobs.ts').parseValues(p.L.of('cyclical/def.ts').CYCLICAL_DEF, { detail: 'high', minutes: 180, cell: 4 }), O = p.L.of('cyclical/dive.ts');
  if (g.visit !== null) g.visit.yaw += Math.PI;
  for (let k = 0; k < 60; k += 1) p.frame();
  for (let n = 0; n < 160 && p.cell(p.it).off / p.it.size < 2.2; n += 1) { O.omegaEngine.action(p.state, 'wheel-out', v, p.env); for (let k = 0; k < 34; k += 1) p.frame(); }
  keep(p, 'out on its other side');
}
fs.mkdirSync(dir, { recursive: true });
png(path.join(dir, `${opt.name}-${opt.side}.png`), [...pictures, ...truths], pictures.length, w, h, 1);
fs.writeFileSync(path.join(dir, `${opt.name}-${opt.side}.json`), JSON.stringify(kept, null, 1));
console.log(`${opt.name} ${opt.side}: ${pictures.length} places in ${((Date.now() - from) / 1000).toFixed(0)} s`);
process.exit(0);
