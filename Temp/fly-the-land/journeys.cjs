// One journey of the page's OMEGA (its own door, `block-door.ts`) or of STARFIELDPLUS, played on a clock and dice of its own: node Temp/fly-the-land/journeys.cjs <name> <folder with app/lib> [plant]   One fingerprint of every cell a picture, as JSON.
const { createHash } = require('node:crypto'), fs = require('node:fs'), path = require('node:path'), S = require('../SPLIT-OMEGA/same-sky.cjs');
const NAMES = ['web', 'system', 'orbit', 'ground', 'walk', 'plus'], EACH = 168, W = 256, H = 144;
module.exports = { NAMES, EACH };
if (require.main === module) {
  const [, , name, root] = process.argv, L = S.loader(path.resolve(root)), prints = [], O = L.of('cyclical/dive.ts'), SIM = L.of('starfieldplus/sim.ts'), E = L.of('engine.ts');
  const palette = Object.fromEntries(E.DYES.map((d, n) => [d, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)])), px = new Uint32Array(W * H);
  const p = name === 'plus' ? S.plus(L, {}) : S.omega(L, {}, { into: name !== 'web' }), door = name === 'plus' ? L.of('starfieldplus/sim.ts').starfieldplusEngine : L.of('cyclical/block-door.ts').omegaDoor;
  const step = (n) => { for (let k = 0; k < n; k += 1) { L.tick(16); door.step(p.state, p.v, p.env); } }, shot = () => { door.render(p.state, p.v, px, palette, p.env); prints.push(createHash('sha1').update(new Uint8Array(px.buffer)).digest('hex').slice(0, 20)); };
  const go = (acts, each = 2) => { while (prints.length < EACH) { const a = acts[prints.length % acts.length]; if (a) door.action(p.state, a, p.v, p.env); step(each); shot(); } };
  const there = (planet) => { const g = p.sky(), alive = L.of('starfieldplus/sun-now.ts').sunHere, k = S.pick(g, (s) => S.rocky(s) >= 0 && alive(g, g.systems.indexOf(s))?.state === 'shining'); /* (round a sun not lit yet no world is drawn) */ SIM.goTo(g, k, p.gv(), planet ? S.rocky(g.systems[k]) : -1); }, away = () => SIM.terrainAway(p.sky());
  const down = (to) => { for (let k = 0; k < 90 && !((away() ?? 9) < to); k += 1) { door.action(p.state, 'zoom-in', p.v, p.env); step(5); if (k % 4 === 0) shot(); } step(20); if (!((away() ?? 9) < to)) throw new Error(`never came down: ${away()}`); };
  if (name !== 'web') { step(5); door.render(p.state, p.v, px, palette, p.env); }
  if (name === 'web') go(['wheel-in', null, null, null, null, null]);
  if (name === 'system') { there(false); go([null, null, null, 'left', null, null, null, 'wheel-out'], 3); }
  if (name === 'orbit') { there(true); step(300); go([null, null, null, 'zoom-in'], 2); }
  if (name === 'ground') { there(true); step(320); down(1.02); go([null, null, null, null, 'zoom-in', null, null, 'zoom-out'], 2); }
  if (name === 'walk') { there(true); step(320); down(1.004); go(['up', null, null, 'left', null, 'up', null, null], 2); }
  if (name === 'plus') go(['nearest', ...Array(40).fill(null), 'follow', ...Array(30).fill(null), 'wheel-in', null, 'wheel-in'], 4);
  process.stdout.write(JSON.stringify({ prints, ground: name === 'plus' || name === 'web' ? 0 : (p.sky().terrain?.frame ?? 0), away: name === 'plus' || name === 'web' ? null : away() })); void fs;
}
