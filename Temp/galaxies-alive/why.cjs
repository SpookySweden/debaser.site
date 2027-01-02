/*
 * WHY ARE THE SUNS NEVER ASKED FOR? The ride of the arms' claim 7, and what turns the way into a galaxy down, picture by picture.
 * Run: node Temp/galaxies-alive/why.cjs [--f 0.3]
 */
'use strict';
const path = require('node:path'), { side, dotOf, into } = require('../hearth/kit.cjs');
const ROOT = path.join(__dirname, '..', '..'), argv = process.argv.slice(2), opt = (n, or) => { const i = argv.indexOf(n); return i < 0 ? or : argv[i + 1]; };
const HL = 'starfieldplus/hearth-live.ts', no = (why) => `return (globalThis.__why = '${why}', NO_WAY);`;
const plants = [
  [HL, 'if (look === undefined || (look.lit ?? look.map) === null) return NO_WAY;', `if (look === undefined || (look.lit ?? look.map) === null) ${no('no maps yet')}`],
  [HL, 'if (map === null) return NO_WAY;', `if (map === null) { globalThis.__name = formName(look.formed); ${no('the sheet of its shape is not made')} }`],
  [HL, 'whole > 0 && deep > 0 && look.last > 0)) return NO_WAY;\n  if (ARMS.on && !cloudsReady', `whole > 0 && deep > 0 && look.last > 0)) ${no('the march is not ready')}\n  if (ARMS.on && !cloudsReady`],
  [HL, 'whole > 0 && deep > 0 && look.last > 0)) return NO_WAY;\n  if (ARMS.on && !(whole', `whole > 0 && deep > 0 && look.last > 0)) ${no('the clouds are not dealt')}\n  if (ARMS.on && !(whole`],
  [HL, 'SUNS.ready?.(sunsLook(look, map, ask)) === false) return NO_WAY;', `SUNS.ready?.(sunsLook(look, map, ask)) === false) ${no('the suns are not dealt')}`],
  [HL, '  return { there: ask.still ?', "  globalThis.__why = `through: whole ${whole.toFixed(2)}, deep ${deep.toFixed(2)}, shape ${formName(look.formed)}`;\n  return { there: ask.still ?"],
];
const me = side(ROOT, { hearth: true, f: Number(opt('--f', 0.3)), plants });
me.L('cyclical/galaxies-switch.ts').GALAXIES_LIVE.on = true;
const H = me.L(HL), S = me.L('starfieldplus/arms-seam.ts'), W = me.L('starfieldplus/whereabouts.ts'), own = S.SUNS.in;
void H;
const g = into(me, dotOf(me, 'spiral', 0));
const far = () => { const c = W.galaxyCameraOf(g); return Math.hypot(c.x, c.y, c.z) / g.portrait.radius; };
let asked = [];
S.SUNS.in = (...all) => { asked.push(all[7] ?? all[6]); own(...all); };
const roll = (name) => { const seen = new Map(); asked = []; me.act(name); for (let j = 0; j < 26; j += 1) { globalThis.__why = 'no way at all for this galaxy'; me.step(); me.draw(); seen.set(globalThis.__why, (seen.get(globalThis.__why) ?? 0) + 1); } console.log(`${name.padEnd(9)} ${far().toFixed(3)} radii off, suns asked ${asked.length}: ${[...seen].map(([k, v]) => `${v}x ${k}`).join(' | ')}`); };
for (let k = 0; k < 12 && far() < 2.5; k += 1) roll('wheel-out');
for (let k = 0; k < 90; k += 1) { me.step(); me.draw(); }
me.env.pointer = { x: 170, y: 130, down: false };
for (let k = 0; k < 20; k += 1) roll('wheel-in');
