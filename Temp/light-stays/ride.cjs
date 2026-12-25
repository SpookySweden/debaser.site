/*
 * THE LIGHT STAYS: one way into a galaxy by the wheel, roll by roll, always the same, in plain node: how much of the picture is lit, how much light there is, and what each stage laid of it.
 *   node Temp/light-stays/ride.cjs --age young|grown|old|dwarf [--nth 0] [--tree <commit>] [--rolls 20] [--out <folder for the stills>] [--name x] [--back: and out again] [--size 600x323] [--set '{"light-stays:STAYS:many":0.1}'] [--plants '[[file, from, to]]'] [--old-clouds]
 */
'use strict';
const fs = require('node:fs'), path = require('node:path'), { ROOT, side, dotOf, into, png } = require('../hearth/kit.cjs');
const AGES = { young: ['spiral', 0.3, ['young', 'burning'], 3], grown: ['spiral', 0.42, ['burning', 'young'], 3], old: ['spiral', 0.66, ['fading', 'ember', 'spent', 'burning'], 1], dwarf: ['dwarf', 0.3, ['young', 'burning'], 0], giant: ['giant', 0.42, ['burning', 'fading'], 0] };
const SIM = 'starfieldplus/sim.ts', mark = (n) => `globalThis.__stage?.('${n}', pixels);`;
const MARKS = [[SIM, '  const holed = { ...behind,', `  ${mark('behind')} const holed = { ...behind,`], [SIM, '  const listed = { ...gassed,', `  ${mark('gas')} const listed = { ...gassed,`], [SIM, '  const all = { ...listed,', `  ${mark('systems')} const all = { ...listed,`], [SIM, '  drawLast(drawn);\n', `  ${mark('bodies')} drawLast(drawn); ${mark('last')}\n`]];
/** Cells lit (as the survey's ride counts them: a luminance of 8 and more) and the mean light, in 100 and of 255. */
const lightOf = (px) => { let lit = 0, sum = 0; for (let i = 0; i < px.length; i += 1) { const p = px[i], l = 0.3 * (p & 255) + 0.59 * ((p >>> 8) & 255) + 0.11 * ((p >>> 16) & 255); sum += l; if (l >= 8) lit += 1; } return { lit: (100 * lit) / px.length, mean: sum / px.length }; };
function ride({ age = 'old', nth, tree, w = 600, h = 323, rolls = 20, plants = [], back = false, set = () => {}, each = () => {}, which = 1 / 3, marks = true, clouds = true }) {
  const [kind, f, stages, n0] = AGES[age], me = side(tree ?? ROOT, { hearth: true, w, h, f, plants: [...(marks ? MARKS : []), ...plants] });
  // (Its switch is off on the line: this ride looks at it switched on.)
  if (tree === undefined) me.L('starfieldplus/light-stays.ts').STAYS.on = true;
  set(me);
  // THE CLOUDS AS THE PAGE HAS THEM (NEBULAE): their helper thread run here, by hand, a piece after every picture, by the ride's own clock: the same clouds at the same roll every time.
  if (clouds) { const HP = me.L('starfieldplus/nebula/helper.ts'); HP.nebulaThread.start = () => { const said = [], helper = HP.makeHelper((m) => said.push(m), () => 0), it = { onmessage: null, onerror: null, terminate() {}, postMessage: (m) => line.push(() => { helper.take(m); while (helper.more()) helper.goOn(); while (said.length) it.onmessage?.({ data: said.shift() }); }) }; return it; }; }
  const line = [], step0 = me.step, draw0 = me.draw, real = performance.now.bind(performance);
  const ours = (go) => { performance.now = () => me.now % 1e9; try { return go(); } finally { performance.now = real; } };
  me.step = () => ours(() => { step0(); while (line.length) line.shift()(); });
  me.draw = () => ours(draw0);
  const g = into(me, dotOf(me, kind, nth ?? n0, stages)), W = me.L('starfieldplus/whereabouts.ts'), N = me.L('starfieldplus/sun-now.ts'), LIVE = me.L('starfieldplus/hearth-live.ts'), R = g.portrait.radius;
  const cam = () => W.galaxyCameraOf(g), far = () => { const c = cam(); return Math.hypot(c.x, c.y, c.z) / R; };
  const roll = (way) => { me.act(way); for (let j = 0; j < 26; j += 1) { me.step(); if (j % 4 === 3) me.draw(); } };
  const where = (s) => { const c = cam(), d = [s.x - c.x, s.y - c.y, s.z - c.z], q = d[0] * c.fx + d[1] * c.fy + d[2] * c.fz; return q <= 0 ? null : [w / 2 + ((d[0] * c.rx + d[1] * c.ry + d[2] * c.rz) * c.focal) / q, h / 2 - ((d[0] * c.ux + d[1] * c.uy + d[2] * c.uz) * c.focal) / q]; };
  me.env.pointer = { x: w / 2, y: h / 2, down: false };
  for (let k = 0; k < 12 && far() < 2.5; k += 1) roll('wheel-out');
  for (let k = 0; k < 120; k += 1) { me.step(); if (k % 4 === 0) me.draw(); }
  const suns = g.systems.map((s, k) => [k, s]).filter(([k, s]) => { const r = Math.hypot(s.x, s.z) / R, q = N.sunHere(g, k); return r > 0.35 && r < 0.6 && s.planets.length > 1 && (!q || (q.state === 'shining' && q.light > 0.5)) && where(s); });
  const K = suns.length ? suns[Math.floor(suns.length * which)][0] : 0, rows = [];
  const shoot = (says) => {
    const got = {}; globalThis.__stage = (n, px) => { got[n] = lightOf(px); }; me.draw(); globalThis.__stage = undefined;
    const c = cam(), s = g.systems[K], l = lightOf(me.px);
    const row = { says, far: far(), away: Math.hypot(s.x - c.x, s.y - c.y, s.z - c.z) / R, high: c.y / R, slant: (Math.asin(Math.abs(c.y) / Math.max(1e-9, Math.hypot(c.x, c.y, c.z))) * 180) / Math.PI, wave: me.L('starfieldplus/portrait.ts').waveOf(g.outer.p), by: LIVE.hearthSeen?.by ?? 0, night: me.L('starfieldplus/faraway.ts').farNow.along, ...l, stages: got };
    rows.push(row); each(row, me, g); return row;
  };
  shoot('whole');
  for (let k = 1; k <= rolls; k += 1) { const p = where(g.systems[K]); if (p) me.env.pointer = { x: p[0], y: p[1], down: false }; roll('wheel-in'); shoot(`in ${k}`); }
  if (back) for (let k = 1; k <= rolls; k += 1) { roll('wheel-out'); shoot(`out ${k}`); }
  return { rows, me, g, sun: K, suns: suns.length };
}
/** The greatest fall from one roll to the next, as a share kept (1: none fell). Not where a star is so near that NIGHT SKY draws everything far away: that is its own law, and it is meant; nor from so far that less than a twentieth of the picture is lit at all. */
const worst = (rows, what) => rows.slice(1).map((r, n) => [rows[n].lit < 5 || r.night > 0 || rows[n].night > 0 ? 9 : r[what] / Math.max(1e-9, rows[n][what]), r.says]).sort((a, b) => a[0] - b[0])[0];
module.exports = { AGES, ride, lightOf, worst, png };
if (require.main === module) {
  const opt = (n, or) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? or : process.argv[i + 1]; }, [w, h] = opt('size', '600x323').split('x').map(Number), out = opt('out'), age = opt('age', 'old'), name = opt('name', age), set = JSON.parse(opt('set', '{}'));
  const { rows, sun } = ride({ age, nth: opt('nth') === undefined ? undefined : Number(opt('nth')), which: Number(opt('which', 1 / 3)), tree: opt('tree'), w, h, rolls: Number(opt('rolls', 20)), back: process.argv.includes('--back'), plants: JSON.parse(opt('plants', '[]')), clouds: !process.argv.includes('--old-clouds'),
    set: (me) => { for (const [k, v] of Object.entries(set)) { const [file, thing, ...rest] = k.split(':'); let o = me.L(`starfieldplus/${file}.ts`)[thing]; for (const r of rest.slice(0, -1)) o = o[r]; o[rest.at(-1)] = v; } },
    each: (r, me) => { const st = r.stages, d = []; let was = 0; for (const n of ['behind', 'gas', 'systems', 'bodies', 'last']) { if (!st[n]) continue; d.push(`${n} ${(st[n].lit - was).toFixed(1)}`); was = st[n].lit; }
      console.log(`${name} ${r.says.padEnd(6)} off ${r.far.toFixed(3)} sun ${r.away.toFixed(4)} high ${r.high.toFixed(3)} slant ${r.slant.toFixed(0)} wave ${r.wave.toFixed(2)} disc ${r.by.toFixed(2)} | lit ${r.lit.toFixed(1)} light ${r.mean.toFixed(1)} | ${d.join(', ')}`);
      if (out) { fs.mkdirSync(out, { recursive: true }); png(path.join(out, `${name}-${r.says.replace(' ', '-').replace(/(\d+)/, (n) => n.padStart(2, '0'))}.png`), me.px, w, h, 1, me.ground); } } });
  console.log(`${name}: sun ${sun}; the least kept from one roll to the next: lit ${worst(rows, 'lit').map((v) => (typeof v === 'number' ? v.toFixed(2) : v)).join(' at ')}, light ${worst(rows, 'mean').map((v) => (typeof v === 'number' ? v.toFixed(2) : v)).join(' at ')}`);
}
