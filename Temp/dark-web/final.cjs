// node final.cjs <which> [first last]: the second round of pictures for Luke, into the hand-over folder.
const { sky, sheet, load, D, W, H } = require('./kit.cjs');
const fs = require('node:fs');
const path = require('node:path');
const { spreadAt } = load('cyclical/cosmology.js');
const G = load('cyclical/darkweb-draw.js');
const OUT = 'I:/DEBASER/sessions/handovers/dark-web-1222/round-2/';
fs.mkdirSync(OUT, { recursive: true });
const clock = (f) => { const m = f * 60; return `${Math.floor(m)}:${String(Math.floor((m % 1) * 60)).padStart(2, '0')} of 60:00`; };
const wide = (f) => ({ x: 0.5, y: 0.25, z: 1 / spreadAt(f) });
function shot(f, cam, look, web = false) {
  D.DARK.look = look;
  const kept = [...G.SPANS];
  if (web) G.SPANS.splice(0, 9, { id: 'proof', from: 0, full: 1e-6, hold: 1, gone: 1.1 });
  const s = sky({ f, cam });
  for (let i = 0; i < 2; i += 1) s.draw();
  G.SPANS.splice(0, 9, ...kept);
  return s.pixels.slice();
}
const pair = (list) => list.flatMap(([f, cam, name]) => [{ words: `LIVE TODAY  ${name}, ${clock(f)}`, pixels: shot(f, cam, 'unseen') }, { words: 'ROUND 2  the same moment', pixels: shot(f, cam, 'layer') }]);
const strip = (file, list, cam = wide) => sheet(OUT + file, list.map((f) => ({ words: clock(f), pixels: shot(f, cam(f), 'layer') })), 2);
const jobs = {
  widest: () => sheet(OUT + '1-widest-at-three-ages.png', pair([0.32, 0.44, 0.58].map((f, i) => [f, wide(f), `the widest view, ${['young', 'grown', 'old'][i]}`])), 2),
  nearer: () => sheet(OUT + '2-nearer.png', pair([[0.5, { x: 0.5, y: 0.25, z: 1 }, 'as the page opens'], [0.42, { x: 0.57, y: 0.13, z: 1.8 }, 'a little nearer']]), 2),
  knot: () => { const cam = { x: 0.826, y: 0.166, z: 2.6 }; return sheet(OUT + '3-light-bent-round-a-knot.png', [{ words: 'LIVE TODAY  a thick knot, no black hole near', pixels: shot(0.42, cam, 'unseen') }, { words: 'ROUND 2  the same place', pixels: shot(0.42, cam, 'layer') }, { words: 'THE SAME WITH THE CLAY TURNED ON, as proof of what is bending it', pixels: shot(0.42, cam, 'layer', true) }], 1); },
  opening: () => strip('4-the-web-is-left-as-the-old-light-drains.png', [0.056, 0.064, 0.072, 0.08, 0.1, 0.13]),
  passage: () => strip('5-the-passage-clay-to-woven-as-the-first-suns-light.png', [0.24, 0.256, 0.268, 0.278, 0.288, 0.298, 0.31, 0.33]),
  taking: () => strip('6-the-passage-back-and-the-holes-take-it.png', [0.59, 0.615, 0.635, 0.66, 0.7, 0.74, 0.79, 0.84]),
  clay: () => sheet(OUT + '7-the-clay-near-with-gas-falling-onto-it.png', [{ words: `near, ${clock(0.13)}`, pixels: shot(0.13, { x: 0.33, y: 0.27, z: 1.7 }, 'layer'), k: 3 }], 1),
};
if (jobs[process.argv[2]]) jobs[process.argv[2]]();
