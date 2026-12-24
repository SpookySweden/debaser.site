/* HOT DISC's ten stills: BEFORE on the left, NEW on the right, 480 x 270 cells of 4 pixels: `node Temp/hot-disc/stills.cjs [--only 03]`, into docs/lanes/hot-disc/. */
const fs = require('node:fs');
const path = require('node:path');
const K = require('./kit.cjs');
const OUT = path.join(K.ROOT, 'docs', 'lanes', 'hot-disc');
const [SMALL, MIDDLING, GIANT] = [12944, 17505, 11506];
// (The first: from the star UMTOV-17, as the fault was found.)
const STILLS = [
  ['01-giant-brown-from-umtov-17', GIANT, 'brown', { star: 'UMTOV-17' }],
  ['02-giant-brown-arrived', GIANT, 'brown', { zoom: 1 }],
  ['03-giant-brown-its-disc', GIANT, 'brown', { zoom: 0.5 }],
  ['04-giant-brown-beside', GIANT, 'brown', { zoom: 0.6, turn: 1.6, pitch: -0.05 }],
  ['05-giant-brown-close', GIANT, 'brown', { zoom: 0.2 }],
  ['06-giant-black-its-disc', GIANT, 'black', { zoom: 0.5 }],
  ['07-middling-brown-its-disc', MIDDLING, 'brown', { zoom: 0.45, turn: 0.9, pitch: -0.3 }],
  ['08-middling-light-its-disc', MIDDLING, 'light', { zoom: 0.5 }],
  ['09-small-black-its-disc', SMALL, 'black', { zoom: 0.6, turn: 1, pitch: -0.2 }],
  ['10-small-light-from-afar', SMALL, 'light', { zoom: 1.6 }],
];
(async () => {
  const only = process.argv.includes('--only') ? process.argv[process.argv.indexOf('--only') + 1] : '';
  for (const [name, dot, page, at] of STILLS.filter(([n]) => n.startsWith(only))) {
    const two = [K.BEFORE, undefined].map((text) => {
      const p = K.into(K.load(text), { dot, page });
      if (at.star) {
        const k = p.sky.systems.findIndex((s) => s.name === at.star);
        if (k < 0) throw new Error('no star ' + at.star);
        p.SP.goTo(p.sky, k, p.gv());
        p.skip(700);
        const s = p.sky.systems[k], h = p.sky.holes.find((q) => q.giant);
        Object.assign(p.sky.visit, { yaw: Math.atan2(h.x - s.x, h.z - s.z), pitch: Math.atan2(h.y - s.y, Math.hypot(h.x - s.x, h.z - s.z)) });
        p.skip(3);
        p.draw();
      } else {
        K.toHeart(p);
        K.stand(p, at.zoom, p.sky.visit.yaw + (at.turn ?? 0), at.pitch);
      }
      return p;
    });
    fs.mkdirSync(OUT, { recursive: true });
    await K.save(path.join(OUT, name + '.png'), two.map((p) => p.shown()), two[0].w, two[0].h, 4);
    console.log(name);
  }
})();
