/**
 * GALAXIES MEET 2: is a galaxy in a meeting the galaxy the map draws alone? The last picture before its own grains take over beside the first after, at one and the same moment.
 *   node handover.cjs [root] [--at 0.002] [--zooms 14,24,38]
 * Each of the two in a round of 1.5 of its half: its lit cells, their light, how far out they lie (of its half), how many inks, how many of its cells it still lights.
 */
const { open } = require('./kit.cjs');
const path = require('node:path');
const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i < 0 ? d : argv[i + 1]; };
const T = open(path.resolve(argv[0] && !argv[0].startsWith('--') ? argv[0] : `${__dirname}/../..`));
const PAIRS = [[414, 5], [415, 8], [416, 10], [415, 14], [415, 1]];
const F = Number(opt('--at', 0.002));
const light = T.L('cyclical/one-light.ts').lightOf;
const { zoomOf, heightOf } = T.L('cyclical/lift.ts');
const { spreadAt } = T.L('cyclical/cosmology.ts');
for (const [hour, k] of PAIRS) {
  for (const z of opt('--zooms', '14,24,38').split(',').map(Number)) {
    // (A sky of its own for each: nothing kept from the last.)
    const s = T.sky(hour);
    const meet = s.list()[k];
    s.at(s.when(meet, F));
    const shot = (alone) => { s.alone(alone); if (alone) { meet.pair = null; meet.work = null; meet.left = null; meet.come = 0; } s.at(s.when(meet, F)); for (let q = 0; q < 12; q += 1) { s.web(); if (alone || meet.pair !== null || meet.left !== null) break; } return s.web(); };
    for (const who of F >= 1 ? [0] : [0, 1]) {
      const dot = who === 0 ? meet.host : meet.visitor;
      s.look(dot, z);
      const [was, now] = [shot(true), shot(false)];
      const cam = s.c.root.cam;
      const view = { w: T.w, h: T.h, x: cam.x, y: cam.y, height: heightOf(cam.z, cam.lift ?? 0), seen: cam.z, k: spreadAt(s.c.rails.f) };
      const at = T.M.pairPlace(s.c, dot, view);
      const trait = T.S.traitsOf(s.c.cycle)[dot];
      const half = T.S.smudgeRadius(z, trait) * ((trait & 3) === 1 ? T.S.longOf(z) : 1);
      const tell = (px) => {
        let [n, sum, out] = [0, 0, 0];
        const inks = new Set();
        const lit = new Set();
        for (let y = 0; y < T.h; y += 1) for (let x = 0; x < T.w; x += 1) {
          const p = px[y * T.w + x];
          const d = Math.hypot(x + 0.5 - at.x, y + 0.5 - at.y) / half;
          if (p === 0 || d > 1.5) continue;
          n += 1; sum += light(p); out += d; inks.add(p); lit.add(y * T.w + x);
        }
        return { n, sum, out: out / n, inks, lit };
      };
      const [a, b] = [tell(was), tell(now)];
      const kept = [...a.lit].filter((q) => b.lit.has(q)).length / a.lit.size;
      let same = 0;
      for (const q of a.lit) if (was[q] === now[q]) same += 1;
      console.log(`${hour}/${k} ${T.S.KIND_IDS?.[trait & 3] ?? ['dwarf', 'spiral', 'giant'][trait & 3]}${who ? ' (visitor)' : ''} zoom ${z} half ${half.toFixed(1)}: cells ${a.n} -> ${b.n}, light ${a.sum.toFixed(1)} -> ${b.sum.toFixed(1)}, out ${a.out.toFixed(2)} -> ${b.out.toFixed(2)}, inks ${a.inks.size} -> ${b.inks.size}, same place ${(kept * 100).toFixed(0)}%, same cell ${((same / a.lit.size) * 100).toFixed(0)}%`);
    }
  }
}
