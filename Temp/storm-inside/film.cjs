/*
 * INSIDE A STORM's films and stills, by the sky's own code with no browser: `node Temp/storm-inside/film.cjs <water|gas|orbit> [out.mp4] [--off] [--copy tree]`.
 * Only what a reader has is pressed: a storm's name, the arrows, the wheel, ESC. Each film is a list of moments (seconds in) and what is pressed then.
 * Prints, second by second, how strong the storm is, how far you are from its middle and what the picture's light is. `--stills dir`: a PNG a second.
 */
const cp = require('node:child_process');
const path = require('node:path');
const fs = require('node:fs');
const B = require('./bench.cjs');
const argv = process.argv.slice(2);
const flag = (n) => { const i = argv.indexOf(`--${n}`); return i < 0 ? null : argv[i + 1] ?? ''; };
const FILMS = {
  // `wait`: steps before the film; `before`: pressed then, at those steps; `at`: seconds and keys in the film.
  // Down into it, through it to its eye (the light coming up), the eye closing, the storm over land, and out by the arrows.
  water: { place: [23, 1, 4], wait: 880, name: 'NEREL', seconds: 40, before: [[360, 'ride']], at: [[24, 'storm:'], [24.1, 'up*3'], [25.5, 'up*3'], [27, 'up*3'], [29, 'up*3'], [31, 'up*3'], [33, 'up*3'], [35, 'up*3'], [37, 'up*3']] },
  gas: { place: [3, 0, 1], wait: 600, name: '-', seconds: 20, before: [[290, 'ride']], at: [] },
};
const which = argv[0];
const F = process.env.FILM ? JSON.parse(process.env.FILM) : FILMS[which];
const OUT = path.join(B.ROOT, 'Temp/storm-inside/out', flag('copy') ?? 'tree', 'backdrops');
const I = fs.existsSync(path.join(OUT, 'starfieldplus/inside.js')) ? require(path.join(OUT, 'starfieldplus/inside.js')) : null;
if (I) I.INSIDE.on = !argv.includes('--off');
const k = B.open(OUT, F.place);
k.run(F.wait);
const storms = () => k.s.galaxy.storms;
let name = F.name;
const press = (key) => {
  const [what, times] = key.split('*');
  if (what === 'ride') {
    if (name === '-') name = storms().list.filter((o) => !o.over && o.light >= 1).sort((a, b) => b.top - a.top)[0].name;
    k.act(`storm:${name}`);
  } else if (what === 'toward' || what === 'away') {
    // (The arrow a reader would choose, looking at its ring: the one that brings the storm's middle nearer, or leaves it behind.)
    const c = k.s.galaxy.visit.terrain.c;
    const s = [...I.clouds].sort((a, b) => a.off - b.off)[0];
    for (let n = 0; n < Number(times ?? 1); n += 1) {
      const was = [[...c.gAim], [...c.tAim]];
      let best = null;
      for (const arrow of ['left', 'right', 'up', 'down']) {
        k.act(arrow);
        const cos = c.gAim[0] * s.x + c.gAim[1] * s.y + c.gAim[2] * s.z;
        if (best === null || (what === 'toward' ? cos > best.cos : cos < best.cos)) best = { cos, arrow };
        was[0].forEach((v, i) => (c.gAim[i] = v));
        was[1].forEach((v, i) => (c.tAim[i] = v));
      }
      k.act(best.arrow);
    }
  } else for (let n = 0; n < Number(times ?? 1); n += 1) k.act(what);
};
for (const [steps, key] of F.before) { press(key); for (let n = 0; n < steps; n += 1) { k.run(1); if (n % 6 === 0) k.draw(); } }
const mp4 = argv[1]?.endsWith('.mp4') ? argv[1] : null;
const [w, h] = [k.env.w, k.env.h];
const ff = mp4 ? cp.spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${w}x${h}`, '-r', '30', '-i', '-', '-vf', `scale=${w * 3}:${h * 3 - 1}:flags=neighbor`, '-c:v', 'libx264', '-preset', 'medium', '-crf', process.env.CRF ?? '24', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4], { stdio: ['pipe', 'inherit', 'inherit'] }) : null;
const stills = flag('stills');
let last = 0;
let lit = 0;
(async () => {
  const todo = [...F.at];
  for (let n = 0; n < F.seconds * 30; n += 1) {
    while (todo.length > 0 && n / 30 >= todo[0][0]) press(todo.shift()[1]);
    k.run(2);
    k.draw();
    if (ff) {
      const frame = Buffer.from(k.pixels.buffer.slice(0));
      for (let i = 3; i < frame.length; i += 4) frame[i] = 255;
      if (!ff.stdin.write(frame)) await new Promise((done) => ff.stdin.once('drain', done));
    }
    // (A still of every third flash, at its height.)
    const struck = storms().inside?.count ?? 0;
    if (stills && struck !== last) {
      last = struck;
      if (I.FELT.round > 0.2) B.png(path.join(stills, `flash-${which}-${String((n / 30).toFixed(1)).padStart(4, '0')}-${(lit += 1)}.png`), k.pixels, w, h, 2);
    }
    if (n % 30 === 0) {
      const s = storms().list.find((o) => o.name === name);
      const v = k.s.galaxy.visit;
      let sum = 0;
      for (let i = 0; i < k.pixels.length; i += 7) sum += Math.max(k.pixels[i] & 255, (k.pixels[i] >>> 8) & 255, (k.pixels[i] >>> 16) & 255);
      console.log(`${n / 30}s ${name} ${s ? `top ${s.top.toFixed(2)} size ${s.size.toFixed(2)}` : 'gone'} ${v.terrain ? `ground ${Math.exp(v.terrain.c.lh).toFixed(4)}` : `away ${(v.deck ?? 0).toFixed(3)}`} over ${storms().ride?.over.toFixed(2) ?? '-'} light ${((sum * 7) / k.pixels.length).toFixed(0)} flashes ${storms().inside?.count ?? '-'} felt ${I?.FELT ? `${I.FELT.round.toFixed(2)} near ${I.clouds.map((c) => `${c.worst.toFixed(2)}@${c.off.toFixed(2)} eye ${c.eye.toFixed(1)}x${c.wide.toFixed(2)}`)[0]}` : ''}`);
      if (stills) B.png(path.join(stills, `${which}-${String(n / 30).padStart(2, '0')}.png`), k.pixels, w, h, 1);
    }
  }
  if (ff) ff.stdin.end();
})();
