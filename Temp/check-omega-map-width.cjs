/*
 * HOW WIDE THE MAP IS (docs/lanes/rope-to-galaxy/FEEDBACK.md, 13:31Z, 2026-12-25; app/lib/backdrops/cyclical/map-width.ts): with the web on 2 billion
 * light-years at its widest, a piece of what there is; with none 93 billion, as ever (that the page then says what `main` says: check-omega-web-width). The number is for distances that are said, and for nothing else.
 *   1. it moves nothing: three cycles at five hours are made with the web's number and with none (93e9), each in a run of its
 *      own, and every galaxy's place, zoom and life, every hover but for its light-years, every reading but the distances, and every picture
 *      (the whole map, two zooms in, and on the way into a galaxy) are the same to the last digit;
 *   2. what is said goes with it: the view, the ruler and the nearest galaxy are as many times shorter as the number is, no more and no less;
 *   3. and is right: the last zoom is about 14 million light-years wide at every hour, and the whole map a 46th of all one can see.
 * Not looked at: a picture from inside a galaxy; and the words beside the way to the light (check-omega-light-way), which are drawn
 * on the sky, zoomed in, and say a distance: those cells do change with the number.
 * Seen red: `--plants`, one fault at a time in the text as it is read, on no file.
 * Run: node Temp/check-omega-map-width.cjs [--plants]
 */
const { spawn } = require('node:child_process');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const LIB = path.join(__dirname, '..', 'app', 'lib', 'backdrops');
const SIM = path.join(LIB, 'cyclical', 'sim.ts');
const WIDE = path.join(LIB, 'cyclical', 'map-width.ts');
const NUMBER = /export const WEB_LY = ([\d.e]+);/;
const OLD = 93e9;
const PLANTS = {
  'a zoom that reads it': [': cam.z * k;', ': cam.z * k * (mapLy() / 2e9);'],
  'a place that reads it': ['  const creeping = state.rails.f >= 0', '  state.cycle.matter.qx[7] = 0.4 / (mapLy() / 2e9);\n  const creeping = state.rails.f >= 0'],
  'a life that reads it': ['newFate()), state.rails.f).stage)', 'newFate()), state.rails.f * (mapLy() / 2e9)).stage)'],
  'a distance that does not': ['here.nearest[0].distance * mapLy()', 'here.nearest[0].distance * 2e9'],
  'the old number back': [NUMBER, 'export const WEB_LY = 92e9;'],
};
const CYCLES = [350, 411, 424];
const HOURS = [0.15, 0.3, 0.5, 0.6, 0.88];
const arg = (name) => (process.argv.includes(name) ? process.argv[process.argv.indexOf(name) + 1] : undefined);

if (arg('--as') !== undefined) make(Number(arg('--as')), arg('--plant'));
else if (process.argv.includes('--plants')) plants();
else judge(arg('--plant')).then((reds) => {
  if (reds.length > 0) console.log(reds.join('\n'));
  process.exitCode = reds.length > 0 ? 1 : 0;
});

/** One run: everything there is, with the map so wide, one line of JSON. */
function make(ly, plant) {
  delete process.env.NEXT_PUBLIC_OMEGA_HOME;
  // (What is made a little at a time stops by the clock: here it counts the times it is asked, so two runs make the same.)
  let ticks = 0;
  performance.now = () => (ticks += 0.01);
  const real = fs.readFileSync;
  let text = real(SIM, 'utf8');
  let wide = real(WIDE, 'utf8');
  if (plant !== undefined && PLANTS[plant][0] === NUMBER) wide = wide.replace(...PLANTS[plant]);
  else if (plant !== undefined) {
    const [from, to] = PLANTS[plant];
    if (text.split(from).length !== 2) throw new Error(`no such text to plant, or more than one: ${from}`);
    text = text.replace(from, () => to);
  }
  fs.readFileSync = (file, ...rest) => (path.resolve(String(file)) === SIM ? text : path.resolve(String(file)) === WIDE ? wide : real(file, ...rest));
  const { loadTs } = require('./cyclical/ts-load.cjs');
  const mod = (name) => loadTs(path.join(LIB, ...`${name}.ts`.split('/')));
  const [D, S, C, F, R] = ['dive', 'sim', 'cycle', 'fate', 'readout'].map((n) => mod(`cyclical/${n}`));
  // (0: the web on, as wide as the file says.)
  if (ly === 0) mod('cyclical/map-width').widthSaid('under-on');
  const [E, P] = [mod('engine'), mod('cyclical/places')];
  const [w, h] = [240, 120];
  const values = mod('knobs').parseValues(mod('cyclical/def').CYCLICAL_DEF, { detail: 'low', cell: 4 });
  const env = { w, h, pointer: null, solids: [], random: () => 0.5, ground: 0, cell: 4, loud: 0, still: false };
  const palette = Object.fromEntries(E.DYES.map((name, n) => [name, E.pixel((n * 97 + 20) % 256, (n * 57 + 140) % 256, (n * 151 + 60) % 256)]));
  S.AUTO.on = false;
  let now = 0;
  S.CYCLICAL_CLOCK.now = () => now;
  S.CYCLICAL_CLOCK.perf = () => 0;
  const digest = (...parts) => {
    const sum = createHash('sha256');
    for (const part of parts) sum.update(ArrayBuffer.isView(part) ? new Uint8Array(part.buffer, part.byteOffset, part.byteLength) : JSON.stringify(part));
    return sum.digest('hex').slice(0, 20);
  };
  /** Light-years, as a hover or the corner says them. */
  const LY = /[\d,.]+(?: (?:MILLION|BILLION))? LY\b/g;
  const DISTANCES = ['view-ly', 'ruler-ly', 'near-galaxy-ly', 'home-ly'];
  const out = { ly: mod('cyclical/map-width').mapLy(), same: {}, far: {}, last: [], whole: [], lit: 0, empty: 0 };
  const picture = (engine, state) => {
    const px = new Uint32Array(w * h);
    engine.render(state, values, px, palette, env);
    if (new Set(px).size < 4) out.empty += 1;
    return digest(px);
  };
  const meters = (what, list) => {
    out.same[`${what}: the readings that are no distance`] = digest(list.filter((r) => !DISTANCES.includes(r.id)).map(({ id, value, most }) => [id, value, most]));
    for (const r of list) if (DISTANCES.includes(r.id)) out.far[`${what}: ${r.id}`] = r.value;
  };
  for (const n of CYCLES) {
    let state = null;
    for (const f of HOURS) {
      now = C.CYCLE_EPOCH + (n + f) * 3_600_000;
      const at = `cycle ${n}, minute ${f * 60}`;
      state ??= D.omegaEngine.init(env, values);
      for (let k = 0; k < 3; k += 1) D.omegaEngine.step(state, values, env);
      const { cosmos } = state;
      const m = cosmos.cycle.matter;
      const dots = Array.from({ length: m.n }, (_, i) => i);
      out.same[`${at}: places`] = digest(m.qx, m.qy, cosmos.rails.matterX, cosmos.rails.matterY, Array.from(cosmos.rails.matterIn), dots.map((i) => S.dotAt(cosmos, i, env)));
      const lives = dots.map((i) => F.stageOf(F.fateOf(F.fateAt(cosmos.cycle, i, F.newFate())), f));
      out.lit += lives.filter((l) => l.stage === 'burning').length;
      const hovers = dots.filter((i) => i % 41 === 0 && cosmos.rails.matterIn[i] !== 1).map((i) => S.galaxyLine(cosmos, i));
      out.same[`${at}: lives`] = digest(lives, Array.from(cosmos.cycle.ignite), hovers.map((line) => line.replace(LY, '_')));
      const said = hovers.map((line) => /NEAREST GALAXY ([\d,.]+)(?: (MILLION|BILLION))? LY/.exec(line)).filter(Boolean);
      if (said.length > 0) out.far[`${at}: the hovers' nearest`] = said.reduce((sum, [, x, unit]) => sum + Number(x.replace(/,/g, '')) * ({ MILLION: 1e6, BILLION: 1e9 }[unit] ?? 1), 0) / said.length;
      for (const z of [1, 6, S.ZOOM.most]) {
        const k = mod('cyclical/cosmology').spreadAt(cosmos.rails.f);
        // (1: the whole map, however far it has spread.)
        const cam = { x: 0.31, y: 0.17, z: z === 1 ? 1 / k : z };
        [cosmos.root.cam, cosmos.root.camTo] = [{ ...cam }, { ...cam }];
        for (let i = 0; i < 2; i += 1) D.omegaEngine.step(state, values, env);
        // (Zoomed in, the way to the light says its distance on the sky: those words are the number's to change, so the marks are left off there.)
        mod('cyclical/map-marks').MAP_MARKS.on = z === 1;
        out.same[`${at}, zoom ${z}: the picture`] = picture(D.omegaEngine, state);
        mod('cyclical/map-marks').MAP_MARKS.on = true;
        const list = D.omegaEngine.meters(state, values, env);
        meters(`${at}, zoom ${z}`, list);
        if (z !== 6) out[z === 1 ? 'whole' : 'last'].push(R.widthReadout(now, 60, list));
      }
    }
    // Into a galaxy, one with a heart that is still lit.
    now = C.CYCLE_EPOCH + (n + 0.5) * 3_600_000;
    const at = `cycle ${n}, inside a galaxy`;
    for (let k = 0; k < 3; k += 1) D.omegaEngine.step(state, values, env);
    const { cosmos } = state;
    const kind = (i) => P.KIND_IDS[P.placesOf(cosmos.cycle).kind[P.patchIndexOf(cosmos.cycle.matter.qx[i], cosmos.cycle.matter.qy[i])]];
    const dot = Array.from({ length: cosmos.cycle.matter.n }, (_, i) => i).find((i) => cosmos.rails.matterIn[i] !== 1 && kind(i) !== 'dwarf' && ['young', 'burning', 'fading'].includes(F.stageOf(F.fateOf(F.fateAt(cosmos.cycle, i, F.newFate())), cosmos.rails.f).stage));
    if (dot === undefined) throw new Error(`${at}: none is lit`);
    D.dive(state, dot, values, env);
    for (let k = 0; k < 300 && state.rung !== 'galaxy'; k += 1) {
      now += 16;
      D.omegaEngine.step(state, values, env);
      if (k === 0) out.same[`${at}: the picture on the way in`] = picture(D.omegaEngine, state);
    }
    if (state.rung !== 'galaxy') throw new Error(`${at}: not there`);
    meters(at, D.omegaEngine.meters(state, values, env));
  }
  fs.writeSync(1, JSON.stringify(out));
}

function run(args) {
  return new Promise((done, fail) => {
    const child = spawn(process.execPath, [__filename, ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
    let [said, bad] = ['', ''];
    child.stdout.on('data', (d) => (said += d));
    child.stderr.on('data', (d) => (bad += d));
    child.on('close', (code) => (code === 0 ? done(JSON.parse(said)) : fail(new Error(bad.slice(-1500)))));
  });
}

async function judge(plant) {
  const more = plant === undefined ? [] : ['--plant', plant];
  // (One after the other: the machine is shared.)
  const own = await run(['--as', '0', ...more]);
  const old = await run(['--as', String(OLD), ...more]);
  const reds = [];
  const claim = (n, right, what) => {
    if (!right) reds.push(`RED ${n}: ${what}`);
    else if (plant === undefined) console.log(`ok  ${n}: ${what}`);
  };
  const names = Object.keys(own.same);
  const moved = names.filter((name) => own.same[name] !== old.same[name]);
  claim(1, old.ly === OLD && own.ly !== OLD && names.length === Object.keys(old.same).length && names.length >= 120 && own.lit > 1000, `two widths are held together, ${own.ly} and ${old.ly}, over ${names.length} places, lives, readings and pictures`);
  claim(1, own.empty === 0, `every picture has something in it (${own.empty} empty)`);
  claim(1, moved.length === 0, moved.length === 0 ? 'all of them the same to the last digit' : `${moved.length} differ with the number: ${moved.slice(0, 3).join('; ')}`);
  // (Inside a galaxy the ruler is the galaxy's own; a hover's figures are rounded to two places.)
  const wrong = Object.keys(own.far).filter((name) => {
    const times = old.far[name] / own.far[name];
    const want = /inside a galaxy: ruler-ly/.test(name) ? 1 : old.ly / own.ly;
    return !(Math.abs(times / want - 1) < (/hovers/.test(name) ? 0.03 : 1e-9));
  });
  claim(2, wrong.length === 0 && Object.keys(own.far).length >= 100, `${Object.keys(own.far).length} distances said go with it${wrong.length === 0 ? '' : `, but not ${wrong.slice(0, 3).join('; ')}`}`);
  const last = own.last.map((line) => Number(/^IN VIEW (\d+) MILLION OF /.exec(line)?.[1]));
  claim(3, last.every((x) => x >= 12 && x <= 15), `the last zoom is ${Math.min(...last)} to ${Math.max(...last)} million wide (${own.last[3]})`);
  const parts = own.whole.map((line) => {
    const [, a, unit, b] = /^IN VIEW ([\d.]+)( MILLION)? OF ([\d.]+) BILLION/.exec(line) ?? [];
    return (Number(a) * (unit === undefined ? 1 : 1e-3)) / Number(b);
  });
  claim(3, parts.every((x) => Math.abs(x * 46.5 - 1) < 0.05), `the whole map is a 46th of what one can see at every hour (${own.whole.slice(0, HOURS.length).join(' | ')})`);
  return reds;
}

async function plants() {
  let missed = 0;
  for (const name of Object.keys(PLANTS)) {
    const reds = await judge(name);
    if (reds.length === 0) missed += 1;
    console.log(reds.length === 0 ? `MISSED: ${name}` : `caught: ${name} (${reds[0].slice(0, 230)})`);
  }
  process.exitCode = missed === 0 ? 0 : 1;
}
