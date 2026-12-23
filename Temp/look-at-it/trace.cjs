#!/usr/bin/env node
/* LOOK AT IT, picture by picture (SMOOTH ROLLS, 2026-12-22): rolls in past a galaxy's heart to a star and back out to the web, and
 * says for every picture where the view is and what it follows. `--cycle 2552 --at 0.30 --dot 7301 --out x.json [--film x.mp4] [--only in] [--fling]`. */
const fs = require('node:fs');
const { open, film, sleep } = require('./omega.cjs');
const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);

/** Rolls, `gap` ms apart, by the page's own clock (a hand doesn't wait for the picture). */
async function main() {
  const sky = await open({ at: Number(arg('--at', '0.30')) });
  const gap = Number(arg('--gap', '110'));
  const dot = Number(arg('--dot', '7301'));
  const trace = async (act) => {
    await sky.ask(() => {
      const k = globalThis.__look;
      const out = (globalThis.__trace = []);
      let was = null;
      k.onFrame = (pixels) => {
        let changed = 0;
        for (let i = 0; was !== null && i < pixels.length; i += 1) if (was[i] !== pixels[i]) changed += 1;
        was = pixels.slice();
        const s = k.state;
        const g = s.galaxy;
        const v = g?.visit ?? null;
        out.push({ t: Math.round(performance.now()), changed: +((100 * changed) / pixels.length).toFixed(1), rung: s.rung, scale: k.fn.scaleOf(s), depth: k.fn.depthOf(s, k.values), web: +s.cosmos.root.cam.z.toFixed(2), webTo: +s.cosmos.root.camTo.z.toFixed(2), system: v?.system, planet: v?.planet, spot: v?.spot !== undefined, shown: v?.shown, zoom: v?.zoom, off: v?.off === undefined ? null : [Math.round(v.off.x), Math.round(v.off.y)], clock: g?.clock, arrive: v?.arrive, cam: g ? [g.camera.x, g.camera.y, g.camera.z, g.camera.fx, g.camera.fy, g.camera.fz].map((n) => +n.toFixed(3)) : null, ruler: g?.ruler.of });
      };
    });
    await act();
    const list = await sky.ask(() => {
      globalThis.__look.onFrame = undefined;
      return globalThis.__trace;
    });
    return list.slice(1).map((f, n) => ({ ...f, ms: f.t - list[n].t, zoomed: +(f.depth / list[n].depth).toFixed(3) }));
  };
  const say = (name, list) => {
    if (list.length === 0) return;
    const worst = [...list].sort((a, b) => Math.abs(Math.log(b.zoomed)) - Math.abs(Math.log(a.zoomed)))[0];
    console.log(`${name}: ${list.length} pictures; the most the zoom moved in one: x${worst.zoomed} (${worst.ms} ms); the most of the picture changed in one: ${Math.max(...list.map((f) => f.changed))}%`);
  };
  const result = {};
  const both = async () => {
    const only = arg('--only', 'both');
    result.in = await trace(async () => {
      await sky.into(dot, 70);
      for (let n = 0; n < 60 && (await sky.see()).scale !== 'SYSTEM'; n += 1) await sky.roll(1, gap);
      await sleep(800);
    });
    say('IN ', result.in ?? []);
    if (only === 'in') return;
    result.out = await trace(async () => {
      // (`--fling`: a free-spinning wheel, 12 rolls at once; else a roll each `gap`.)
      if (process.argv.includes('--fling')) {
        for (let n = 0; n < 6; n += 1) {
          for (let k = 0; k < 12; k += 1) await sky.act('wheel-out');
          await sleep(300);
        }
      } else {
        for (let n = 0; n < 90 && (await sky.see()).rung !== 'cosmos'; n += 1) await sky.roll(-1, gap);
        await sky.roll(-20, 70);
      }
      await sleep(1000);
    });
    say('OUT', result.out);
    const over = result.out.findIndex((f) => f.rung === 'cosmos');
    console.log(`the hand-over: ${result.out.slice(Math.max(0, over - 4), over + 8).map((f, n) => `${n === 4 ? '| ' : ''}${f.zoomed}`).join(' ')}`);
  };
  if (process.argv.includes('--film')) {
    const told = await film(sky, arg('--film'), both, { width: 1280, crf: 27 });
    console.log(`film: ${told.seconds.toFixed(1)} s`);
  } else await both();
  if (sky.errors.length > 0) console.log(`PAGE ERRORS: ${sky.errors.join(' | ')}`);
  fs.writeFileSync(arg('--out', '/tmp/trace.json'), JSON.stringify(result));
  await sky.close();
  process.exit(0);
}
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
