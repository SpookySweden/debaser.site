// HOME ARRIVAL (LIFE-LAYER.md §15, card 1b), its pure part and its store: the description has only figures the sky gives
// (each traced to its function), the TIMELINE scale's marks and preview words, which worlds breathe (every one greens; the
// list is the same every time), the name's rule and its label's place and backing, and the store round-tripping with a
// re-dealt sky offering the pick back and keeping the name. Plants: Temp/cyclical/mutate-home-arrival.cjs, which runs this
// with `--src <a planted copy of home-arrival.ts>`.
process.env.NEXT_PUBLIC_OMEGA_HOME = 'on'; // HOME is switched off on the site (home-switch.ts): held here as it is with the switch on
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { loadTs } = require('./cyclical/ts-load.cjs');

const ROOT = path.join(__dirname, '..', 'app', 'lib');
const REAL = path.join(ROOT, 'backdrops', 'cyclical', 'home-arrival.ts');
const at = process.argv.indexOf('--src');
const SRC = at > 0 ? path.resolve(process.argv[at + 1]) : REAL;
const HA = loadTs(SRC, REAL);
const HS = loadTs(path.join(ROOT, 'backdrops', 'cyclical', 'home-store.ts'));
const CO = loadTs(path.join(ROOT, 'backdrops', 'cyclical', 'cosmology.ts'));
const PL = loadTs(path.join(ROOT, 'backdrops', 'cyclical', 'places.ts'));
const LW = loadTs(path.join(ROOT, 'life', 'where.ts'));
const MW = loadTs(path.join(ROOT, 'backdrops', 'cyclical', 'map-words.ts'));
const EN = loadTs(path.join(ROOT, 'backdrops', 'engine.ts'));

let passed = 0;
const fails = [];
const ok = (cond, what) => {
  if (cond) passed += 1;
  else fails.push(what);
};

// 1. The description: only figures the sky gives, each traced. Every number in a line is in a figure its function made.
{
  const readings = [
    { id: 'kind', value: 1 },
    { id: 'home', value: 1 },
    { id: 'home-arms', value: 4 },
    { id: 'home-suns', value: 287 },
    { id: 'heart-suns', value: 6.6e8 },
    { id: 'heart-grown', value: 0.5 },
  ];
  for (const f of [0.0501, 0.2601, 0.5, 0.7, 0.9]) {
    const lines = HA.homeLines(readings, f);
    const figures = ['4', '287', PL.heartWords(6.6e8), CO.ageWords(CO.yearsAt(f))].join(' | ');
    const made = lines.flatMap((line) => (line.text.match(/\d[\d,.]*/g) ?? []).filter((n) => !figures.includes(n)).map((n) => `${n} in "${line.text}"`));
    ok(made.length === 0, `1: every figure is one the sky gave (f ${f}): ${made.join('; ')}`);
    ok(lines.some((line) => line.text === `NOW: ${CO.actAt(f).name} · ${CO.ageWords(CO.yearsAt(f))} IN`), `1: the moment's line is its act and age (f ${f})`);
    ok(lines.every((line) => typeof line.from === 'string' && line.from !== ''), `1: each line names its function (f ${f})`);
  }
  // Where the corner has no measurement to give, nor has the panel.
  ok(HA.momentWords(0.95) === `${CO.actAt(0.95).name} · AGE —`, `1: no age from THAT IS THIS (${HA.momentWords(0.95)})`);
  ok(HA.momentWords(0.99) === `${CO.actAt(0.99).name} · NO SCALE` && HA.momentWords(0.01) === `${CO.actAt(0.01).name} · ${CO.ageAt(0.01)} IN`, `1: NO SCALE from ONE HORIZON to the turn, and the age again after it (${HA.momentWords(0.99)}; ${HA.momentWords(0.01)})`);
  ok(HA.previewLine(0.99, 0.5) === 'PREVIEW · NO SCALE' && HA.previewLine(0.95, 0.5) === 'PREVIEW · AGE —', `1: the preview too (${HA.previewLine(0.99, 0.5)}; ${HA.previewLine(0.95, 0.5)})`);
  const first = HA.homeLines(readings, 0.5)[0].text;
  ok(first === 'HOME · A SPIRAL OF 4 ARMS · 287 SUNS CHARTED', `1: the shape line (${first})`);
  ok(HA.homeLines(readings, 0.5).some((line) => line.text === `ITS HEART: ${PL.heartWords(6.6e8)}, GROWING`), '1: the heart line, growing at half');
  // A reading missing: its line is left out, never guessed.
  const without = HA.homeLines(readings.filter((r) => r.id !== 'home-suns' && r.id !== 'heart-suns'), 0.5);
  ok(!without.some((line) => /SUNS CHARTED|HEART/.test(line.text)), '1: no suns or heart reading, no line about them');
  ok(HA.inHome(readings) && !HA.inHome([{ id: 'home', value: 0 }]) && !HA.inHome([]), '1: inHome reads the home reading');
  ok(HA.SEED_LINE === 'SEED 1998 · THE SAME HOME EVERY UNIVERSE', `1: the seed is shown (${HA.SEED_LINE})`);
}

// 2. The TIMELINE scale: its marks in order inside the cycle, every act on it; the preview's words off NOW, none at it.
{
  const marks = HA.timelineMarks();
  ok(marks.every((m, k) => m.f >= 0 && m.f <= 1 && (k === 0 || marks[k - 1].f <= m.f)), '2: the marks are in order inside the cycle');
  ok(CO.ACTS.every((act) => marks.some((m) => m.word === act.name && m.f === act.from)), '2: every act is a mark at its start');
  ok(['PROTO-LIFE', 'THE IGNITION', 'THE GREENING'].every((word) => marks.some((m) => m.word === word)), '2: the life layer\'s ages are marks');
  ok(marks.find((m) => m.word === 'THE IGNITION').f === CO.fOfYears(LW.LIFE_YEARS.igniteFrom), '2: the ignition sits at its years');
  ok(HA.previewLine(0.5, 0.5) === null, '2: at the live moment, no preview words');
  ok(HA.previewLine(0.7, 0.5) === `PREVIEW · ${CO.ageWords(CO.yearsAt(0.7))} IN`, `2: off it, PREVIEW and the age (${HA.previewLine(0.7, 0.5)})`);
  ok(HA.fOfScale(-1) === 0 && HA.fOfScale(2) === 1 && HA.fOfScale(0.25) === 0.25, '2: the scale is the cycle, kept inside it');
}

// 3. Which worlds breathe: every breathing world greens under its own sun; every world that greens breathes; the list is
// the same every time, earliest first.
{
  const worlds = [];
  for (let k = 0; k < 400; k += 1) {
    const u = (salt) => LW.seeded(k * 7 + 3, salt);
    const litAt = u(10) < 0.1 ? null : 100e6 + u(11) * 3e9;
    worlds.push({
      key: k,
      facts: {
        seed: k * 131 + 17,
        small: u(12) < 0.15,
        litAt,
        outAt: litAt !== null && u(13) < 0.3 ? litAt + u(14) * 400e6 : null,
        water: u(15) < 0.3 ? 0 : u(16),
        living: u(17),
        thick: u(18) < 0.6,
        locked: u(19) < 0.2,
      },
    });
  }
  const greensSomewhen = (w) => {
    const at = LW.greenAt(w);
    if (at === null) return false;
    // (Finely: a sun can be swallowed a few million years after its world greens.)
    for (let y = at; y < at + 3 * LW.OLD_ENOUGH.rise; y += LW.OLD_ENOUGH.rise / 200) if (HA.greenAtAge(w, y)) return true;
    return false;
  };
  const list = HA.breathList(worlds);
  const breathing = new Set(list);
  const never = worlds.filter((w) => breathing.has(w.key) && !greensSomewhen(w.facts)).map((w) => w.key);
  ok(never.length === 0, `3: every breathing world greens (${never.length} never do: ${never.slice(0, 5).join(', ')})`);
  const missed = worlds.filter((w) => !breathing.has(w.key) && greensSomewhen(w.facts)).map((w) => w.key);
  ok(missed.length === 0, `3: every world that greens breathes (${missed.length} left out: ${missed.slice(0, 5).join(', ')})`);
  ok(list.length > 10 && list.length < worlds.length / 2, `3: some breathe, most do not (${list.length} of ${worlds.length})`);
  ok(JSON.stringify(HA.breathList(worlds.slice().reverse())) === JSON.stringify(list), '3: the same list whatever the order they come in');
  const ats = list.map((key) => LW.greenAt(worlds[key].facts));
  ok(ats.every((a, k) => k === 0 || ats[k - 1] <= a), '3: earliest to green first');
  ok(HA.breathAt(1234, true) === null, '3: motion reduced, no breathing');
  const lights = [0, 500, 1000, 2000, 3000, 4000, 6000].map((ms) => HA.breathAt(ms, false));
  ok(lights.every((l) => l >= HA.BREATH.least - 1e-9 && l <= HA.BREATH.most + 1e-9), '3: the breath stays between its faintest and fullest');
  ok(Math.abs(HA.breathAt(0, false) - HA.BREATH.least) < 1e-9 && Math.abs(HA.breathAt(2000, false) - HA.BREATH.most) < 1e-9 && Math.abs(HA.breathAt(4000, false) - HA.BREATH.least) < 1e-9, '3: one breath every 4 s');
  const one = worlds.find((w) => breathing.has(w.key));
  ok(HA.worldLine(one.facts, true).includes(`IT WILL GREEN BY ${CO.ageWords(LW.greenAt(one.facts))}.`), `3: a breathing world's line says when it greens (${HA.worldLine(one.facts, true)})`);
  const quiet = worlds.find((w) => !breathing.has(w.key) && w.facts.litAt !== null);
  ok(!HA.worldLine(quiet.facts, true).includes('GREEN'), '3: a quiet world\'s line promises no greening');
}

// 4. The name and its label: capitals in the map's face, at most 24; the label above the planet, on the screen, on a
// half-opacity backing; N1's word.
{
  ok(HA.cleanName('  my  home!! ') === 'MY HOME', `4: capitals, single spaces, odd letters left out (${HA.cleanName('  my  home!! ')})`);
  ok(HA.cleanName('x'.repeat(40)).length === 24, '4: at most 24');
  ok([...HA.cleanName('Ärda 9-b · ok')].every((ch) => ch === ' ' || MW.FACE[ch] !== undefined), `4: only letters the face has (${HA.cleanName('Ärda 9-b · ok')})`);
  ok(HA.LABEL.backing === 0.5, '4: the backing is half opacity');
  const box = HA.labelBox('EARTH', 200, 100, 6, 455, 256);
  ok(box !== null && box.y + box.h <= 100 - 6 && box.x <= 200 && box.x + box.w >= 200, `4: the label sits above the planet, over it (${JSON.stringify(box)})`);
  ok(box.w === MW.wordWidth('EARTH') + 2 * HA.LABEL.pad && box.textX === box.x + HA.LABEL.pad, '4: the backing holds the name and its padding');
  const edge = HA.labelBox('A LONG NAME FOR A WORLD', 2, 3, 2, 120, 80);
  ok(edge.x >= 0 && edge.y >= 0 && edge.x + edge.w <= 120, `4: kept on the screen (${JSON.stringify(edge)})`);
  ok(HA.labelBox('', 10, 10, 2, 100, 100) === null, '4: no name, no label');
  ok(HA.homeWord('EARTH') === 'HOME · EARTH' && HA.homeWord('') === 'HOME', '4: N1 says HOME · <NAME>');
  ok(HA.SWATCHES.length === 8 && HA.SWATCHES[HA.SWATCH_START].dye === 'moon-ink', '4: seven hues and moon-ink, moon-ink picked to start');
  ok(HA.SWATCHES.every((s) => EN.DYES.includes(s.dye)), '4: every swatch is one of the sky palette\'s dyes (engine.ts), none hand-picked');
  // Drawn: the backing is the panel colour at half over what was there (not solid), the letters in the chosen dye, at SYSTEM
  // scale; at GALAXY scale one cell of its colour on the planet and no backing.
  const [w, h] = [120, 60];
  const grey = EN.pixel(200, 200, 200);
  const palette = Object.fromEntries(EN.DYES.map((name, k) => [name, EN.pixel(k * 9, 255 - k * 9, 40 + k)]));
  palette.black = EN.pixel(0, 0, 0);
  const pixels = new Uint32Array(w * h).fill(grey);
  HA.drawHomeLabel(pixels, palette, w, h, { sx: 60, sy: 40, r: 4 }, 'EARTH', 3, 2);
  const b = HA.labelBox('EARTH', 60, 40, 4, w, h);
  const letters = MW.wordCells('EARTH', b.textX, b.textY, w, h);
  const ink = palette[HA.SWATCHES[3].dye];
  let backing = 0;
  let solid = 0;
  let wrongInk = 0;
  for (let y = b.y; y < b.y + b.h; y += 1)
    for (let x = b.x; x < b.x + b.w; x += 1) {
      const cell = y * w + x;
      if (letters.has(cell)) wrongInk += pixels[cell] === ink ? 0 : 1;
      else if (pixels[cell] === EN.mix(grey, palette.black, 0.5)) backing += 1;
      else solid += 1;
    }
  ok(backing > 0 && solid === 0, `4: the backing is half the panel colour over the sky (${backing} half, ${solid} other)`);
  ok(wrongInk === 0 && letters.size > 0, `4: the name in its chosen dye (${wrongInk} of ${letters.size} letters wrong)`);
  ok(pixels.filter((p) => p !== grey).length === b.w * b.h, '4: nothing drawn outside the label');
  const far = new Uint32Array(w * h).fill(grey);
  HA.drawHomeLabel(far, palette, w, h, { sx: 60, sy: 40, r: 1 }, 'EARTH', 3, 1);
  ok(far.filter((p) => p !== grey).length === 1 && far[40 * w + 60] === ink, '4: at GALAXY scale a dot of its colour');
  const none = new Uint32Array(w * h).fill(grey);
  HA.drawHomeLabel(none, palette, w, h, null, 'EARTH', 3, 3);
  ok(none.every((p) => p === grey), '4: off the screen, nothing');
}

// 5. The store and a re-dealt sky: it round-trips, a broken entry reads as none, and a changed layout offers the pick back
// with the name and colour kept and the world dropped.
// 7. Card 1b-2, the guide that leans: STARFIELDPLUS's own first facts, the fallback life facts, the breath and the orbit's dots.
{
  const SF = path.join(ROOT, 'backdrops', 'starfieldplus');
  const U = loadTs(path.join(SF, 'universe.ts'));
  const B = loadTs(path.join(SF, 'bodies.ts'));
  const T = loadTs(path.join(SF, 'terrain', 'planet.ts'));
  const all = B.makeBodies(U.makeUniverse());
  const planets = [];
  for (const sys of all) for (const body of sys.bodies) if (body.moon === -1 && !['gas', 'anomaly', 'moon'].includes(body.kind) && sys.suns[0]) planets.push({ body, sun: sys.suns[0] });
  ok(planets.length > 200, `7: the universe has its planets to read (${planets.length})`);
  // worldBasics draws exactly what makeWorld draws first, on every 25th planet (makeWorld is slow).
  let alike = 0;
  let tried = 0;
  for (let n = 0; n < planets.length; n += 25) {
    const { body, sun } = planets[n];
    const basics = T.worldBasics(body, sun);
    const world = T.makeWorld(body, sun);
    tried += 1;
    if (['seed', 'light', 'kind', 'water', 'thick'].every((key) => basics[key] === world[key])) alike += 1;
  }
  ok(tried > 5 && alike === tried, `7: worldBasics is makeWorld's own first facts (${alike} of ${tried})`);
  // The fallback facts: lit between 10 and 50 Myr, never swallowed yet, living by kind, thick from half the fullest air.
  const facts = planets.map(({ body, sun }) => {
    const basics = T.worldBasics(body, sun);
    return { basics, facts: HA.homeWorldFacts(basics) };
  });
  ok(facts.every(({ facts: w }) => w.litAt >= LW.LIFE_YEARS.protoFrom && w.litAt < LW.LIFE_YEARS.igniteFrom && w.outAt === null), '7: every sun lit between 10 and 50 Myr, none swallowed yet');
  ok(facts.every(({ basics, facts: w }) => w.living === (HA.LIVING[basics.kind] ?? 0) && w.thick === basics.thick > 0 && w.water === basics.water), '7: living by kind, its sea and its air as the world has them');
  ok(JSON.stringify(facts.map(({ basics }) => HA.homeWorldFacts(basics))) === JSON.stringify(facts.map(({ facts: w }) => w)), '7: the same facts every time');
  const breathing = facts.filter(({ facts: w }) => HA.breathes(w));
  ok(breathing.length > 0 && breathing.length < facts.length / 2, `7: the guide leans: some worlds breathe, most are still (${breathing.length} of ${facts.length})`);
  ok(breathing.every(({ facts: w }) => HA.greenAtAge(w, LW.greenAt(w) + 1e6)), '7: every breathing world is GREEN after its greening');
  // The words: a warm one is warm, and a breathing world's line says when it greens.
  const one = breathing[0];
  ok(one !== undefined && /IT WILL GREEN BY/.test(HA.worldLine(one.facts, HA.warmLight(one.basics.light))), '7: a breathing world\'s line says when it greens');
  // The breath: none with reduced motion; between its least and most; one breath every 4 seconds.
  ok(HA.breathAt(1000, true) === null, '7: no breath with reduced motion');
  const lights = Array.from({ length: 40 }, (_, k) => HA.breathAt(k * 100, false));
  ok(lights.every((l) => l >= HA.BREATH.least - 1e-9 && l <= HA.BREATH.most + 1e-9) && Math.abs(HA.breathAt(0, false) - HA.breathAt(HA.BREATH.ms, false)) < 1e-9, '7: the breath stays faint and comes round every 4 seconds');
  // The ring: dots just outside the world, every other one, mixed in faint, nothing inside it.
  const [w, h] = [80, 60];
  const pal = Object.fromEntries(EN.DYES.map((name) => [name, EN.pixel(0, 255, 0)]));
  const px = new Uint32Array(w * h);
  HA.drawBreath(px, pal, w, h, { sx: 40, sy: 30, r: 8 }, 0.5);
  const drawn = [];
  for (let k = 0; k < px.length; k += 1) if (px[k] !== 0) drawn.push([k % w, Math.floor(k / w)]);
  const gaps = drawn.map(([x, y]) => Math.hypot(x - 40, y - 30));
  ok(drawn.length > 8 && gaps.every((g) => g >= 8 + HA.BREATH_RING.out - 1 && g <= 8 + HA.BREATH_RING.out + 1), `7: the breath is a ring just outside the world, nothing inside (${drawn.length} dots)`);
  ok(drawn.length < 2 * Math.PI * (8 + HA.BREATH_RING.out) * 0.75, '7: the ring is dotted, not drawn whole');
  const cells = Array.from({ length: 20 }, (_, k) => ({ x: 10 + k, y: 5 }));
  const orbit = new Uint32Array(w * h);
  HA.drawOrbitDots(orbit, pal, w, h, cells);
  // Faint: a breath at half light is half the ink, not the ink itself.
  ok(px.every((c) => c === 0 || c !== EN.pixel(0, 255, 0)), '7: the breath is mixed in faint, never the solid ink');
  ok(orbit.filter((c) => c !== 0).length === 10, '7: the hovered orbit is every other point, dotted');
  ok(HA.ORBIT_DOTS.light < 1, '7: the orbit is faint, mixed in');
}

// 8. The sky's side (dive.ts, map-marks.ts): read as they are written, since their behaviour is the drive's.
{
  const dive = fs.readFileSync(path.join(ROOT, 'backdrops', 'cyclical', 'dive.ts'), 'utf8');
  ok(/if \(state\.seed === HOME_SEED\) drawHomeGuide\(/.test(dive), '8: the guide is drawn in HOME only');
  ok(/const homeKey = \(k: number, p: number\): number => k \* 256 \+ p;/.test(dive), '8: the guide keys a world by its system and planet, never its place');
  ok(/breathAt\(CYCLICAL_CLOCK\.now\(\), env\.still === true\)/.test(dive), '8: the breath stops under reduced motion (env.still)');
  ok(/if \(Math\.floor\(key \/ 256\) !== visiting\) continue;/.test(dive), "8: only the visited system's worlds breathe (no rings round far dots)");
  ok(/setHomeName\(home\?\.name \?\? ''\)/.test(dive), "8: N1's word is told the home's name");
  const marks = fs.readFileSync(path.join(ROOT, 'backdrops', 'cyclical', 'map-marks.ts'), 'utf8');
  ok(/HOME_WORD\.text = name === '' \? 'HOME' : `HOME · \$\{name\}`;/.test(marks), "8: N1's word reads HOME · <NAME>");
  ok([...'HOME · '].every((c) => c === ' ' || MW.FACE[c] !== undefined), "8: N1's word has every letter in the map's face");
}

// 9. THE DRIFT (§15.1: "drifts slowly toward the brightest-breathing system and stops there. It never pulls, and any touch
// ends it"), its pure part: when it begins and how it comes in, the system it turns to, the yaw that puts that system behind
// the sun, and each frame's turn (the short way round, never past the pace, slowing as it nears, none within the hold). The
// sky's side (the gates, a touch ending it, the road keeping the sun) is check-omega-drift's.
{
  const D = HA.DRIFT;
  const DEG = Math.PI / 180;
  const self = -0.07 / 60; // the view's own turn a frame with OMEGA's LOOK AROUND (-40): about 4 degrees a second
  ok(HA.driftIn(0) === 0 && HA.driftIn(D.after) === 0 && HA.driftIn(D.after + D.ease) === 1 && HA.driftIn(1e9) === 1, '9: none for 30 s alone, all of it 2 s later');
  ok(D.after === 30 * 60 && D.ease === 2 * 60, `9: 30 s alone, 2 s to come in (${D.after}, ${D.ease} frames)`);
  const half = HA.driftIn(D.after + D.ease / 2);
  ok(half > 0.4 && half < 0.6, `9: half way in at a second (${half})`);
  // The system turned to: the first breathing world's, never the one visited; none when there is no other.
  ok(HA.driftTarget([3 * 256 + 1, 7 * 256 + 2], 5) === 3, '9: the brightest breathing system (the list leads with it)');
  ok(HA.driftTarget([3 * 256 + 1, 3 * 256 + 4, 7 * 256 + 2], 3) === 7, '9: not the system visited: the next brightest');
  ok(HA.driftTarget([3 * 256 + 1], 3) === -1 && HA.driftTarget([], 0) === -1, '9: none to turn to, no drift');
  // The yaw that puts the system straight behind the sun: the orbit looks along (sin yaw, cos yaw) (sim.ts visitStep).
  for (const [sx, sz, tx, tz] of [[0, 0, 5, 0], [1, 2, 1, -9], [-3, 4, -8, 9], [2, 2, -1, -1]]) {
    const y = HA.driftWant({ x: sx, z: sz }, { x: tx, z: tz });
    const [fx, fz] = [Math.sin(y), Math.cos(y)];
    const [dx, dz] = [tx - sx, tz - sz];
    const l = Math.hypot(dx, dz);
    ok(Math.abs(fx * dz - fz * dx) / l < 1e-9 && fx * dx + fz * dz > 0, `9: the want puts (${tx}, ${tz}) straight behind (${sx}, ${sz})`);
  }
  // Each frame's turn: before it comes in, the view's own; once in, toward the want, the short way, never past the pace.
  ok(HA.driftTurn(0, 2, self, 0) === self, "9: not yet in: the view's own turn, untouched");
  const pace = Math.min(D.most, Math.max(D.least, (Math.abs(self) * 60) / DEG)) * DEG / 60;
  let most = 0, wrong = 0, jumps = 0;
  for (const yaw of [-7, -3.1, -1, 0, 0.5, 2, 3.1, 9.5]) {
    for (const want of [-3, -1.5, 0, 0.02, 1, 3.1, 40]) {
      const turn = HA.driftTurn(yaw, want, self, 1);
      most = Math.max(most, Math.abs(turn));
      const gap = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw));
      if (Math.abs(gap) >= D.hold * DEG && Math.sign(turn) !== Math.sign(gap)) wrong += 1;
      if (Math.abs(turn) > Math.PI / 180) jumps += 1;
    }
  }
  ok(most <= pace + 1e-12, `9: never past the pace (${((most * 60) / DEG).toFixed(2)} of ${((pace * 60) / DEG).toFixed(2)} degrees a second)`);
  ok(wrong === 0, `9: always toward the want, the short way round (${wrong} the long way)`);
  ok(jumps === 0, `9: never a jump (${jumps} frames over a degree)`);
  ok(Math.abs((HA.driftTurn(0, 2, 0, 1) * 60) / DEG - D.least) < 1e-9 && Math.abs((HA.driftTurn(0, 2, 1, 1) * 60) / DEG - D.most) < 1e-9, '9: the pace kept between the least and the most');
  // Run on from far off: it gets there, slows as it nears, stops within the hold and stays.
  let yaw = 0;
  const want = 2.5;
  let frames = 0;
  while (Math.abs(want - yaw) >= D.hold * DEG && frames < 60 * 600) {
    yaw += HA.driftTurn(yaw, want, self, 1);
    frames += 1;
  }
  ok(frames < 60 * 600, `9: it gets there (${(frames / 60).toFixed(0)} s from 143 degrees off at 4 degrees a second)`);
  const near = Math.abs(HA.driftTurn(want - 3 * DEG, want, self, 1));
  ok(near < pace * 0.5, `9: slowing as it nears (${((near * 60) / DEG).toFixed(2)} degrees a second 3 degrees off)`);
  let held = 0;
  for (let j = 0; j < 600; j += 1) held += Math.abs(HA.driftTurn(want - 0.9 * DEG, want, self, 1));
  ok(held === 0, '9: within the hold it stops and stays');
  // Coming in: the turn eases from the view's own to the drift's, nothing in one frame.
  let was = HA.driftTurn(0, -2, self, 0), most2 = 0;
  for (let f = 1; f <= D.ease; f += 1) {
    const turn = HA.driftTurn(0, 2, self, HA.driftIn(D.after + f));
    most2 = Math.max(most2, Math.abs(turn - was));
    was = turn;
  }
  ok(most2 < pace / 30, `9: it comes in gently (its turn changes by at most ${((most2 * 60) / DEG).toFixed(3)} degrees a second a frame)`);
}

(async () => {
  const store = HS.mockHomeStore();
  ok((await store.load()) === null, '5: nothing kept at first');
  const home = { system: 12, planet: 2, layout: 4, name: 'EARTH', colour: 3 };
  await store.save(home);
  ok(JSON.stringify(await store.load()) === JSON.stringify(home), '5: kept and read back');
  await store.clear();
  ok((await store.load()) === null, '5: forgotten');
  ok(HS.asHome({ system: 1, planet: -1, layout: 4, name: 'X', colour: 0 }) === null && HS.asHome('x') === null && HS.asHome(null) === null, '5: a broken entry reads as none');
  ok(JSON.stringify(HS.asHome(home)) === JSON.stringify(home), '5: a whole one reads as itself');
  const kept = HA.homeNow(home, 4);
  ok(kept.state === 'kept' && kept.home.system === 12 && kept.name === 'EARTH', '5: the same layout keeps the pick');
  const redealt = HA.homeNow(home, 5);
  ok(redealt.state === 'redealt' && redealt.home === null && redealt.name === 'EARTH' && redealt.colour === 3, `5: a re-dealt sky drops the world and keeps the name (${JSON.stringify(redealt)})`);
  ok(HA.homeNow(null, 4).state === 'none' && HA.homeNow(null, 4).colour === HA.SWATCH_START, '5: nothing kept, nothing picked, moon-ink');
  ok(HA.REDEALT.includes('YOUR NAME IS KEPT'), '5: the message says the name is kept');

  // 6. Pure: no clock and no random number of its own.
  const src = fs.readFileSync(SRC, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  ok(!/Math\.random|Date\.now|performance\./.test(src), '6: no clock and no random number of its own');

  for (const f of fails) console.log(`FAIL ${f}`);
  console.log(`check-cyclical-home-arrival: ${passed} passed, ${fails.length} failed`);
  process.exit(fails.length === 0 ? 0 : 1);
})();
