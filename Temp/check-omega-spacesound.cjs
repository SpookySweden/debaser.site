/**
 * SPACE SOUND (LIVING SKY; Luke, 2026-12-13: "Separate knob, off (Recommended)"), the setting and what it plays, no browser:
 *
 *  1. The setting. A knob of its own, 0 to 100, that comes at 0 (the def, the looks' default, the settings window's row), and the
 *     PLANET WIND row says space is silent unless SPACE SOUND is on.
 *  2. Off is silent. With the knob at 0 the sky reads no gas for sound, hands the page no space meters and every level is 0.
 *  3. On, it follows the place. In a gas cloud the wash leads, in a gap the hiss, between galaxies the hiss alone; down in a
 *     planet's air all three go quiet; and a jump of the camera glides (no level moves faster than the easing allows).
 *  4. The voices (`spacesound.ts`) on a pretend audio context: nothing is made at a volume of 0 or with nothing to hear, each
 *     voice's loudness goes with the knob, the whole stays under clipping, and `stop` lets every node go.
 *  5. The decision is written down with Luke's words (docs/decisions.md).
 *
 * The page's player (`SkySound.tsx`) needs a browser: it is covered by the typecheck and by the drive, not here.
 * Planted bugs: node Temp/LIVING-SKY/mutate-spacesound.cjs. Run: npm run checks -- --only check-omega-spacesound
 */
'use strict';
setTimeout(() => process.exit(3), 4 * 60_000).unref();
const fs = require('node:fs');
const path = require('node:path');
const kit = require('./omega-crowd/portrait-kit.cjs');
const { ST, D, K } = kit;

let fail = 0;
const must = (ok, what) => { if (!ok) { fail += 1; console.error('FAIL: ' + what); } };

/* ---- 1. the setting. */
const knob = D.CYCLICAL_DEF.knobs.find((k) => k.key === 'spacesound');
must(knob !== undefined && knob.kind === 'range' && knob.min === 0 && knob.max === 100, 'a knob of its own, 0 to 100');
must(K.parseValues(D.CYCLICAL_DEF, {}).spacesound === 0, 'it comes at 0 (the def)');
must(kit.of('cyclical', 'looks.ts').OMEGA_DEFAULT.spacesound === 0, 'it comes at 0 (the default look)');
const sheet = kit.of('cyclical', 'settings-sheet.ts');
must(sheet.sheetKeys().knobs.includes('spacesound'), 'the settings window has its row');
const rows = sheet.OMEGA_COLUMNS.flatMap((c) => c.sections.flatMap((s) => s.groups.flatMap((g) => g.rows)));
const wind = rows.find((r) => r.key === 'skysound');
must(wind !== undefined && wind.help.includes('Space is silent unless SPACE SOUND is on'), 'PLANET WIND says space is silent unless SPACE SOUND is on');
must(sheet.OMEGA_COLUMNS.length > 0 && rows.find((r) => r.key === 'spacesound')?.help.includes('0 is silent'), 'its row says 0 is silent');

/* ---- the sky it listens to. */
const PS = kit.of('cyclical', 'placesound.ts');
let read = 0;
const realLevels = PS.placeLevelsOf;
PS.placeLevelsOf = (...a) => { read += 1; return realLevels(...a); };
const [W, H] = [320, 180];
const galaxy = kit.galaxy('spiral', 4711, { tilt: 0.6 }).world;
const field = galaxy.portrait.field;
const radius = galaxy.portrait.radius;
const worldOf = (w) => ({ ...w, features: { skySound: true } });
function sky(w, values) {
  const e = kit.env(W, H);
  const state = ST.newStars(W, H, worldOf(w));
  // The engine's own step pulls a free camera home, so after one step to start it the clock is turned by hand and only the
  // picture is drawn: the camera stays where the check puts it.
  ST.starfieldplusEngine.step(state, values, e);
  const frame = () => { state.t += 1 / 60; kit.picture(state, values, W, H, e); };
  return { state, frame };
}
const metersOf = (state, values) => Object.fromEntries(ST.starfieldplusEngine.meters(state, values).filter((m) => m.id.startsWith('space-')).map((m) => [m.id, m.value]));
/** Frames until `seconds` of the sky's own time have gone by. */
function run(s, seconds, each) {
  const t0 = s.state.t;
  let n = 0;
  while (s.state.t - t0 < seconds && n < 4000) { s.frame(); n += 1; if (each) each(); }
}
const at = (s, [x, y, z]) => { s.state.camera.x = x; s.state.camera.y = y; s.state.camera.z = z; };

/** A rich spot and a bare one in the galaxy: the field's own say. */
let rich = null;
let bare = null;
for (let i = -40; i <= 40; i += 1) for (let j = -40; j <= 40; j += 1) {
  const p = [(i / 40) * radius, (j / 40) * radius, 0];
  const g = field.at(p[0], p[1], p[2]).gas;
  if (rich === null || g > rich.g) rich = { p, g };
  if (g < 0.02 && (bare === null || Math.hypot(p[0], p[1]) > Math.hypot(bare.p[0], bare.p[1]))) bare = { p, g };
}
must(rich !== null && rich.g > 0.3 && bare !== null, `the galaxy has a rich spot and a bare one (gas ${rich?.g.toFixed(2)} and ${bare?.g.toFixed(2)})`);

/* ---- 2. off is silent. */
{
  const values = kit.VALUES({});
  const s = sky(galaxy, values);
  at(s, rich.p);
  read = 0;
  run(s, 3);
  must(Object.keys(metersOf(s.state, values)).length === 0, 'off: no space meters for the page');
  const { wash, hiss, shimmer } = s.state.hear.space;
  must(wash === 0 && hiss === 0 && shimmer === 0, 'off: every level is 0 in the middle of a cloud');
  must(read === 0, `off: the gas is not even read for it (${read} reads)`);
}

/* ---- 3. on, it follows the place. */
const LOUD = kit.VALUES({ spacesound: 60 });
{
  const s = sky(galaxy, LOUD);
  at(s, rich.p);
  run(s, 5);
  const m = metersOf(s.state, LOUD);
  must(m['space-wash'] > m['space-hiss'] && m['space-wash'] >= 30, `in a cloud the wash leads (${JSON.stringify(m)})`);
  // The camera jumps to a bare spot: levels glide, and settle on a hiss.
  at(s, bare.p);
  let last = { ...s.state.hear.space };
  let lastT = s.state.t;
  let worst = 0;
  run(s, 6, () => {
    const now = s.state.hear.space;
    const dt = Math.min(0.1, s.state.t - lastT);
    for (const key of ['wash', 'hiss', 'shimmer']) worst = Math.max(worst, Math.abs(now[key] - last[key]) - PS.PLACE_SOUND.maxRate * dt);
    last = { ...now };
    lastT = s.state.t;
  });
  must(worst < 1e-6, `a jump of the camera glides: no level moves faster than ${PS.PLACE_SOUND.maxRate} a second (over by ${worst.toExponential(1)})`);
  const g = metersOf(s.state, LOUD);
  must(g['space-hiss'] > g['space-wash'] && g['space-wash'] === 0 && g['space-hiss'] > 0, `in a gap the hiss leads and there is no wash (${JSON.stringify(g)})`);
  must(m['space-hiss'] < g['space-hiss'], `a cloud muffles the hiss (${m['space-hiss']} in the cloud, ${g['space-hiss']} in the gap)`);
  // The sky's own hearing says how much air there is: what it heard (as much as it is in the air) is what it tells space.
  Object.assign(s.state.heard, { near: 0.8, wind: 0.5, storm: 0.2 });
  ST.takeHeard(s.state);
  must(Math.abs(s.state.hear.air - 0.8) < 1e-9 && Math.abs(s.state.hear.wind - 0.4) < 1e-9, `the sky's hearing says how much air there is (${s.state.hear.air}, wind ${s.state.hear.wind})`);
  // Down in a planet's air the sky hears it: space goes quiet.
  at(s, rich.p);
  run(s, 3);
  run(s, 6, () => { s.state.hear.air = 1; });
  const a = s.state.hear.space;
  must(a.wash < 0.01 && a.hiss < 0.01 && a.shimmer < 0.01, `down in a planet's air space is quiet (${a.wash.toFixed(3)}, ${a.hiss.toFixed(3)}, ${a.shimmer.toFixed(3)})`);
}
{
  // Between galaxies: no gas to read, so the empty-space hiss alone.
  const bareWorld = kit.galaxy('spiral', 4711, { portrait: false }).world;
  const s = sky(bareWorld, LOUD);
  run(s, 6);
  const m = metersOf(s.state, LOUD);
  must(m['space-wash'] === 0 && m['space-hiss'] > 0 && m['space-shimmer'] === 0, `between galaxies the hiss alone (${JSON.stringify(m)})`);
}

/* ---- 4. the voices, on a pretend audio context. */
{
  const SS = kit.of('starfieldplus', 'spacesound.ts');
  const made = [];
  const param = () => ({ value: 0, target: null, setTargetAtTime(v) { this.target = v; } });
  const node = (kind) => {
    const n = { kind, gone: false, stopped: false, gain: param(), frequency: param(), Q: param(), connect(to) { return to; }, disconnect() { this.gone = true; }, start() {}, stop() { this.stopped = true; }, getFloatTimeDomainData() {} };
    made.push(n);
    return n;
  };
  const context = {
    currentTime: 1, sampleRate: 8000, destination: node('destination'),
    createGain: () => node('gain'), createAnalyser: () => node('analyser'), createBiquadFilter: () => node('filter'), createBufferSource: () => node('source'),
    createBuffer: (_c, length, rate) => ({ sampleRate: rate, getChannelData: () => new Float32Array(length) }),
  };
  const voice = new SS.SpaceSound(context);
  const base = made.length;
  voice.set({ wash: 1, hiss: 1, shimmer: 1 }, 0, 1);
  must(!voice.running && made.length === base, 'a volume of 0 makes nothing');
  voice.set({ wash: 0, hiss: 0, shimmer: 0 }, 0.5, 1);
  must(!voice.running && made.length === base, 'nothing to hear makes nothing');
  voice.set({ wash: 1, hiss: 0.4, shimmer: 0.2 }, 0.5, 1);
  must(voice.running, 'something to hear at a volume: it sounds');
  const gains = made.slice(base).filter((n) => n.kind === 'gain' && n.gain.target !== null).map((n) => n.gain.target);
  must(gains.length === 3, `three voices are set (${gains.length})`);
  const hiss = 0.5 * SS.SPACE_GAIN.hiss * 0.4;
  must(gains.some((g) => Math.abs(g - hiss) < 1e-9), 'the hiss is as loud as the knob and its level say');
  const [wash] = gains;
  voice.set({ wash: 1, hiss: 0.4, shimmer: 0.2 }, 1, 1);
  const again = made.slice(base).filter((n) => n.kind === 'gain' && n.gain.target !== null).map((n) => n.gain.target);
  must(Math.abs(again[0] / wash - 2) < 1e-9, 'twice the knob is twice the wash');
  must(SS.SPACE_GAIN.wash + SS.SPACE_GAIN.hiss + SS.SPACE_GAIN.shimmer < 0.5, 'all three together stay well under clipping');
  voice.stop();
  const voices = made.slice(base).filter((n) => n.kind === 'filter' || (n.kind === 'gain' && n.gain.target !== null));
  must(!voice.running && voices.length === 6 && voices.every((n) => n.gone), 'stop lets every voice go');
  const source = made.slice(base).find((n) => n.kind === 'source');
  must(source.stopped === true && source.gone === true, 'and stops the noise');
}

/* ---- 5. the decision, in Luke's words. */
{
  const text = fs.readFileSync(path.join(__dirname, '..', 'docs', 'decisions.md'), 'utf8');
  must(text.includes('Separate knob, off (Recommended)') && text.includes('SPACE SOUND'), 'docs/decisions.md holds the decision with his words');
}

if (fail > 0) { console.error(`check-omega-spacesound: ${fail} failed`); process.exit(1); }
console.log('check-omega-spacesound: held (setting, off is silent, follows the place, voices, decision)');
