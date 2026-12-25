/* ONE ROPE at the fourth depth, and the same one turned. node --max-old-space-size=6000 Temp/WEB-HAIRS/rope.cjs <out> [--which 1] [--budget 2500000] [--mesh 128] [--turns 0,30] [--low 0.35] [--full 90] [--warm 1.1] [--galaxies 14000] [--grow 2] */
'use strict';
const K = require('./kit.cjs'), { Z, C, opt } = K, out = process.argv[2]; require('node:fs').mkdirSync(out, { recursive: true });
const n = 456, which = Number(opt('which', 1)), budget = Number(opt('budget', 2.5e6)), before = Number(opt('before', 1e6)), M = Number(opt('mesh', 128)), room = Z.newRoom(), top = C.movesAt(Number(opt('minute', 27)), Number(opt('grow', C.GROW)));
const { run, says } = K.keep(['rope 2', n, which, budget, before, M, top], () => {
  const law = K.lawFor(n, room), says = []; let run = K.keptWhole(law, top, 256, n), place = K.rope(run, [0.5, 0.25, 0], 0.2, 0.012, which).place, wide = 1;
  for (let k = 2; k <= 4; k += 1) { wide /= 4; const m = k === 4 ? M : 128; run = Z.nearer(law, run, place, 0.66 * wide, top, k === 4 ? budget : before, [m, m, m], k < 4); says.push(`${k}: ${run.count} dots, one in ${Math.round(1 / run.d)}, ${(run.ms / 1000).toFixed(1)} s`); if (k < 4) place = K.rope(run, place, 0.2 * wide, wide * 0.022).place; }
  says.push(`the kernel's memory at most ${(room.most() / 1e6).toFixed(0)} MB`); run.low = []; run.ball = 0.62 * wide; return { run, says };
});
console.log(says.join('\n')); const wide = 0.25 ** 3, shift = opt('to', '0:0:0').split(':').map(Number), place = run.middle.map((v, c) => v + shift[c] * wide);
for (const turn of opt('turns', '0,30').split(',').map(Number)) { const p = K.paint(room, run, `${out}/rope-${turn}.png`, { wide, place, turn: (turn + Number(opt('from', 0))) * Math.PI / 180, tip: Number(opt('tip', 0)) * Math.PI / 180, many: Number(opt('many', 6)), low: Number(opt('low', 0.35)), full: Number(opt('full', 90)), warm: Number(opt('warm', 1.1)), stand: Number(opt('stand', 0.4)), bright: Number(opt('galaxies', 14000)) / run.count / Number(opt('many', 6)) }); console.log(`${turn}: ${p.drawn} points, lit ${p.lit.toFixed(2)}, half ${p.half.toFixed(2)}, top ${p.top.toFixed(0)}`); }
