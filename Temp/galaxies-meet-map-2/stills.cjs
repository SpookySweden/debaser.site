/**
 * GALAXIES MEET 2, the stills: 600 x 323, a cell a pixel, one tree over the other: node stills.cjs <root> <tag> [--pair 414/5] [--sheet]
 * Writes docs/lanes/galaxies-meet-map-2/<name>-<map|ride>-<stage>-<tag>.png in THIS tree.
 */
const { open } = require('./kit.cjs');
const path = require('node:path');
const fs = require('node:fs');
const { spawnSync } = require('node:child_process');
const [root, tag] = [path.resolve(process.argv[2]), process.argv[3]];
const i = process.argv.indexOf('--pair');
const [hour, k] = (i < 0 ? '414/5' : process.argv[i + 1]).split('/').map(Number);
const T = open(root);
const out = path.join(__dirname, '..', '..', 'docs', 'lanes', 'galaxies-meet-map-2');
const save = (name, px) => {
  const file = path.join(out, `${name}-${tag}.png`);
  const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', `${T.w}x${T.h}`, '-i', '-', '-frames:v', '1', '-update', '1', file], { input: T.K.rgb(px, T.palette.nigrosine) });
  if (r.status !== 0) throw new Error(String(r.stderr));
};
fs.mkdirSync(out, { recursive: true });
const s = T.sky(hour);
const meet = s.list()[k];
const m = meet.plan.swing.moments;
const name = `${meet.plan.bodies[0].kind}-${meet.plan.bodies[1].kind}`;
const STAGES = [['1-alone', -0.01], ['2-first-touch', 0.12 * m.pass1], ['3-first-pass', m.pass1 + 0.025], ['4-tails', m.pass1 + 0.6 * (m.pass2 - m.pass1)], ['5-falling-together', m.pass2 + 0.6 * (m.meet - m.pass2)], ['6-one-galaxy', 1.05], ['7-later', 1.6]];
const ready = () => { for (let q = 0; q < 14; q += 1) { s.full(); if (meet.pair !== null || meet.left !== null) break; } return s.full(); };
console.log(name, 'moments', JSON.stringify(m));
for (const [stage, f] of STAGES) {
  s.leave();
  s.at(s.when(meet, f));
  s.look(meet.host, 38, T.w / 2, T.h / 2);
  save(`${name}-map-${stage}`, f < 0 ? s.full() : ready());
  if (f <= 0 || f >= 1.3) continue;
  s.ride(meet);
  save(`${name}-ride-${stage}`, ready());
}
