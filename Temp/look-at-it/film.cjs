#!/usr/bin/env node
/*
 * LOOK AT IT, the journeys: flown in a real browser, filmed, photographed and measured.
 *   node Temp/look-at-it/film.cjs --journey J2 --at 0.4 --out x.mp4 [--cell 5] [--theme signal] [--detail high] [--only world] [--kind ice] [--stage burning]
 * Beside x.mp4 it leaves x.jpg (every stop, with the corner's words) and x.json (every number). LOOK_BASE=http://localhost:3000 uses a
 * server already up (`node Temp/look-at-it/film.cjs --serve` keeps one).
 */
const fs = require('node:fs');
const { open, film, sheet, serve, sleep, WIDE, TALL } = require('./omega.cjs');
const { flicker, near, dark, speed } = require('./measure.cjs');

const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);

/** Into an ordinary lit galaxy and to its `where` (star, world, ground), as a reader rolls and clicks. */
async function arrive(sky, where, { stage = 'burning', kind, galaxy: sort, outlives, system: asked } = {}) {
  const s0 = await sky.see();
  if (s0.rung !== 'galaxy') {
    let list = [];
    for (const wants of [{ stage, kind: sort, outlives }, { stage, outlives }, { stage }, { stage: 'burning' }, { stage: 'fading' }, { stage: 'young' }, {}]) {
      list = await sky.galaxies(wants);
      if (list.length > 0) break;
    }
    list.sort((a, b) => (a.kind === 'dwarf') - (b.kind === 'dwarf'));
    sky.galaxy = list[0];
    await sky.into(list[0].i);
  }
  if (where === 'galaxy') return sky.see();
  await sky.ask(() => void (globalThis.__debaserDriveSeen ??= {}));
  const systems = await sky.worlds();
  let to = { system: asked ?? systems.find((s) => s.planets >= 3)?.system ?? systems[0]?.system ?? 0, planet: -1 };
  if (where !== 'star') {
    // A world with ground, of the kind asked for if there is one.
    let found = null;
    for (const s of systems.slice(0, 40)) {
      for (let p = 0; p < s.planets; p += 1) {
        const is = await sky.kind(s.system, p);
        if (is === null) continue;
        found ??= { system: s.system, planet: p, kind: is };
        if (kind === undefined || is === kind) {
          found = { system: s.system, planet: p, kind: is };
          break;
        }
      }
      if (found !== null && (kind === undefined || found.kind === kind)) break;
    }
    if (found !== null) to = found;
  }
  sky.world = to;
  await sky.fly(to.system, to.planet, 1000);
  for (let n = 0; n < 40 && (await sky.see()).arrive < 1; n += 1) await sleep(500);
  await sleep(1500);
  if (where === 'ground') await sky.down(1.02);
  return sky.see();
}

/** A stop: a picture, the words, and where you are in numbers. */
function album(sky) {
  const cards = [];
  const stop = async (name, more = {}) => {
    const png = await sky.page.screenshot();
    const [words, see, far, below] = [await sky.words(), await sky.see(), await near(sky), await dark(sky)];
    cards.push({ png, name, words, see, far, dark: below, ...more, lines: [name, words.title, words.clock, words.galaxy, words.where, `far galaxies: ${far.drawn} drawn, the biggest ${far.biggest} cells; ${far.overFour} over 4 cells`, `darker than the page: ${below.cells} cells`, ...Object.entries(more).map(([k, v]) => `${k}: ${JSON.stringify(v)}`)] });
    console.log(`  ${name} | ${words.title} | ${words.clock?.slice(0, 40)} | ${words.galaxy} | far ${JSON.stringify(far)}`);
  };
  return { cards, stop };
}

const JOURNEYS = {
  /** STAY THROUGH THE TURN: at a planet, FOLLOW on, its card open; `--from` (a share of the cycle) to 1.067. */
  J1: {
    at: 0.62,
    async go(sky, { stop, reel, options }) {
      const from = Number(arg('--film-from', '0.965'));
      await arrive(sky, 'world', { stage: options.stage ?? 'fading', kind: options.kind, galaxy: options.galaxy });
      // The card, by a click on the world; then FOLLOW on it.
      await sky.page.mouse.click(WIDE / 2, TALL / 2);
      await sleep(600);
      await sky.act('edit-follow');
      await sky.page.mouse.move(500, 200);
      const wait = async (f) => {
        for (;;) {
          const hour = await sky.hour();
          if (hour >= f || hour < 0.3) break;
          await sleep(Math.min(3000, Math.max(50, (f - hour) * sky.length)));
        }
      };
      for (const f of [0.7, 0.78, 0.84, 0.9, 0.95]) {
        if ((await sky.hour()) > f) continue;
        await wait(f);
        await stop(`${Math.round(f * 60)} MIN OF THE HOUR`);
      }
      await wait(from);
      await reel('turn', async () => {
        await wait(0.997);
        await stop('JUST BEFORE THE TURN');
        await sleep(0.006 * sky.length);
        for (const f of [0.003, 0.02, 0.045, 0.066]) {
          while ((await sky.hour()) < f || (await sky.hour()) > 0.9) await sleep(200);
          await stop(`${(f * 60).toFixed(1)} MIN INTO THE NEXT CYCLE`);
        }
      });
    },
  },
  /** THE SKY CLOSE UP: at a star, at a world, low over ground, in the galaxy of `--stage`. */
  J2: {
    at: 0.45,
    async go(sky, { stop, reel, options }) {
      const { stage, kind, galaxy } = options;
      await reel('sky', async () => {
        await arrive(sky, 'star', { stage, galaxy });
        await stop('AT A STAR');
        await arrive(sky, 'world', { kind });
        await stop('AT A WORLD');
        await sky.down(1.02);
        await stop('LOW OVER GROUND', { kind: sky.world.kind, radii: await sky.away() });
      });
    },
  },
  /** THE GROUND IN MOTION: `--kind`; from orbit down, a slow drag, standing still, through dusk. */
  J3: {
    at: 0.45,
    async go(sky, { stop, reel, options }) {
      const box = [40, 40, Math.floor((WIDE * 0.7) / sky.cell), Math.floor((TALL * 0.8) / sky.cell)];
      await arrive(sky, 'world', { stage: options.stage, kind: options.kind, galaxy: options.galaxy });
      const word = String(sky.world.kind).toUpperCase();
      await stop(`${word}: FROM ORBIT`, { flicker: await flicker(sky, 3000) });
      await reel('down', async () => {
        await sky.down(1.12);
        await sleep(1500);
        await stop(`${word}: IN ITS SKY`, { day: await sky.day(), radii: await sky.away(), flicker: await flicker(sky, 3000, box) });
        await sky.down(1.01);
        await sleep(3000);
        await stop(`${word}: LOW`, { day: await sky.day(), radii: await sky.away() });
      });
      await reel('still', async () => {
        const f = await flicker(sky, 8000, box);
        await stop(`${word}: STANDING STILL`, { day: await sky.day(), flicker: f, speed: await speed(sky, 3000) });
      });
      await reel('drag', async () => {
        await sky.page.mouse.move(1100, 600);
        await sky.page.mouse.down();
        for (let n = 0; n < 110; n += 1) {
          await sky.page.mouse.move(1100 - n * 5, 600 - n * 1.5);
          await sleep(60);
          if (n === 55) await stop(`${word}: DRAGGED, HALF WAY`);
        }
        await sky.page.mouse.up();
        await sleep(1000);
        await stop(`${word}: DRAGGED`);
      });
      if (options.dusk !== false) {
        // Night brought on by the world's own turning: a faster TIME, standing where you are.
        await reel('dusk', async () => {
          await sleep(Number(arg('--dusk', '24')) * 1000);
          await stop(`${word}: LATER`, { day: await sky.day() });
        });
      }
    },
  },
};

async function main() {
  if (process.argv.includes('--serve')) {
    const s = await serve();
    console.log(`LOOK_BASE=${s.base}`);
    setInterval(() => {}, 1e6);
    return;
  }
  const id = arg('--journey', 'J2');
  const journey = JOURNEYS[id];
  if (journey === undefined) throw new Error(`no journey ${id}: ${Object.keys(JOURNEYS).join(', ')}`);
  const out = arg('--out', `Temp/look-at-it/out/${id}.mp4`);
  const options = { stage: arg('--stage'), kind: arg('--kind'), galaxy: arg('--galaxy') };
  const settings = { at: Number(arg('--at', String(journey.at))), cell: Number(arg('--cell', '4')), theme: arg('--theme', 'signal'), detail: arg('--detail', 'high'), minutes: Number(arg('--minutes', '10')), colours: arg('--colours', 'true'), reduced: process.argv.includes('--still') };
  const sky = await open(settings);
  const { cards, stop } = album(sky);
  let films = 0;
  const reel = async (name, act) => {
    if (process.argv.includes('--no-film')) return act();
    const file = (films += 1) === 1 && process.argv.includes('--one') ? out : out.replace(/\.mp4$/, `-${name}.mp4`);
    const told = await film(sky, file, act, { width: Number(arg('--width', '1280')), crf: Number(arg('--crf', '27')) });
    console.log(`  film ${file}: ${told.pictures} pictures, ${told.seconds.toFixed(1)} s, ${(fs.statSync(file).size / 1e6).toFixed(1)} MB`);
  };
  let failed = null;
  try {
    await journey.go(sky, { stop, reel, options });
  } catch (error) {
    failed = error;
    await stop('STOPPED HERE').catch(() => {});
  }
  if (cards.length > 0) await sheet(sky, out.replace(/\.mp4$/, '.jpg'), `${id} ${process.argv.slice(2).filter((a) => !a.startsWith('--out') && a !== out && a !== id && a !== '--journey').join(' ')}`, cards, Number(arg('--columns', '3')));
  fs.writeFileSync(out.replace(/\.mp4$/, '.json'), JSON.stringify({ journey: id, settings, galaxy: sky.galaxy, world: sky.world, errors: sky.errors, stops: cards.map(({ png, lines, ...rest }) => rest) }, null, 1));
  if (sky.errors.length > 0) console.log(`  PAGE ERRORS: ${sky.errors.join(' | ')}`);
  await sky.close();
  if (failed !== null) throw failed;
  process.exit(0);
}

module.exports = { arrive, album, JOURNEYS };
if (require.main === module)
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
