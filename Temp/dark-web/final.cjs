// node final.cjs <which> [first last]: the pictures for Luke, into the hand-over folder.
const { sky, sheet, load, D, W, H } = require('./kit.cjs');
const fs = require('node:fs');
const path = require('node:path');
const { spreadAt } = load('cyclical/cosmology.js');
const G = load('cyclical/darkweb-draw.js');
const OUT = 'I:/DEBASER/sessions/handovers/dark-web-1222/round-4/';
fs.mkdirSync(OUT, { recursive: true });
const clock = (f) => { const m = f * 60; return `${Math.floor(m)}:${String(Math.floor((m % 1) * 60)).padStart(2, '0')} of 60:00`; };
const wide = (f) => ({ x: 0.5, y: 0.25, z: 1 / spreadAt(f) });
function shot(f, cam, look, web = false, taken = false) {
  G.TAKEN.on = taken;
  D.DARK.look = look;
  const kept = [...G.SPANS];
  if (web) G.SPANS.splice(0, 9, { id: 'proof', from: 0, full: 1e-6, hold: 1, gone: 1.1 });
  const s = sky({ f, cam });
  for (let i = 0; i < 2; i += 1) s.draw();
  G.SPANS.splice(0, 9, ...kept);
  return s.pixels.slice();
}
const pair = (list) => list.flatMap(([f, cam, name]) => [{ words: `LIVE TODAY  ${name}, ${clock(f)}`, pixels: shot(f, cam, 'unseen') }, { words: 'NEW  the same moment', pixels: shot(f, cam, 'layer') }]);
const strip = (file, list, cam = wide) => sheet(OUT + file, list.map((f) => ({ words: clock(f), pixels: shot(f, cam(f), 'layer') })), 2);
const HIS = 0.7783; // Luke's own picture: cycle 2522, 07:47
const jobs = {
  his: () => sheet(OUT + '6-his-moment-three-ways.png', [{ words: `LIVE TODAY  his picture's moment, ${clock(HIS)}`, pixels: shot(HIS, wide(HIS), 'unseen'), k: 3 }, { words: 'A  the same filaments, with finer branches', pixels: shot(HIS, wide(HIS), 'layer'), k: 3 }, { words: 'B  the clay body at this moment instead', pixels: shot(HIS, wide(HIS), 'layer', false, true), k: 3 }], 1),
  widest: () => sheet(OUT + '7-widest-at-three-ages.png', pair([0.32, 0.45, 0.6].map((f, i) => [f, wide(f), `the widest view, ${['young', 'grown', 'old'][i]}`])), 2),
  nearer: () => sheet(OUT + '8-nearer.png', pair([[0.5, { x: 0.5, y: 0.25, z: 1 }, 'as the page opens'], [0.42, { x: 0.57, y: 0.13, z: 1.8 }, 'a little nearer'], [0.42, { x: 0.35, y: 0.12, z: 2.6 }, 'nearer still']]), 2),
  opening: () => strip('9-the-old-light-drains-and-the-clay-is-left.png', [0.056, 0.066, 0.076, 0.084, 0.1, 0.13]),
  passage: () => strip('10-clay-into-the-filaments-as-the-first-suns-light.png', [0.24, 0.256, 0.268, 0.28, 0.3, 0.33]),
};
if (jobs[process.argv[2]]) jobs[process.argv[2]]();
