// THE GALAXY'S BODY FROM WITHIN (OMEGA GRAND part 2): pictures of it, no browser: a galaxy of CYCLICAL's own, one system followed,
// looked along given ways, in the site's own dyes and OMEGA's own settings (640 x 360 cells, as his screen has).
//   node Temp/omega-grand/body-pics.cjs <folder> [a word of the pictures wanted] [colours]
// Wherever sim.ts does not call drawBody yet it shows the sky as it was (so: run it before and after).
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');
const kit = require('../omega-crowd/portrait-kit.cjs');

const [folder, word = '', colours = 'rainbow'] = process.argv.slice(2);
fs.mkdirSync(folder, { recursive: true });
const [W, H] = [640, 360];
const SCALE = 2;
const { ST, ground } = kit;

/** Galaxies: kind, seed, home, and how far from the middle the system looked from should be. */
const WHERE = {
  home: ['spiral', 1998, true, 1400],
  spiral: ['spiral', 4711, false, 1500],
  giant: ['giant', 815, false, 1500],
  dwarf: ['dwarf', 77, false, 420],
};
const worlds = {};
function world(name) {
  if (worlds[name]) return worlds[name];
  const [kind, seed, home, away] = WHERE[name];
  const opts = { home, tilt: null };
  const { world: w } = kit.galaxy(kind, seed, opts);
  const G = kit.of('cyclical', 'grains.ts');
  if (G.lightGrains && !process.env.PLAIN) w.portrait.grains = G.lightGrains(w.portrait.grains, w.systems);
  w.features = { omega: true };
  const armOff = (s) => {
    const d = Math.atan2(s.z, s.x) - Math.log(Math.hypot(s.x, s.z) / 400) / Math.tan(Math.PI / 10);
    return Math.abs(d - Math.PI * Math.round(d / Math.PI));
  };
  const pick = (want) => {
    let best = -1;
    let by = Infinity;
    w.systems.forEach((s, k) => {
      const off = Math.abs(Math.hypot(s.x, s.z) - away) + Math.abs(s.y) * 2 + (kind === 'spiral' ? Math.abs(armOff(s) - want) * 900 : 0);
      if (off < by) [best, by] = [k, off];
    });
    return best;
  };
  const court = w.systems.reduce((best, s, k) => (Math.hypot(s.x, s.y, s.z) < Math.hypot(w.systems[best].x, w.systems[best].y, w.systems[best].z) ? k : best), 0);
  worlds[name] = { w, on: pick(0), between: pick(0.9), court };
  return worlds[name];
}

/** One picture: galaxy, system ('on' an arm, or 'between' two), the way looked (from the way to the heart: turned `turn`, raised `up`), how far out. */
function shot(name, which, turn, up, p = 0, values = kit.VALUES({ colours })) {
  const g = world(name);
  const k = g[which];
  const s = g.w.systems[k];
  const { state, e } = kit.stateAt(g.w, W, H, values, k, p);
  const look = () => Object.assign(state.visit, { yaw: Math.atan2(-s.x, -s.z) + turn, pitch: up });
  look();
  kit.rollTo(state, values, p, e);
  look();
  kit.rollTo(state, values, p, e);
  return kit.picture(state, values, W, H, e);
}

/** At the hole itself, `zoom` times as far off as TO THE HEART comes to. */
function hole(name, zoom, values = kit.VALUES({ colours })) {
  const g = world(name);
  const { state, e } = kit.stateAt(g.w, W, H, values, g.court, 0);
  ST.goToHeart(state, g.court, values);
  for (let n = 0; n < 12; n += 1) {
    Object.assign(state.visit, { arrive: 1, zoom, shown: zoom });
    ST.starfieldplusEngine.step(state, values, e);
  }
  return kit.picture(state, values, W, H, e);
}

const D = Math.PI / 180;
const PICTURES = {
  'home-1-heart': () => shot('home', 'on', 8 * D, -4 * D),
  'home-2-along': () => shot('home', 'on', 180 * D, -4 * D),
  'home-3-arms': () => shot('home', 'between', 95 * D, -5 * D),
  'home-4-up': () => shot('home', 'on', 30 * D, 70 * D),
  'home-5-above': () => shot('home', 'between', 20 * D, -35 * D),
  'home-6-court': () => shot('home', 'court', 4 * D, -8 * D),
  'home-7-hole': () => hole('home', 1),
  'home-8-hole': () => hole('home', 2.6),
  'giant-3-hole': () => hole('giant', 2.6),
  'spiral-1-heart': () => shot('spiral', 'on', 8 * D, -4 * D),
  'giant-1-heart': () => shot('giant', 'on', 8 * D, -10 * D),
  'giant-2-away': () => shot('giant', 'on', 180 * D, -4 * D),
  'giant-4-side': () => shot('giant', 'between', 8 * D, 4 * D),
  'giant-5-court': () => shot('giant', 'court', 4 * D, -8 * D),
  'giant-6-out': () => shot('giant', 'on', 20 * D, -15 * D, 0.7),
  'giant-7-end': () => shot('giant', 'on', 20 * D, -15 * D, 0.95),
  'dwarf-1': () => shot('dwarf', 'on', 8 * D, -10 * D),
  'dwarf-2': () => shot('dwarf', 'on', 120 * D, -10 * D),
  'out-1': () => shot('home', 'on', 20 * D, -15 * D, 0.12),
  'out-2': () => shot('home', 'on', 20 * D, -15 * D, 0.3),
  'out-3': () => shot('home', 'on', 20 * D, -15 * D, 0.5),
  'out-4': () => shot('home', 'on', 20 * D, -15 * D, 0.7),
  'out-5': () => shot('home', 'on', 20 * D, -15 * D, 0.85),
  'unlit': () => shot('spiral', 'on', 8 * D, -4 * D, 0, kit.VALUES({ colours, systems: 20 })),
  'out-giant': () => shot('giant', 'on', 20 * D, -15 * D, 0.5),
  'out-dwarf': () => shot('dwarf', 'on', 20 * D, -15 * D, 0.5),
};

(async () => {
  for (const [name, make] of Object.entries(PICTURES)) {
    if (!name.includes(word)) continue;
    const px = make();
    const raw = Buffer.alloc(W * H * 3);
    px.forEach((v, i) => {
      const c = v === 0 ? ground : v;
      raw[i * 3] = c & 255;
      raw[i * 3 + 1] = (c >>> 8) & 255;
      raw[i * 3 + 2] = (c >>> 16) & 255;
    });
    const file = path.join(folder, `${name}.png`);
    await sharp(raw, { raw: { width: W, height: H, channels: 3 } }).resize(W * SCALE, H * SCALE, { kernel: 'nearest' }).png().toFile(file);
    console.log(file);
  }
})();
