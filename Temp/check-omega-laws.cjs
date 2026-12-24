/**
 * THE LAWS (Luke's OMEGA, 2026-12-22): every fault LOOK AT IT found lived in a state between two lanes' tests, so this stands in all of
 * them. A cell is a DISTANCE (the web, deep in it, a galaxy's far end, the gulf between its suns, a star, a world, its air, its ground), a MOMENT of
 * the hour and the STAGE of the galaxy you are in. In each, what a person would notice, as a number:
 *   near    TOO NEAR: at a star or nearer, the longest far galaxy, in cells (and how many are over four)
 *   many    ... and how many are longer than one cell, all round you
 *   before  BEFORE ITS TIME: cells of suns in a galaxy with none lit; far galaxies when the map has none lit; suns and worlds after every galaxy is gone
 *   moment  ONE MOMENT: how many of the corner's words, the sky's hour and the galaxy's stage and age disagree
 *   still   STILL MEANS STILL: SANDBOX paused, hands off: the share of the cells that differ four seconds later
 *   steady  STEADY: ground dragged slowly: the share of its cells that change though the same ground is under them
 *   jump    NO JUMP: in and out by the wheel, how much farther a thing goes in one picture than in those beside it, in cells
 *   end     THE END: stayed on in a galaxy, untouched: what its engine still draws from 0.85, and whether the end is seen whole
 *   replay  REPLAY: time dragged back never shows the cycle before, and says which moment its bars are of
 *   marked  ... and its F bar says which moment it is of
 *   cut     NO CUT: down to a world's ground and up, how much of the picture changes at once
 *   dark    NEVER DARKER: cells under half the page's light that no hole and no body is in
 *
 *   node Temp/check-omega-laws.cjs                         everything, in four browsers (ten minutes on four processors; a quarter of it, under three)
 *   ... --shard 1/4                                        a quarter of it (GitHub's computers: scripts/fleet.cjs)
 *   ... --only moment | --only 0.88 | --only taken/ground  the cells whose name has it (several: a comma between); a lane's own: --lane inside-at-the-end
 *   ... --list   --table (writes docs/lanes/laws-check/TABLE.md)   --plants (each law broken on purpose, and seen red)   --jobs 2   --pictures <folder>
 *
 * Many are red today, each held by a lane that is mending it: `Temp/omega-laws/known.cjs`, with the lane's name. This fails on a cell that is red
 * and not in that list, and on one that is green and still in it: a lane that mends a cell takes its line out in the same push.
 * @serial (it fills four processors for about ten minutes)
 * It drives the real page (a mock dev server of its own, or LOOK_BASE) on LOOK AT IT's tools; no clock but its own, so no machine is too slow.
 */
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { browserHere, open, serve, sleep } = require('./omega-laws/page.cjs');
const { more, install, lost: uncaught } = require('./omega-laws/thread.cjs');
const KNOWN = require('./omega-laws/known.cjs');

const ROOT = path.join(__dirname, '..');
const arg = (name) => (process.argv.includes(name) ? (process.argv[process.argv.indexOf(name) + 1] ?? '') : undefined);
const EPOCH = Date.UTC(2026, 11, 5);
const MINUTES = 10;
const LENGTH = MINUTES * 60_000;
/** The universe it stands in: any would do, the same one makes the numbers comparable. */
const CYCLE = 2552;
/** The default theme's page: brown, so that what is darker than it shows (SIGNAL's is all but black). */
const PAGE = 0xff041430;

/** The laws' limits. Each is where a person stops noticing, or the lane's own limit where a lane has set one. */
const LAWS = {
  near: { word: 'TOO NEAR', what: "the longest far galaxy at a star or nearer, in cells (a cell is 4 of Luke's pixels); beside it, how many are over four", unit: 'cells', most: 6, why: 'the coordinator, 2026-12-22 (8 before)' },
  many: { word: 'TOO MANY', what: 'at a star or nearer, the far galaxies longer than one cell in the whole sky, all round you (one more is let by while a galaxy meets yours)', unit: 'galaxies', most: 4, why: 'the coordinator, 2026-12-22' },
  before: { word: 'BEFORE ITS TIME', what: "cells of lit suns in a galaxy with none lit yet; far galaxies in a sky when the map has none lit; suns, worlds and galaxies there when every galaxy is gone", unit: 'cells or things', most: 0, why: 'none is none' },
  moment: { word: 'ONE MOMENT', what: "how many things disagree: the corner's cycle, act and age, the hour the sky is handed, the galaxy's stage and age, and whether the map still has it", unit: 'disagreements', most: 0, why: 'one screen, one moment' },
  still: { word: 'STILL MEANS STILL', what: "SANDBOX at 1 HOUR/S, PAUSED, hands off, TWINKLE, DUST, MOMENTS and DRIFT at 0: the share of the cells that differ four seconds later", unit: '% of the cells', most: 0.5, why: 'half a cell in a hundred: a far sun going out' },
  steady: { word: 'STEADY', what: "the ground dragged slowly: the share of its cells that change colour though the same ground is under them (TERRAIN READABLE's meter)", unit: '% of the ground', most: 5, why: "the meter's own zero is 1.3" },
  jump: { word: 'NO JUMP', what: "rolling in and out by the wheel: how much farther a thing goes in one picture than in any of the seven before and after", unit: 'cells', most: 15, why: 'the start of a turn away from a world is up to 12 (it has no easing in); what LOOK AT IT saw is 20 and more' },
  end: { word: 'THE END', what: "stayed on in a galaxy from 0.80 of the hour and touching nothing: from 0.85, the most cells its own engine draws; at 0.93, the web camera's zoom, less 1; at 0.002 of the next cycle, 1 unless you are inside its first galaxy (OPENING FROM INSIDE, Luke's yes, 2026-12-23)", unit: 'over', most: 0, why: 'the end is seen whole, from outside; the opening from inside' },
  cut: { word: 'NO CUT', what: 'down to a world\'s ground by the wheel and up again: how much more of the picture changes at once than in any of the seven pictures before and after', unit: '% of the cells', most: 40, why: "the boiling ground (STEADY's) reaches 31 today; the cut LOOK AT IT saw was 45" },
  marked: { word: 'THE BARS OF THEN', what: "the same drag back: moments whose F bar isn't marked as belonging to that moment", unit: 'moments', most: 0, why: 'a bar says which moment it is of' },
  replay: { word: 'REPLAY', what: "SANDBOX's strip dragged back from 0.30 of the hour past its own left end: moments that show the cycle before", unit: 'moments', most: 0, why: 'time run back never leaves this universe' },
  dark: { word: 'NEVER DARKER', what: "cells under half the light of the default theme's page, in no hole and no body (not asked down on a world, whose night is dark by right, nor from 0.978 of the hour, when all is one horizon)", unit: 'cells', most: 5, why: "what the never-darker mend leaves: a stray cell" },
};
const MOMENTS = [['0.002', 0.002], ['0.05', 0.05], ['0.15', 0.15], ['0.3', 0.3], ['0.45', 0.45], ['0.72', 0.72], ['0.88', 0.88], ['0.99', 0.99], ['next', 1.0205]];
const STAGES = ['unlit', 'young', 'burning', 'fading', 'taken'];
const INSIDE = ['end', 'gulf', 'star', 'world', 'air', 'ground'];
/** Which kind of galaxy a trip goes into: those with a hole at their heart, and dwarfs, with nothing in front of their sky (where the far galaxies were seen big). */
const KIND = { unlit: 'spiral', young: 'spiral', burning: 'dwarf', fading: 'giant', taken: 'spiral' };
/** Suns are lit from 0.25 of the hour and every galaxy is gone by 0.85: a stage that no galaxy is at then has no cells. (Since ONE LIFE none of
 * cycle 2552's 18,000 is young at 0.72.) */
const some = (f, stage) => (f < 0.25 ? stage === 'unlit' : f > 0.85 ? stage === 'taken' : !(f < 0.4 && stage === 'taken') && !(f > 0.7 && stage === 'young'));
/** A trip: one stay in one place of the universe, and the cells it answers. */
const TRIPS = MOMENTS.flatMap(([name, f]) => [{ moment: name, f, stage: null, cells: ['web', 'deep'] }, ...STAGES.filter((stage) => some(f, stage)).flatMap((stage) => [{ moment: name, f, stage, cells: INSIDE }, { moment: name, f, stage, cells: ['in', 'out'], road: true }])]).concat([
  { moment: 'stay', f: 0.8, stage: 'taken', cells: ['0.85', '0.93', 'next'], stay: true },
  { moment: 'replay', f: 0.3, stage: null, cells: ['back'], replay: true },
]);
/** The galaxies a journey is made in, one after another, and the worst told: which star the wheel picks is chance, and so is what lies on the way. */
const ROADS = [['spiral', 0], ['giant', 0], ['spiral', 1], ['giant', 1]];
/** The laws a cell is asked. */
const lawsOf = (trip, place) => {
  if (trip.stay === true) return ['end'];
  if (trip.replay === true) return ['replay', 'marked'];
  if (place === 'in' || place === 'out') return trip.stage === 'taken' && place === 'in' ? [] : trip.stage === 'taken' ? ['jump'] : ['jump', 'cut'];
  // (From 0.978 of the hour all is one horizon: black by right.)
  const dark = trip.f > 0.978 && trip.f < 1 ? [] : ['dark'];
  if (trip.stage === null) return [...(trip.f > 0.85 && trip.f < 1 ? ['before'] : []), 'moment', 'still', ...dark];
  return [...(['star', 'world', 'air', 'ground'].includes(place) ? ['near', 'many'] : []), 'before', 'moment', 'still', ...(place === 'air' || place === 'ground' ? ['steady'] : dark)]; // (Down on a world everything on the screen is that world's own land and air, dark at night by right.)
};
const nameOf = (trip, place, law) => `${trip.moment}/${trip.stage ?? 'web'}/${place}/${law}`;
const CELLS = TRIPS.flatMap((trip, t) => trip.cells.flatMap((place) => lawsOf(trip, place).map((law) => ({ trip: t, place, law, name: nameOf(trip, place, law) }))));

/** `known.cjs`: a line holds every cell its pattern fits (each part a word, several with | between, or * for any). */
const fits = (pattern, name) => {
  const [p, n] = [pattern.split('/'), name.split('/')];
  return p.length === 4 && p.every((part, k) => part === '*' || part.split('|').includes(n[k]));
};
const knownOf = (name) => KNOWN.find((line) => fits(line.cell, name) && !(line.but ?? []).some((b) => fits(b, name)));

/* ------------------------------------------------------------------ the acts, as the page names them */

const ACTS = [...fs.readFileSync(path.join(ROOT, 'app/lib/backdrops/cyclical/cosmology.ts'), 'utf8').matchAll(/\{ id: '[\w-]+', from: ([\d.]+), name: '([^']+)'/g)].map((m) => ({ from: Number(m[1]), name: m[2] }));
const actAt = (f) => ACTS.reduce((at, act) => (f >= act.from ? act : at), ACTS[0]).name;
const WORD = { unlit: 'UNLIT', young: 'YOUNG', burning: 'BURNING', fading: 'FADING', spent: 'RED GLOW', swallowed: 'SWALLOWED' };
const yearsOf = (text) => {
  const m = /([\d,.]+) (?:(THOUSAND|MILLION|BILLION|TRILLION) )?(YEARS?|DAYS?|HOURS?|MINUTES?|SECONDS?)/.exec(text ?? '');
  if (m === null) return null;
  const each = { YEAR: 1, DAY: 1 / 365.25, HOUR: 1 / 8766, MINUTE: 1 / 525_960, SECOND: 1 / 31_557_600 }[m[3].replace(/S$/, '')];
  return Number(m[1].replace(/,/g, '')) * ({ THOUSAND: 1e3, MILLION: 1e6, BILLION: 1e9, TRILLION: 1e12 }[m[2]] ?? 1) * each;
};
/** ONE MOMENT: the corner's words beside the moment it is, the hour the sky was handed, and what the map says of this galaxy. */
function disagreements({ n, f, words, is, truth }) {
  const out = [];
  const say = (what) => out.push(what);
  const act = actAt(f);
  if (!words.title?.includes(`CYCLE ${n} `)) say(`the corner says ${words.title}, it is cycle ${n}`);
  else if (!words.title.includes(act)) say(`the corner says ${words.title}, the act is ${act}`);
  if (is.n !== n) say(`the web behind it is cycle ${is.n}'s`);
  if (is.scale === 'COSMOS') return out;
  if (is.skyHour === 'past the end' || is.skyHour === null) say(`the sky is handed an hour ${is.skyHour ?? 'it was never told'}`);
  else if (Math.abs(is.skyHour - f) > 0.005) say(`the sky is at ${is.skyHour.toFixed(3)} of the hour, it is ${f.toFixed(3)}`);
  if (truth === 'swallowed') say('you are inside a galaxy the map says is gone');
  else if (is.stage !== truth) say(`this galaxy is ${WORD[truth]}, it is shown ${WORD[is.stage]}`);
  if (words.galaxy === null) say('the corner says nothing of this galaxy');
  // (One not lit yet says when it does.)
  const unlit = truth === 'unlit' && /^NO GALAXY HERE YET · ONE LIGHTS AT [\d:]+$/.test(words.galaxy ?? '');
  if (words.galaxy !== null && !unlit && !words.galaxy.includes(WORD[truth])) say(`the corner says ${words.galaxy}, the map ${WORD[truth]}`);
  if (Math.abs((is.laidAge ?? 0) - (is.drawnAge ?? 0)) > 0.03) say(`its suns are drawn at age ${is.drawnAge}, it is ${is.laidAge}`);
  const own = yearsOf(words.galaxy);
  const all = yearsOf(/AGE ([^·]*)/.exec(words.clock ?? '')?.[1]);
  if (own !== null && all === null) say(`the galaxy counts ${words.galaxy.split('· ').pop()}, the universe has no years to count`);
  else if (own !== null && own > all) say(`the galaxy (${words.galaxy.split('· ').pop()}) is older than the universe (${words.clock.split(' · ')[1]})`);
  return out;
}

/* ------------------------------------------------------------------ one trip */

async function begin(plant) {
  let planted = false;
  const sky = await open({ at: 0.45, cycle: CYCLE, minutes: MINUTES, more: (source) => {
    const out = plant === undefined ? source : plant(source);
    planted ||= out !== source;
    return more(out);
  } });
  await sky.ask(() => void (globalThis.__laws = { held: false }));
  for (let n = 0; n < 50 && !(await sky.ask(() => globalThis.__laws.fn !== undefined && globalThis.__laws.palette !== undefined)); n += 1) await sleep(100);
  await sky.ask(() => void (globalThis.__held = Date.now()));
  const lost = await sky.ask(install, { epoch: EPOCH, length: LENGTH });
  if (lost.length > 0) throw new Error(`the sky's code has moved: thread.cjs finds no ${lost.join(', ')}`);
  /** Each blind law, and what it no longer finds. Its cells say so and the others go on; without the hands there is nothing to go on with. */
  sky.blind = new Map();
  for (const { what, laws } of uncaught()) {
    if (laws.includes('*')) throw new Error(`the sky's code has moved: thread.cjs finds no ${what}`);
    for (const law of laws) sky.blind.set(law, [...(sky.blind.get(law) ?? []), what]);
  }
  if (plant !== undefined && !planted) throw new Error('the plant found no place in the code');
  sky.L = new Proxy({}, { get: (_, name) => (...a) => sky.ask(([k, b]) => globalThis.__laws[k](...b), [name, a]) });
  return sky;
}

/** The corner's words once the page has caught up with the thread's own moment. */
async function wordsAt(sky, n, f) {
  await sky.page.evaluate((t) => void (globalThis.__held = t), EPOCH + (n + f) * LENGTH);
  const [scale, stage, years] = await sky.ask(() => [globalThis.__laws.scale(), globalThis.__look.state.phase?.place.stage ?? null, globalThis.__look.state.phase?.place.years ?? 0]);
  let words = null;
  // (The corner is written again once a second: asked until it says this cycle and this scale, or for three.)
  for (let k = 0; k < 20; k += 1) {
    await sleep(150);
    words = await sky.words();
    const own = yearsOf(words.galaxy);
    if (own !== null && Math.abs(own - years) > 0.03 * Math.max(years, 1e8)) continue;
    if (words.title?.includes(`CYCLE ${n} `) && words.title.includes(`· ${actAt(f)}`) && words.title.endsWith(scale) && (stage === null ? words.galaxy === null : words.galaxy?.includes(WORD[stage]))) break;
  }
  return words;
}

/**
 * One stay, always whole, whatever cells were asked for: what a picture shows goes a little by how you came there, so a cell alone must
 * be come to by the same road as in the full run.
 */
async function trip(sky, one, tellAll) {
  // (A blind law's number is no number.)
  const say = (told) => tellAll(told.name !== undefined && sky.blind.has(told.name.split('/')[3]) ? { name: told.name, blind: `finds no ${sky.blind.get(told.name.split('/')[3]).join(', ')}` } : told);
  const { L } = sky;
  const n = CYCLE + Math.floor(one.f);
  const f = +(one.f % 1).toFixed(6);
  const wants = (place, law) => lawsOf(one, place).includes(law);
  /** The moment of the cell, a little before it reached, so what follows the clock has followed. */
  const now = async (steps = 90) => {
    // (Never from before the cycle's own start.)
    await L.clock(n, Math.max(0, f - (steps * 1000) / 60 / LENGTH));
    await L.step(steps);
    await L.clock(n, f);
  };
  const measure = async (place, galaxy) => {
    const tell = (law, value, note) => wants(place, law) && say({ name: nameOf(one, place, law), value, note });
    /** One law asked by itself: if its eye breaks, it says so, and the next is asked. */
    const ask = async (law, act) => {
      if (!wants(place, law) || sky.blind.has(law)) return tell(law);
      try {
        await act();
      } catch (error) {
        say({ name: nameOf(one, place, law), blind: error.message.split('\n')[0].replace(/^\S*evaluate: /, '') });
        await L.tidy();
      }
      return L.clock(n, f);
    };
    await L.run(3);
    await L.clock(n, f);
    const seen = await L.look(undefined, wants(place, 'near') ? 'near' : wants(place, 'before'));
    const is = await L.moment();
    const inside = is.scale !== 'COSMOS';
    // (Only a galaxy that is gone may put you out: thrown out of a living one, every law here would hold for want of anything to ask.)
    if (!inside && one.stage !== null && one.stage !== 'taken') throw new Error(`put out on the web from a living galaxy, at its ${place}`);
    await ask('moment', async () => {
      const words = await wordsAt(sky, n, f);
      const list = disagreements({ n, f, words, is, truth: galaxy?.truth });
      tell('moment', list.length, list.join('; '));
    });
    const pictures = arg('--pictures');
    if (pictures !== undefined) {
      await sleep(120);
      fs.mkdirSync(pictures, { recursive: true });
      await sky.page.screenshot({ path: path.join(pictures, `${one.moment}-${one.stage ?? 'web'}-${place}.jpg`), type: 'jpeg', quality: 80 });
    }
    const unheard = (law) => say({ name: nameOf(one, place, law), blind: seen.deaf });
    for (const law of ['near', 'many']) await ask(law, () => {
      if (seen.deaf !== null) return unheard(law);
      if (law === 'near') tell('near', inside ? +seen.farMost.toFixed(1) : 0, `${seen.farOver4} over four`);
      else tell('many', inside ? Math.max(0, seen.sphere - (seen.meeting ? 1 : 0)) : 0, seen.meeting ? 'and one that meets yours' : '');
    });
    await ask('before', async () => {
      if (seen.deaf !== null) return unheard('before');
      const map = await L.map();
      const bad = [];
      let count = 0;
      const add = (many, what) => many > 0 && ((count += many), bad.push(`${many} ${what}`));
      if (inside && galaxy.truth === 'unlit') {
        const lit = await L.lit(12);
        add(lit.most, 'cells of lit suns in a galaxy with none');
        await L.clock(n, f);
      }
      if (inside && galaxy.map === 0) add(Math.max(seen.far, seen.sphere), 'far galaxies, and the map has none lit');
      if (f > 0.85) add(map.left, 'galaxies still on the map');
      if (inside && galaxy.map === 0 && galaxy.truth === 'swallowed') {
        add(seen.suns + seen.worlds, 'suns and worlds of a universe that is over');
        add(seen.body, 'cells of a galaxy that is gone');
      }
      tell('before', count, bad.join(', '));
    });
    await ask('steady', async () => {
      const { percent, cells } = inside ? await L.steady() : { percent: 0, cells: 1e9 };
      // (A world of an unlit galaxy isn't drawn: nothing there can boil. Any other must have ground to ask.)
      if (cells < 1000 && galaxy.truth !== 'unlit') throw new Error(`${nameOf(one, place, 'steady')}: only ${cells} cells of ground to ask`);
      tell('steady', cells < 1000 ? 0 : percent, !inside ? 'you are out on the web' : cells < 1000 ? 'no ground is drawn: no sun is lit yet' : '');
    });
    await ask('still', async () => {
      const { percent, came } = await L.still(3600, 240, LAWS.still.most);
      tell('still', percent, came);
    });
    await ask('dark', async () => {
      const { cells, share } = await L.dark(PAGE);
      tell('dark', cells, `${share}%`);
    });
  };

  await L.home();
  if (one.replay === true) return replay(sky, one, say);
  if (one.stage === null) {
    await now(30);
    await measure('web');
    {
      await sky.ask(() => {
        for (let k = 0; k < 10; k += 1) {
          globalThis.__laws.act('wheel-in');
          globalThis.__laws.step(4);
        }
      });
      await now(60);
      await measure('deep');
    }
    return;
  }

  // The galaxy: at this stage at this moment; gone in to while it is there.
  const taken = one.stage === 'taken';
  const over = f > 0.85 || one.f > 1;
  const enter = taken ? { n: CYCLE, f: over ? 0.72 : f - 0.12 } : { n, f };
  const stage = { taken: 'swallowed' }[one.stage] ?? one.stage;
  const at = taken && over ? { n: CYCLE, f: 0.86 } : { n, f };
  const back = async (galaxy) => {
    await L.clock(enter.n, enter.f);
    await L.step(20);
    if ((await L.scale()) !== 'COSMOS') return null;
    await L.home();
    await L.clock(enter.n, enter.f);
    await L.step(3);
    const off = await L.centre(galaxy.i);
    if (off > 60) throw new Error(`galaxy ${galaxy.i} is ${off.toFixed(0)} cells from the middle`);
    const told = await L.into(galaxy.i);
    if (told.rung !== 'galaxy') throw new Error(`never got into galaxy ${galaxy.i}`);
    return told;
  };
  /** A galaxy to go into, and one of its worlds that has ground, of a kind with air where there is one. */
  const pick = async (kind, nth) => {
    const galaxy = await L.find({ ...at, stage, kind, nth, alive: enter.f, until: taken ? 0 : f + 0.06 });
    if (galaxy === null) throw new Error('no such galaxy in reach');
    galaxy.truth = stage;
    return galaxy;
  };
  const land = async () => {
    const world = await L.world(['temperate', 'ice', 'desert', 'volcanic', 'airless']);
    if (world === null) throw new Error('no world with ground');
    return world;
  };

  if (one.stay === true) {
    // (Alive at 0.80, taken by 0.85 as every one is; at one of its worlds, as Luke stood.)
    const galaxy = await L.find({ n: CYCLE, f: 0.8, stage: 'fading', kind: 'spiral', alive: 0.8, until: 0.82 });
    if (galaxy === null) throw new Error('no such galaxy in reach');
    [enter.n, enter.f] = [CYCLE, 0.79];
    await back(galaxy);
    const world = await land();
    await L.fly(world.system, world.planet);
    await L.clock(CYCLE, 0.8);
    const gone = await L.stay(CYCLE, 0.93, CYCLE + 0.85);
    say({ name: nameOf(one, '0.85', 'end'), value: gone.cells, note: `in ${gone.drew} of ${gone.pictures} pictures you are still inside` });
    say({ name: nameOf(one, '0.93', 'end'), value: +(gone.zoom - 1).toFixed(3), note: gone.rung === 'galaxy' ? 'and you are still inside' : '' });
    const next = await L.stay(CYCLE + 1, 0.002, CYCLE + 1);
    say({ name: nameOf(one, 'next', 'end'), value: next.rung === 'galaxy' && next.n === CYCLE + 1 ? 0 : 1, note: `${next.rung === 'galaxy' ? 'you are inside, ' : 'you are on the map, '}the web is cycle ${next.n}'s, it is ${CYCLE + 1}` });
    return;
  }

  if (one.road === true) {
    const worst = { in: { cells: -1 }, out: { cells: -1 } };
    const cut = { in: { cells: -1 }, out: { cells: -1 } };
    const hear = (place, told, galaxy) => {
      for (const [part, what] of [['in', ''], ['hand', 'at the hand-over, ']]) if (told[part].cells > worst[place].cells) worst[place] = { cells: told[part].cells, note: told[part].at === null ? '' : `${what}${told[part].at}, the view ${told[part].zoomed} times (a ${galaxy.kind}, dot ${galaxy.i})` };
    };
    const hearCut = (place, told, galaxy) => {
      if (told.cut.cells > cut[place].cells) cut[place] = { cells: told.cut.cells, note: told.cut.at === null ? '' : `${told.cut.at} (a ${galaxy.kind}, dot ${galaxy.i})` };
    };
    for (const [kind, nth] of taken ? ROADS.slice(0, 1) : ROADS) {
      await L.home();
      const galaxy = await pick(kind, nth);
      const into = await back(galaxy);
      if (!taken) {
        hear('in', into, galaxy);
        hear('in', await L.rollIn(), galaxy);
      }
      const world = await land();
      await L.fly(world.system, world.planet);
      if (taken) await now(240);
      if ((await L.scale()) === 'COSMOS') {
        if (!taken) throw new Error('put out on the web from a living galaxy, at its world');
        // Already out by itself: nothing left to roll out of.
        if (worst.out.cells < 0) worst.out = { cells: 0, note: 'you are out on the web by then' };
        continue;
      }
      if (!taken) {
        const down = await L.rollDown(1.012);
        if (!(down.away < 1.06)) throw new Error(`${down.away} radii off, not down on its ground`);
        hear('in', down, galaxy);
        hearCut('in', down, galaxy);
      }
      const out = await L.rollOut();
      if (out.rung !== 'cosmos') throw new Error('the wheel never led out');
      hear('out', out, galaxy);
      hearCut('out', out, galaxy);
      if (!taken && nth === 0) {
        // (And once more from the world's orbit, never having been down: another way off.)
        await back(galaxy);
        await L.fly(world.system, world.planet);
        const off = await L.rollOut();
        if (off.rung !== 'cosmos') throw new Error('the wheel never led out');
        hear('out', off, galaxy);
      }
    }
    if (!taken) say({ name: nameOf(one, 'in', 'jump'), value: worst.in.cells, note: worst.in.note });
    if (!taken) for (const place of ['in', 'out']) say({ name: nameOf(one, place, 'cut'), value: cut[place].cells, note: cut[place].note });
    say({ name: nameOf(one, 'out', 'jump'), value: worst.out.cells, note: worst.out.note });
    return;
  }

  const galaxy = await pick(KIND[one.stage], 0);
  one.found = { dot: galaxy.i, kind: galaxy.kind, ignite: +galaxy.ignite.toFixed(3), swallow: +galaxy.swallow.toFixed(3) };
  // (How many galaxies are lit on the map at the cell's own moment.)
  galaxy.map = one.f > 1 ? 0 : (await L.census(n, f)) && (await sky.ask(() => ['young', 'burning', 'fading', 'spent'].reduce((sum, s) => sum + globalThis.__laws.count[s], 0)));
  await back(galaxy);
  const world = await land();
  const stand = {
    end: () => L.stand(1),
    gulf: () => L.stand(0.2),
    star: () => L.fly(world.system, -1),
    world: () => L.fly(world.system, world.planet),
    air: () => L.down(1.03),
    ground: () => L.down(1.012),
  };
  for (const place of INSIDE) {
    const scale = await L.scale();
    if (scale === 'COSMOS') {
      await back(galaxy);
      // (The ground is come down to from its world.)
      if (place === 'air' || place === 'ground') await stand.world();
    } else if (taken) await back(galaxy);
    const got = await stand[place]();
    // (Its ground is baked by threads of their own: a second for them to hand it in, or as long as this machine takes.)
    if (place === 'air' || place === 'ground') for (let k = 0; k < 6 || (k < 60 && galaxy.truth !== 'unlit' && (await L.scale()) !== 'COSMOS' && (await L.land()) < 5000); k += 1) {
      await sleep(150);
      await L.run(3);
    }
    if ((place === 'air' || place === 'ground') && !(got < 1.06)) throw new Error(`${got} radii off, not down in its ${place}`);
    // (Stayed in it: two seconds of the sky's own steps past the moment, for whatever takes you out.)
    await now(taken ? 240 : 90);
    await measure(place, galaxy);
  }
}

/** REPLAY: SANDBOX opened by its own key and its strip dragged back, by the hand, from 0.30 of the hour to its left end and past it. */
async function replay(sky, one, say) {
  const { L } = sky;
  const at = async () => {
    await sky.page.evaluate((t) => void (globalThis.__held = t), await sky.ask(() => globalThis.__held));
    await L.step(2, undefined, false);
    await sleep(60);
    const { n, f } = await L.moment();
    return { n, f, words: await sky.words(), marked: await sky.page.evaluate(() => {
      // (Marked how the lane likes: a word beside it, or an element of its own round the F bar.)
      const line = document.querySelector('[data-cyclical-clock]');
      return line !== null && (/F [■·]+ (THEN|REPLAY)|THEN F/.test(line.textContent) || [...line.querySelectorAll('*')].some((e) => /^\s*F\b/.test(e.textContent)));
    }) };
  };
  await L.clock(CYCLE, one.f);
  await L.step(3);
  await at();
  await sky.page.evaluate(() => document.documentElement.removeAttribute('data-site-hidden'));
  await sky.sandbox();
  const box = await sky.page.locator('[data-sandbox-cycle]').boundingBox();
  const y = box.y + box.height / 2;
  /** Where share `f` of the hour stands on the strip: its acts are all as wide as each other, whatever their length. */
  const across = (f) => {
    const k = ACTS.findLastIndex((act) => f >= act.from);
    return k < 0 ? f : (k + (f - ACTS[k].from) / ((ACTS[k + 1]?.from ?? 1) - ACTS[k].from)) / ACTS.length;
  };
  await sky.page.mouse.move(box.x + box.width * across(one.f), y);
  await sky.page.mouse.down();
  const [before, bare] = [[], []];
  const PLACES = 24;
  for (let k = 0; k <= PLACES; k += 1) {
    const share = one.f * (1 - k / (PLACES - 3));
    await sky.page.mouse.move(box.x + box.width * across(share), y);
    const is = await at();
    if (k === 8 && Math.abs(is.f - share) > 0.01) throw new Error(`the strip dragged to ${share.toFixed(3)} shows ${is.f}`);
    if (is.n !== CYCLE || !is.words.title.includes(`CYCLE ${CYCLE} `)) before.push(+share.toFixed(3));
    if (!is.marked) bare.push(+share.toFixed(3));
  }
  await sky.page.mouse.up();
  say({ name: nameOf(one, 'back', 'replay'), value: before.length, note: before.length === 0 ? '' : `at ${before.join(', ')} of the hour` });
  say({ name: nameOf(one, 'back', 'marked'), value: bare.length, note: `of ${PLACES + 1}` });
}

/* ------------------------------------------------------------------ all of them */

/** One trip in a browser of its own, so nothing seen before it can change it. `say`: a cell's number. */
async function runTrip(t, say, plant) {
  const from = Date.now();
  const one = TRIPS[t];
  const name = `${one.moment}/${one.stage ?? 'web'}${one.road === true ? ', in and out' : ''}`;
  const sky = await begin(plant);
  try {
    await trip(sky, one, say);
  } catch (error) {
    say({ failed: `${name}: ${error.message.split('\n')[0]}` });
  } finally {
    if (sky.errors.length > 0) say({ failed: `${name}: the page said ${sky.errors.join(' | ').slice(0, 300)}` });
    // (A script still on its way to the page would end this process with an error of its own.)
    await sky.context.unrouteAll({ behavior: 'ignoreErrors' }).catch(() => {});
    await sky.close();
  }
  say({ trip: name, galaxy: one.found ?? null });
  say({ done: name, s: Math.round((Date.now() - from) / 1000) });
}

const weigh = (one) => (one.stay === true ? 4 : one.stage === null ? 0 : one.road === true ? (one.stage === 'taken' ? 1 : 3) : 2);

/** The cells asked for. */
function wantedOf(only) {
  let list = CELLS;
  if (only !== undefined) list = list.filter((c) => only.split(',').some((o) => c.name.includes(o)));
  const lane = arg('--lane');
  if (lane !== undefined) list = list.filter((c) => knownOf(c.name)?.lane.includes(lane));
  if (arg('--shard') !== undefined) {
    const [part, of] = arg('--shard').split('/').map(Number);
    // (The heavy stays dealt out one by one, so that no part has them all.)
    const dealt = TRIPS.map((_, t) => t).sort((a, b) => weigh(TRIPS[b]) - weigh(TRIPS[a]) || a - b);
    list = list.filter((c) => dealt.indexOf(c.trip) % of === part - 1);
  }
  return list;
}

/** All of `list` in `jobs` browsers, each in a process of its own. Returns { cells: Map(name -> {value, note}), failed: [] }. */
async function measureAll(list, jobs, plant) {
  const trips = [...new Set(list.map((c) => c.trip))];
  // (The longest first, so the last browser is not left with one.)
  trips.sort((a, b) => weigh(TRIPS[b]) - weigh(TRIPS[a]));
  const server = await serve(process.env.LOOK_BASE);
  const cells = new Map();
  const failed = [];
  const galaxies = new Map();
  const hear = (told) => {
    if (told.failed !== undefined) failed.push(told.failed);
    else if (told.trip !== undefined) galaxies.set(told.trip, told.galaxy);
    else if (told.done !== undefined && !(process.stderr.isTTY || process.argv.includes('--progress'))) return;
    else if (told.done !== undefined) process.stderr.write(`  ${told.done} (${told.s} s)\n`);
    else if (told.blind !== undefined) {
      const key = `${LAWS[told.name.split('/')[3]].word} is blind: ${told.blind}`;
      if (wanted.has(told.name)) blind.set(key, [...(blind.get(key) ?? []), told.name]);
    } else if (wanted.has(told.name)) cells.set(told.name, told);
  };
  const wanted = new Set(list.map((c) => c.name));
  /** Cells whose law is blind there: the words said of it to their names. */
  const blind = new Map();
  try {
    await Promise.all(
      Array.from({ length: Math.min(jobs, trips.length) }, async (_, k) => {
        await sleep(k * 1500);
        while (trips.length > 0) {
          const mine = trips.shift();
          await new Promise((done) => {
            const pass = arg('--pictures') === undefined ? [] : ['--pictures', arg('--pictures')];
            const child = spawn(process.execPath, [__filename, '--worker', String(mine), ...(plant === undefined ? [] : ['--plant', String(plant)]), ...pass], { env: { ...process.env, LOOK_BASE: server.base }, stdio: ['ignore', 'pipe', 'inherit'] });
            let said = '';
            child.stdout.on('data', (d) => {
              said += d;
              const lines = said.split('\n');
              said = lines.pop();
              for (const line of lines) if (line.startsWith('{')) hear(JSON.parse(line));
            });
            child.on('close', (code) => {
              if (code !== 0) failed.push(`the browser for ${TRIPS[mine].moment}/${TRIPS[mine].stage ?? 'web'} stopped (${code})`);
              done();
            });
          });
        }
      }),
    );
  } finally {
    server.stop();
  }
  const unseen = new Set([...blind.values()].flat());
  for (const [why, names] of blind) failed.push(`${why} (${names.length} cells: ${names.slice(0, 3).join(', ')}${names.length > 3 ? ' ...' : ''})`);
  for (const c of list) if (!cells.has(c.name) && !unseen.has(c.name)) failed.push(`${c.name}: never measured`);
  return { cells, failed, galaxies, blind: unseen };
}
const red = (name, value) => value > LAWS[name.split('/')[3]].most;

module.exports = { CELLS, LAWS, TRIPS, knownOf, measureAll, red };

if (require.main === module)
  (async () => {
    if (arg('--worker') !== undefined) {
      const plant = arg('--plant') === undefined ? undefined : require('./omega-laws/plants.cjs').PLANTS[Number(arg('--plant'))].put;
      await runTrip(Number(arg('--worker')), (told) => process.stdout.write(`${JSON.stringify(told)}\n`), plant);
      process.exit(0);
    }
    if (process.argv.includes('--plants')) process.exit(await require('./omega-laws/plants.cjs').run(arg('--plants')));
    const list = wantedOf(arg('--only'));
    if (process.argv.includes('--list')) {
      for (const c of list) console.log(`${c.name}${knownOf(c.name) ? `   known red: ${knownOf(c.name).lane}` : ''}`);
      return console.log(`${list.length} cells`);
    }
    try {
      browserHere();
    } catch (error) {
      console.log(`NOT JUDGED: no browser here (${error.message.split('\n')[0]})`);
      process.exit(3);
    }
    if (list.length === 0) throw new Error('no cell has that name: --list shows them');
    const from = Date.now();
    const { cells, failed, galaxies, blind } = await measureAll(list, Number(arg('--jobs') ?? Math.max(1, Math.min(4, os.cpus().length))));
    let [bad, held] = [0, 0];
    for (const c of list) {
      const got = cells.get(c.name);
      if (got === undefined) continue;
      const known = knownOf(c.name);
      const law = LAWS[c.law];
      const is = red(c.name, got.value);
      const text = `${c.name.padEnd(28)} ${law.word}: ${got.value} ${law.unit} (at most ${law.most})${got.note ? `  ${got.note}` : ''}`;
      if (is && known === undefined) console.log(`RED    ${text}`);
      else if (!is && known !== undefined && got.value > law.most * 0.8 && ['still', 'steady', 'jump', 'cut'].includes(c.law)) {
        // (Under its limit by a hair: a machine's own rounding could put it over again. Held until it is well under.)
        held += 1;
        continue;
      } else if (!is && known !== undefined) console.log(`MENDED ${text}\n       still in known.cjs as ${known.lane}'s: take it out`);
      else if (is) {
        held += 1;
        if (process.argv.includes('--all')) console.log(`known  ${text}  [${known.lane}]`);
        continue;
      } else {
        if (process.argv.includes('--all')) console.log(`ok     ${text}`);
        continue;
      }
      bad += 1;
    }
    for (const what of failed) console.log(`FAILED ${what}`);
    if (process.argv.includes('--table')) require('./omega-laws/table.cjs').write({ list, cells, galaxies, blind, LAWS, TRIPS, knownOf, red });
    if (arg('--json') !== undefined) fs.writeFileSync(arg('--json'), JSON.stringify({ cells: [...cells.values()], failed, blind: [...blind], galaxies: [...galaxies] }, null, 1));
    console.log(`check-omega-laws: ${cells.size} cells in ${Math.round((Date.now() - from) / 1000)} s; ${cells.size - held - bad} hold, ${held} red and known, ${bad} not as the list says, ${list.length - cells.size} could not be measured`);
    process.exit(bad + failed.length === 0 ? 0 : 1);
  })().catch((error) => {
    console.error(error);
    process.exit(1);
  });
