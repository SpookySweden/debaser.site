#!/usr/bin/env node
/*
 * LOOK AT IT, the journeys: flown in a real browser, filmed, photographed and measured.
 *   node Temp/look-at-it/film.cjs --journey J2 --at 0.4 --out x.mp4 [--cell 5] [--theme signal] [--detail high] [--only world] [--kind ice] [--stage burning]
 * `--cycle 2552 --dot 5596 --world 3:1`: the same universe, galaxy and world as a run before (its x.json says which).
 * Beside x.mp4 it leaves x.jpg (every stop, with the corner's words) and x.json (every number). LOOK_BASE=http://localhost:3000 uses a
 * server already up (`node Temp/look-at-it/film.cjs --serve` keeps one).
 */
const fs = require('node:fs');
const { open, film, sheet, serve, sleep, WIDE, TALL } = require('./omega.cjs');
const { flicker, near, dark, speed, leaps, worstPair } = require('./measure.cjs');

const arg = (name, fallback) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : fallback);

/** Into an ordinary lit galaxy and to its `where` (star, world, ground), as a reader rolls and clicks. */
async function arrive(sky, where, { stage = 'burning', kind, galaxy: sort, outlives, system: asked } = {}) {
  const s0 = await sky.see();
  if (s0.rung !== 'galaxy') {
    let list = [];
    // (`--dot 5596`, `--world 3:1`: the very galaxy and world of a run before, from its x.json. With `--cycle`, the same place exactly.)
    const dot = arg('--dot', null);
    if (dot !== null) list = [{ i: Number(dot), x: 0, y: 0 }];
    else for (const wants of [{ stage, kind: sort, outlives }, { stage, outlives }, { stage }, { stage: 'burning' }, { stage: 'fading' }, { stage: 'young' }, {}]) {
      list = await sky.galaxies(wants);
      if (list.length > 0) break;
    }
    // (The nearest the middle, the big ones first.)
    const off = (g) => Math.hypot(g.x - WIDE / sky.cell / 2, g.y - TALL / sky.cell / 2) + (g.kind === 'dwarf' ? 1e4 : 0);
    list.sort((a, b) => off(a) - off(b));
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
  const world = arg('--world', null);
  if (world !== null) {
    const [system, planet] = world.split(':').map(Number);
    if (where !== 'star') to = { system, planet, kind: await sky.kind(system, planet) };
    else to = { system, planet: -1 };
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
      const stops = async (list) => {
        for (const f of list) {
          if ((await sky.hour()) > f) continue;
          await wait(f);
          await stop(`${Math.round(f * 60)} MIN OF THE HOUR`);
        }
      };
      // (`--film-from` earlier than minute 57: the stops after it are in the film.)
      const all = [0.7, 0.78, 0.84, 0.9, 0.95];
      await stops(all.filter((f) => f <= from));
      await wait(from);
      await reel('turn', async () => {
        await stops(all.filter((f) => f > from));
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
      // Down by day: the world's own turning brings it.
      for (let n = 0; n < 40 && ((await sky.day()) ?? 1) < 0.55; n += 1) await sleep(300);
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
        await worstPair(sky, arg('--out', 'Temp/look-at-it/out/J3.mp4').replace(/\.mp4$/, '-worst-jump.jpg'));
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
          await sleep(Number(arg('--dusk', '12')) * 1000);
          await stop(`${word}: LATER`, { day: await sky.day() });
        });
      }
    },
  },
  /** THE WEB through the hour: whole, and rolled in, at each moment; then the crunch and the turn as they run (`--turn`). */
  J4: {
    at: 0.88,
    async go(sky, { stop, reel }) {
      if (process.argv.includes('--turn'))
        await reel('turn', async () => {
          for (const f of [0.92, 0.95, 0.98, 0.995]) {
            while ((await sky.hour()) < f) await sleep(200);
            await stop(`${(f * 60).toFixed(1)} MIN OF THE HOUR`);
          }
          await sleep(0.007 * sky.length);
          for (const f of [0.004, 0.02, 0.05, 0.08]) {
            while ((await sky.hour()) < f || (await sky.hour()) > 0.9) await sleep(200);
            await stop(`${(f * 60).toFixed(1)} MIN INTO THE NEXT`);
          }
        });
      else
        for (const f of arg('--hours', '0.005,0.03,0.07,0.12,0.2,0.27,0.35,0.5,0.65,0.8,0.86,0.93,0.97,0.995').split(',').map(Number)) {
          await sky.setHour(f);
          await sleep(2500);
          await stop(`${(f * 60).toFixed(1)} MIN: THE WHOLE`, { flicker: await flicker(sky, 1500) });
          await sky.page.mouse.move(700, 420);
          await sky.roll(10, 60);
          await sleep(1200);
          await stop(`${(f * 60).toFixed(1)} MIN: ROLLED IN`, { flicker: await flicker(sky, 1500) });
          await sky.roll(-14, 60);
          await sky.page.mouse.move(WIDE / 2, TALL / 2);
          await sleep(1000);
        }
    },
  },
  /** IN AND OUT without stopping: the web, a galaxy, its star, a world, the ground, and all the way back, by the wheel. */
  J5: {
    at: 0.45,
    async go(sky, { stop, reel, options }) {
      let list = await sky.galaxies({ stage: options.stage ?? 'burning' });
      if (list.length === 0) list = await sky.galaxies({});
      list.sort((a, b) => (a.kind === 'dwarf') - (b.kind === 'dwarf'));
      sky.galaxy = list[0];
      let told = {};
      await reel('in', async () => {
        told = await leaps(sky, async () => {
          await sky.into(list[0].i, 70);
          for (let n = 0; n < 60 && (await sky.see()).scale !== 'SYSTEM'; n += 1) await sky.roll(1, 90);
        });
      });
      await stop('IN AT A STAR', { leaps: told });
      await reel('world', async () => {
        told = await leaps(sky, async () => {
          await arrive(sky, 'ground', { kind: options.kind });
        });
      });
      await stop('DOWN ON A WORLD', { leaps: told });
      await reel('out', async () => {
        told = await leaps(sky, async () => {
          for (let n = 0; n < 220 && (await sky.see()).rung !== 'cosmos'; n += 1) await sky.roll(-1, 70);
          await sky.roll(-20, 70);
          await sleep(1000);
        });
      });
      await stop('BACK OUT ON THE WEB', { leaps: told });
    },
  },
  /** ODD GALAXIES: `--odd unlit|taken|spent|meeting`. */
  J6: {
    at: 0.45,
    async go(sky, { stop, reel }) {
      const odd = arg('--odd', 'unlit');
      const hour = await sky.hour();
      let dot = -1;
      // (`--dot`: that very galaxy.)
      if (arg('--dot', null) !== null) sky.galaxy = { i: (dot = Number(arg('--dot'))) };
      else if (odd === 'meeting') {
        const live = (await sky.meetings()).filter((m) => m.start < hour - 0.005 && m.start + m.len > hour + 0.05);
        const seen = new Map((await sky.galaxies({})).map((g) => [g.i, g]));
        console.log(`  ${live.length} meetings under way`);
        const m = live.find((each) => seen.has(each.i) || seen.has(each.j)) ?? live[0];
        if (m === undefined) throw new Error('no meeting under way at this hour');
        dot = m.i;
        sky.galaxy = m;
      } else {
        const list = await sky.galaxies(odd === 'taken' ? { takenBy: hour + 0.05 } : { stage: odd });
        list.sort((a, b) => (odd === 'taken' ? b.swallow - a.swallow : (a.kind === 'dwarf') - (b.kind === 'dwarf')));
        const best = odd === 'taken' ? (list.filter((g) => g.swallow > hour + 0.015).pop() ?? list[0]) : list[0];
        if (best === undefined) throw new Error(`no galaxy ${odd} in reach at this hour`);
        dot = best.i;
        sky.galaxy = best;
      }
      await reel(odd, async () => {
        await sky.into(dot);
        await stop(`${odd.toUpperCase()}: FROM ITS FAR END`);
        await sky.roll(16, 90);
        await sleep(1500);
        await stop(`${odd.toUpperCase()}: NEARER`);
        await arrive(sky, 'star');
        await stop(`${odd.toUpperCase()}: AT A STAR`);
        await arrive(sky, 'world');
        await stop(`${odd.toUpperCase()}: AT A WORLD`);
        if (odd === 'taken') {
          await sleep(20000);
          await stop('TAKEN: 2 MINUTES OF THE HOUR LATER');
        }
        await sky.act('toheart');
        await sleep(9000);
        await stop(`${odd.toUpperCase()}: TO THE HEART`);
      });
    },
  },
  /** SANDBOX: pause, every speed, time backwards, the edit card on a sun and on a world. */
  J7: {
    at: 0.45,
    async go(sky, { stop, options }) {
      await arrive(sky, options.where ?? 'world', { stage: options.stage, kind: options.kind });
      await sky.sandbox();
      await sleep(1500);
      const strip = () => sky.page.evaluate(() => ['speed', 'running', 'behind'].map((k) => document.querySelector(`[data-sandbox-${k}]`)?.textContent ?? '').join(' | '));
      const part = arg('--part', 'speeds');
      if (part === 'speeds')
        for (const [pace, word] of [[1, 'REAL TIME'], [60, '1 MINUTE/S'], [3600, '1 HOUR/S'], [86400, '1 DAY/S'], [31557600, '1 YEAR/S'], [31557600e6, '1 MYR/S'], [5.3e15 * 100, 'LIVE x100']]) {
          await sky.pace(pace);
          await sleep(1500);
          const going = await flicker(sky, 1500);
          await sky.press('pause');
          await sleep(1200);
          await stop(`${word}, THEN PAUSED`, { strip: await strip(), going, paused: await flicker(sky, 1500) });
          await sky.press('pause');
        }
      else if (part === 'back') {
        await sky.act('zoom-out');
        await stop('FORWARDS', { strip: await strip() });
        await sky.pace(5.3e15 * 100);
        await sleep(3000);
        await stop('LIVE x100 FOR 3 S', { strip: await strip() });
        const box = await sky.page.locator('[data-sandbox-cycle]').boundingBox();
        for (const f of [0.2, 0.6, 0.9, 0.05]) {
          await sky.page.mouse.click(box.x + box.width * f, box.y + box.height / 2);
          await sky.page.mouse.move(700, 300);
          await sleep(2500);
          await stop(`THE STRIP PRESSED AT ${f}`, { strip: await strip() });
        }
        await sky.press('now');
        await sleep(3500);
        await stop('[ NOW ]', { strip: await strip() });
      } else {
        // The card: MASS, SIZE and TYPE changed on what is in the middle.
        // (The strip moves the middle of the view up a little: clicked on the way there until the card opens.)
        for (let y = TALL / 2; y > TALL / 2 - 90 && (await sky.words()).card === null; y -= sky.cell * 2) {
          await sky.page.mouse.click(WIDE / 2, y);
          await sleep(350);
        }
        await sleep(1500);
        await stop('THE CARD', { strip: await strip() });
        // The card's own [ + ] by MASS, pressed once, then nine times more: the least a hand can do.
        const plus = sky.page.locator('[data-omega-inspect] button', { hasText: '+' }).first();
        if ((await plus.count()) > 0) {
          await plus.click();
          await sleep(3000);
          await stop('MASS [ + ] ONCE');
          for (let n = 0; n < 9; n += 1) await plus.click();
          await sleep(3000);
          await stop('MASS [ + ] TEN TIMES');
        }
        const id = `s${sky.world.system}${sky.world.planet < 0 ? '' : `p${sky.world.planet}`}`;
        for (const [row, value] of sky.world.planet < 0 ? [['mass', 8], ['type', 'hole']] : [['mass', 60], ['radius', 6], ['type', 'gas'], ['type', 'hole']]) {
          await sky.act(`edit|${id}|${row}|${JSON.stringify(value)}`);
          await sleep(3000);
          await stop(`${row} = ${value}`);
        }
        await sky.act('edit-reset');
        await sleep(3000);
        await stop('RESET');
      }
    },
  },
  /** THE SWITCHES: one view, the setting given (`--colours`, `--detail`, `--cell`, `--still`). */
  J8: {
    at: 0.45,
    async go(sky, { stop, options }) {
      await stop('THE WEB');
      await arrive(sky, 'galaxy', { stage: options.stage });
      await sky.roll(12, 80);
      await sleep(1500);
      await stop('THE GALAXY', { flicker: await flicker(sky, 1500) });
      await arrive(sky, 'world', { kind: options.kind });
      await stop('A WORLD', { flicker: await flicker(sky, 1500), speed: await speed(sky, 1500) });
      await sky.down(1.02);
      await stop('ITS GROUND', { speed: await speed(sky, 1500) });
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
  const options = { stage: arg('--stage'), kind: arg('--kind'), galaxy: arg('--galaxy'), where: arg('--where') };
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
